"""
health_agent.py — Project Health Statistics Agent

Runs every 24 hours per project. Compares actual vs expected progress,
computes velocity, generates an AI health summary, and stores a snapshot.
The frontend reads the latest snapshot to show the Project Health Card.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import date, datetime, timezone
from typing import Optional

from app.core.groq_client import groq_generate_json_with_backup, GROQ_FAST_MODEL
from app.core.supabase import get_supabase_client
from app.core.agent_context import build_shared_context, format_workspace_context

logger = logging.getLogger(__name__)


def _calculate_expected_progress(created_at: str | None, deadline: str | None) -> float:
    """How far through the timeline should we be right now (0–100)?"""
    if not created_at or not deadline:
        return 0.0
    try:
        created = datetime.fromisoformat(str(created_at).replace("Z", "+00:00"))
        deadline_dt = datetime.fromisoformat(str(deadline).replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        if not created.tzinfo:
            created = created.replace(tzinfo=timezone.utc)
        if not deadline_dt.tzinfo:
            deadline_dt = deadline_dt.replace(tzinfo=timezone.utc)
        total_days = (deadline_dt - created).days
        if total_days <= 0:
            return 100.0
        elapsed = (now - created).days
        return min(100.0, max(0.0, (elapsed / total_days) * 100.0))
    except Exception:
        return 0.0


def _velocity_score(tasks: list, days_elapsed: int) -> float:
    """Tasks completed per day over the project lifetime."""
    if days_elapsed <= 0:
        return 0.0
    done = len([t for t in tasks if (t.get("status") or "") in ("done", "completed")])
    return round(done / days_elapsed, 3)


def _health_label(actual: float, expected: float, overdue_count: int) -> str:
    if overdue_count > 3 or (expected - actual) > 25:
        return "critical"
    if overdue_count > 0 or (expected - actual) > 12:
        return "at_risk"
    if (expected - actual) > 5:
        return "behind"
    return "on_track"


def _days_remaining(deadline: str | None) -> int | None:
    if not deadline:
        return None
    try:
        deadline_date = date.fromisoformat(str(deadline)[:10])
    except ValueError:
        return None
    return (deadline_date - date.today()).days


def _build_health_prompt(
    ctx,
    actual_progress: float,
    expected_progress: float,
    card_metrics: dict,
) -> str:
    gap = expected_progress - actual_progress
    status_word = "ahead of" if gap < 0 else ("on") if abs(gap) <= 5 else "behind"
    
    member_lines = "\n".join(
        f"- {m.get('name')}: {m.get('done', 0)}/{m.get('total', 0)} tasks done, "
        f"{m.get('stuck', 0)} in progress"
        for m in ctx.members
    )
    overdue_lines = "\n".join(
        f"- '{t.get('title')}' ({t.get('days_overdue')}d overdue, assigned to {t.get('assignee')})"
        for t in ctx.overdue_tasks[:5]
    ) or "None"

    return f"""
You are analyzing project health for a 24-hour snapshot report.

PROJECT: {ctx.project.get('name')}
Deadline: {ctx.project.get('deadline')}
Actual progress: {actual_progress:.1f}%
Expected progress: {expected_progress:.1f}%
Gap: {abs(gap):.1f}% {status_word} schedule
Tasks: {ctx.done_count}/{ctx.total_count} done
Overdue tasks: {len(ctx.overdue_tasks)}
Open conflicts: {len(ctx.open_conflicts)}

HEALTH CARD METRICS (copy these values exactly into the JSON):
actual_progress: {card_metrics["actual_progress"]}
expected_progress: {card_metrics["expected_progress"]}
tasks_done: {card_metrics["tasks_done"]}
tasks_total: {card_metrics["tasks_total"]}
tasks_remaining: {card_metrics["tasks_remaining"]}
active_blockers: {card_metrics["active_blockers"]}
days_remaining: {"null" if card_metrics["days_remaining"] is None else card_metrics["days_remaining"]}

PROJECT WORKSPACE CONTEXT:
{format_workspace_context(ctx.workspace)}

TEAM:
{member_lines or 'No members yet.'}

OVERDUE TASKS:
{overdue_lines}

Generate a project health JSON snapshot with these exact fields:
- actual_progress: number, copied exactly from the health card metrics above
- expected_progress: number, copied exactly from the health card metrics above
- tasks_done: integer, copied exactly from the health card metrics above
- tasks_total: integer, copied exactly from the health card metrics above
- tasks_remaining: integer, copied exactly from the health card metrics above
- active_blockers: integer, copied exactly from the health card metrics above
- days_remaining: integer or null, copied exactly from the health card metrics above
- health_label: "on_track" | "behind" | "at_risk" | "critical"
- gap_analysis: one sentence explaining the progress gap
- velocity_trend: "accelerating" | "steady" | "slowing" | "stalled"
- top_risk: the single biggest risk to the deadline (1 sentence, specific)
- recommendation: one concrete action the leader should take today (specific names/tasks)
- projected_completion: "on_time" | "early" | "late_N_days" where N is estimated days late

