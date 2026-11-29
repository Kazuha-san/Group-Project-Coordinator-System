import asyncio
import hashlib
import json
import logging
import uuid
from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta, timezone
from typing import Any

from app.agents.bottleneck import run_bottleneck_agent
from app.agents.deadline import run_deadline_agent
from app.agents.health_agent import run_health_agent
from app.agents.leader_next_step import run_leader_next_step_agent
from app.agents.summary import run_summary_agent
from app.core.groq_client import GroqBudgetExceeded


logger = logging.getLogger(__name__)
_bundle_build_lock = asyncio.Lock()
INSIGHTS_CACHE_MAX_AGE = timedelta(hours=24)
FAILED_BUNDLE_RETRY_DELAY = timedelta(minutes=30)
INSIGHTS_BUNDLE_SCHEMA_VERSION = 3
INSIGHT_FEATURES = ("health", "timeline", "summary", "bottleneck", "leader_next_step")


async def _get_db():
    """Return the app-lifecycle Supabase client."""
    from app.core.supabase import get_supabase_client
    return get_supabase_client()


async def get_project_structure_signature(project_id: str) -> str:
    """Hash only project changes that should trigger a new insights run."""
    db = await _get_db()
    project_result = await (
        db.table("projects")
        .select("id, name, description, deadline, project_type")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    members_result = await (
        db.table("project_members")
        .select("user_id, role, can_review")
        .eq("project_id", project_id)
        .execute()
    )
    tasks_result = await (
        db.table("tasks")
        .select("id, status, assigned_to, due_date, priority")
        .eq("project_id", project_id)
        .execute()
    )
    conflicts_result = await (
        db.table("conflicts")
        .select("id, status, severity")
        .eq("project_id", project_id)
        .execute()
    )

    members = sorted(
        members_result.data or [],
        key=lambda row: str(row.get("user_id") or ""),
    )
    tasks = sorted(
        tasks_result.data or [],
        key=lambda row: str(row.get("id") or ""),
    )
    conflicts = sorted(
        conflicts_result.data or [],
        key=lambda row: str(row.get("id") or ""),
    )
    structure = {
        "insights_bundle_schema_version": INSIGHTS_BUNDLE_SCHEMA_VERSION,
        "project": project_result.data or {},
        "members": members,
        "tasks": tasks,
        "conflicts": conflicts,
    }
    canonical = json.dumps(structure, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


async def get_cached_bundle(project_id: str) -> dict | None:
    db = await _get_db()
    response = await (
        db.table("ai_outputs")
        .select("content, created_at")
        .eq("project_id", project_id)
        .eq("type", "insights_bundle")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )

    if not response.data:
        return None
    content = response.data[0].get("content")
    return content if isinstance(content, dict) else None


async def _run_feature(
    feature_name: str,
    run_feature: Callable[[], Awaitable[Any]],
) -> Any:
    try:
        result = await run_feature()
        if result is None:
            raise RuntimeError(f"{feature_name} returned no result.")
        return result
    except GroqBudgetExceeded as exc:
        retry_after = (
            exc.retry_after
            if exc.retryable
            else int(FAILED_BUNDLE_RETRY_DELAY.total_seconds())
        )
        retry_at = datetime.now(timezone.utc) + timedelta(seconds=retry_after)
        logger.info(
            "Insights feature %s is %s for %ss: %s",
            feature_name,
            "queued" if exc.retryable else "unavailable",
            retry_after,
            exc,
        )
        return {
            "status": "queued" if exc.retryable else "unavailable",
            "error": str(exc),
            "error_code": exc.code,
            "retry_after_seconds": retry_after,
            "retry_at": retry_at.isoformat(),
        }
    except Exception as exc:
        logger.warning("Insights feature %s failed: %s", feature_name, exc)
        retry_at = datetime.now(timezone.utc) + FAILED_BUNDLE_RETRY_DELAY
        return {
            "status": "unavailable",
            "error": str(exc),
            "error_code": "feature_error",
            "retry_after_seconds": int(FAILED_BUNDLE_RETRY_DELAY.total_seconds()),
            "retry_at": retry_at.isoformat(),
        }


async def build_and_store_bundle(
    project_id: str,
    notify: bool = False,
    source_signature: str | None = None,
    previous_bundle: dict | None = None,
) -> dict:
    db = await _get_db()
    if source_signature is None:
        source_signature = await get_project_structure_signature(project_id)

    feature_jobs = [
        ("health", lambda: run_health_agent(project_id)),
        ("timeline", lambda: run_deadline_agent(project_id, notify=notify)),
        ("summary", lambda: run_summary_agent(project_id, summary_type="leader")),
        ("bottleneck", lambda: run_bottleneck_agent(project_id, notify=notify)),
        ("leader_next_step", lambda: run_leader_next_step_agent(project_id)),
    ]
    results: dict[str, Any] = {}
    feature_generated_at = {}
    previous_timestamps = (
        previous_bundle.get("feature_generated_at", {})
        if isinstance(previous_bundle, dict)
        else {}
    )
    previous_is_usable = (
        isinstance(previous_bundle, dict)
        and previous_bundle.get("source_signature") == source_signature
    )
    current_time = datetime.now(timezone.utc)

    for feature_name, run_feature in feature_jobs:
        previous_result = previous_bundle.get(feature_name) if previous_is_usable else None
        previous_time = _parse_datetime(
            previous_timestamps.get(feature_name)
            if isinstance(previous_timestamps, dict)
            else None
        )
        previous_is_fresh = (
            previous_time is not None
            and current_time - previous_time < INSIGHTS_CACHE_MAX_AGE
        )
        if (
            previous_result is not None
            and previous_is_fresh
            and not _feature_has_error(previous_result)
        ):
            results[feature_name] = previous_result
            feature_generated_at[feature_name] = previous_time.isoformat()
            logger.debug("Reusing cached insights feature %s for project %s", feature_name, project_id)
            continue

        logger.info("Running queued insights feature %s for project %s", feature_name, project_id)
        results[feature_name] = await _run_feature(feature_name, run_feature)
        feature_generated_at[feature_name] = datetime.now(timezone.utc).isoformat()

    bottleneck_result = results["bottleneck"]
    bottleneck_wrapped = (
        {"bottlenecks": bottleneck_result}
        if isinstance(bottleneck_result, list)
        else bottleneck_result
    )
    bundle = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "feature_generated_at": feature_generated_at,
        "source_signature": source_signature,
        "bottleneck": bottleneck_wrapped,
        "health": results["health"],
        "timeline": results["timeline"],
        "summary": results["summary"],
        "leader_next_step": results["leader_next_step"],
    }

    cache_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"nexus-insights-bundle:{project_id}"))
    await db.table("ai_outputs").upsert({
        "id": cache_id,
        "type": "insights_bundle",
        "project_id": project_id,
        "content": bundle,
        "created_at": bundle["generated_at"],
    }, on_conflict="id").execute()

    return bundle


def _contains_unavailable_result(value: Any) -> bool:
    if isinstance(value, dict):
        status = str(value.get("status", "")).lower()
        if status in {"unavailable", "error", "failed", "pending"}:
            return True
        if value.get("service_unavailable") is True or value.get("error"):
            return True
        return any(_contains_unavailable_result(item) for item in value.values())
    if isinstance(value, list):
        return any(_contains_unavailable_result(item) for item in value)
    return False


def _parse_datetime(value: Any) -> datetime | None:
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except (TypeError, ValueError):
        return None


def _feature_has_error(value: Any) -> bool:
    if not isinstance(value, dict):
        return False
    status = str(value.get("status", "")).lower()
    return (
        status in {"unavailable", "error", "failed", "pending", "queued"}
        or value.get("service_unavailable") is True
        or bool(value.get("error"))
    )


def _bundle_has_missing_results(bundle: dict) -> bool:
    health = bundle.get("health")
    timeline = bundle.get("timeline")
    summary = bundle.get("summary")
    bottleneck = bundle.get("bottleneck")
    next_step = bundle.get("leader_next_step")

    return (
        not isinstance(health, dict)
        or not health.get("ai_summary")
        or not isinstance(timeline, dict)
        or not timeline
        or not isinstance(summary, dict)
        or not summary
        or not isinstance(bottleneck, dict)
        or "bottlenecks" not in bottleneck
        or not isinstance(next_step, str)
        or not next_step.strip()
    )


def _cached_bundle_needs_refresh(bundle: dict, now: datetime | None = None) -> bool:
    generated_at = bundle.get("generated_at")
    generated_at = _parse_datetime(generated_at)
    if generated_at is None:
        return True

    current_time = now or datetime.now(timezone.utc)
    feature_timestamps = bundle.get("feature_generated_at")
    feature_timestamps = feature_timestamps if isinstance(feature_timestamps, dict) else {}
    for feature_name in INSIGHT_FEATURES:
        result = bundle.get(feature_name)
        feature_time = _parse_datetime(feature_timestamps.get(feature_name)) or generated_at
        feature_age = current_time - feature_time

        if _feature_has_error(result):
            retry_at = _parse_datetime(result.get("retry_at")) if isinstance(result, dict) else None
            if retry_at is not None:
                if current_time >= retry_at:
                    return True
            elif feature_age >= FAILED_BUNDLE_RETRY_DELAY:
                return True
        elif result is None or feature_age < timedelta(0) or feature_age >= INSIGHTS_CACHE_MAX_AGE:
            return True

    return _bundle_has_missing_results(bundle) and current_time - generated_at >= FAILED_BUNDLE_RETRY_DELAY


async def get_or_build_bundle(project_id: str, force: bool = False, notify: bool = False) -> dict:
    if force:
        logger.debug(
            "Insights revalidation requested for project %s; checking cache freshness",
            project_id,
        )

    source_signature = await get_project_structure_signature(project_id)
    cached = await get_cached_bundle(project_id)
    if (
        cached
        and cached.get("source_signature") == source_signature
        and not _cached_bundle_needs_refresh(cached)
    ):
        return cached

    async with _bundle_build_lock:
        source_signature = await get_project_structure_signature(project_id)
        cached = await get_cached_bundle(project_id)
        if (
            cached
            and cached.get("source_signature") == source_signature
            and not _cached_bundle_needs_refresh(cached)
        ):
            return cached

        return await build_and_store_bundle(
            project_id,
            notify=notify,
            source_signature=source_signature,
            previous_bundle=cached,
        )