Be specific. Use member names and task names from the data above.
Return ONLY valid JSON, no markdown.
"""


def _validated_card_metrics(ai_result: dict, expected: dict) -> dict:
    metrics = {}
    for key, expected_value in expected.items():
        reported_value = ai_result.get(key)
        if key not in ai_result or isinstance(reported_value, bool) or reported_value != expected_value:
            logger.warning("Health agent returned an invalid %s; using project data", key)
            reported_value = expected_value
        metrics[key] = reported_value
    return metrics


async def run_health_agent(project_id: str) -> Optional[dict]:
    """
    Run the health agent for a project. Builds a snapshot and stores it.
    Returns the snapshot dict or None on failure.
    """
    try:
        ctx = await build_shared_context(project_id)

        actual_progress = round(ctx.progress_pct, 2)
        expected_progress = _calculate_expected_progress(
            ctx.project.get("created_at"),
            ctx.project.get("deadline"),
        )
        expected_progress = round(expected_progress, 2)
        card_metrics = {
            "actual_progress": actual_progress,
            "expected_progress": expected_progress,
            "tasks_done": ctx.done_count,
            "tasks_total": ctx.total_count,
            "tasks_remaining": max(ctx.total_count - ctx.done_count, 0),
            "active_blockers": len(ctx.open_conflicts),
            "days_remaining": _days_remaining(ctx.project.get("deadline")),
        }

        # Days elapsed for velocity
        try:
            created = datetime.fromisoformat(
                str(ctx.project.get("created_at")).replace("Z", "+00:00")
            )
            if not created.tzinfo:
                created = created.replace(tzinfo=timezone.utc)
            days_elapsed = max(1, (datetime.now(timezone.utc) - created).days)
        except Exception:
            days_elapsed = 1

        velocity = _velocity_score(ctx.tasks, days_elapsed)
        health = _health_label(actual_progress, expected_progress, len(ctx.overdue_tasks))

        # Ask Groq for richer analysis.
        prompt = _build_health_prompt(ctx, actual_progress, expected_progress, card_metrics)
        ai_result = await groq_generate_json_with_backup(
            primary_model=GROQ_FAST_MODEL,
            system="You are an intelligent project management assistant. Always respond with valid JSON only.",
            user=prompt,
            fallback={
                **card_metrics,
                "health_label": health,
                "gap_analysis": f"Project is {abs(expected_progress - actual_progress):.1f}% behind expected pace.",
                "velocity_trend": "steady",
                "top_risk": "Deadline risk due to current pace.",
                "recommendation": "Review overdue tasks and redistribute workload.",
                "projected_completion": "on_time" if actual_progress >= expected_progress else "late_7_days",
            }
        )
        reported_card_metrics = _validated_card_metrics(ai_result, card_metrics)

        snapshot = {
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "snapshot_date": date.today().isoformat(),
            "actual_progress": reported_card_metrics["actual_progress"],
            "expected_progress": reported_card_metrics["expected_progress"],
            "tasks_done": reported_card_metrics["tasks_done"],
            "tasks_total": reported_card_metrics["tasks_total"],
            "overdue_count": len(ctx.overdue_tasks),
            "velocity_score": velocity,
            "health_label": ai_result.get("health_label", health),
            "ai_summary": ai_result.get("gap_analysis", ""),
            "raw_data": {
                "velocity_trend": ai_result.get("velocity_trend", "steady"),
                "top_risk": ai_result.get("top_risk", ""),
                "recommendation": ai_result.get("recommendation", ""),
                "projected_completion": ai_result.get("projected_completion", "on_time"),
                "open_conflicts": len(ctx.open_conflicts),
                "tasks_remaining": reported_card_metrics["tasks_remaining"],
                "active_blockers": reported_card_metrics["active_blockers"],
                "days_remaining": reported_card_metrics["days_remaining"],
                "gap_pct": round(expected_progress - actual_progress, 2),
            },
        }

        db = get_supabase_client()
        # Upsert by project_id + snapshot_date
        await db.table("project_health_snapshots").upsert(
            snapshot,
            on_conflict="project_id,snapshot_date"
        ).execute()

        logger.info(
            "Health snapshot for %s: actual=%.1f%% expected=%.1f%% health=%s",
            ctx.project.get("name"), actual_progress, expected_progress, snapshot["health_label"]
        )
        return snapshot

    except Exception as exc:
        logger.error("Health agent failed for %s: %s", project_id, exc)
        return None


async def get_latest_health_snapshot(project_id: str) -> Optional[dict]:
    """Fetch the most recent health snapshot. Runs agent if none exists today."""
    try:
        db = get_supabase_client()
        result = await (
            db.table("project_health_snapshots")
            .select("*")
            .eq("project_id", project_id)
            .order("snapshot_date", desc=True)
            .limit(1)
            .execute()
        )
        rows = result.data or []
        if rows:
            return rows[0]
        # No snapshot yet — generate one now
        return await run_health_agent(project_id)
    except Exception as exc:
        logger.error("Failed to fetch health snapshot for %s: %s", project_id, exc)
        return None