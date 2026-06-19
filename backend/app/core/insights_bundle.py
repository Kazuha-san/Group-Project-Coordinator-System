import asyncio
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from app.agents.bottleneck import run_bottleneck_agent
from app.agents.health_agent import run_health_agent
from app.agents.deadline import run_deadline_agent
from app.agents.summary import run_summary_agent
from app.agents.leader_next_step import run_leader_next_step_agent


async def _get_db():
    """Get an async Supabase client for use in scheduled jobs."""
    from dotenv import load_dotenv
    load_dotenv()
    from supabase import acreate_client
    from app.core.supabase import SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
    return await acreate_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


async def get_project_last_activity(project_id: str) -> Optional[datetime]:
    """
    Query the max(updated_at) or created_at across tasks, conflicts,
    and conflict_messages for a given project_id.
    Falls back gracefully if a table doesn't exist.
    """
    db = await _get_db()
    
    try:
        # Try tasks table first (most likely to have updated_at)
        result = (
            await db.table("tasks")
            .select("max(updated_at) as max_updated, max(created_at) as max_created")
            .eq("project_id", project_id)
            .execute()
        )
        if result.data and result.data[0]:
            row = result.data[0]
            max_val = row.get("max_updated") or row.get("max_created")
            if max_val:
                return _parse_datetime(max_val)

        # Try conflicts table
        result = (
            await db.table("conflicts")
            .select("max(updated_at) as max_updated, max(created_at) as max_created")
            .eq("project_id", project_id)
            .execute()
        )
        if result.data and result.data[0]:
            row = result.data[0]
            max_val = row.get("max_updated") or row.get("max_created")
            if max_val:
                return _parse_datetime(max_val)

        # Try conflict_messages table
        result = (
            await db.table("conflict_messages")
            .select("max(created_at) as max_created")
            .eq("project_id", project_id)
            .execute()
        )
        if result.data and result.data[0]:
            row = result.data[0]
            max_val = row.get("max_created")
            if max_val:
                return _parse_datetime(max_val)

    except Exception as e:
        # Fall back gracefully if table doesn't exist or query fails
        pass
    
    return None


def _parse_datetime(dt_str: str) -> Optional[datetime]:
    """Parse datetime string from Supabase."""
    if not dt_str:
        return None
    try:
        if dt_str.endswith('Z'):
            dt_str = dt_str[:-1] + '+00:00'
        return datetime.fromisoformat(dt_str)
    except (ValueError, TypeError):
        return None


async def can_force_rebuild(project_id: str, max_per_hour: int = 2) -> bool:
    """Allow at most max_per_hour forced rebuilds per project per hour."""
    db = await _get_db()
    one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    response = await db.table("ai_outputs") \
        .select("id") \
        .eq("project_id", project_id) \
        .eq("type", "insights_bundle") \
        .gte("created_at", one_hour_ago) \
        .execute()
    return len(response.data or []) < max_per_hour


async def get_cached_bundle(project_id: str) -> dict | None:
    db = await _get_db()
    response = await db.table("ai_outputs") \
        .select("*") \
        .eq("project_id", project_id) \
        .eq("type", "insights_bundle") \
        .order("created_at", desc=True) \
        .limit(1) \
        .execute()
    
    if not response.data:
        return None
        
    row = response.data[0]
    created_at_str = row.get("created_at")
    if not created_at_str:
        return None
        
    if created_at_str.endswith('Z'):
        created_at_str = created_at_str[:-1] + '+00:00'
    
    created_at = datetime.fromisoformat(created_at_str)
    now = datetime.now(timezone.utc)
    
    # Check if created_at is within last 12 hours
    if (now - created_at) > timedelta(hours=12):
        return None
    
    # Additional stale check: if project data changed recently
    project_last_activity = await get_project_last_activity(project_id)
    if project_last_activity is not None:
        age = now - created_at
        if project_last_activity > created_at and age > timedelta(minutes=30):
            return None
    
    return row.get("content")


async def _run_with_retry(coro_func, project_id: str, is_bottleneck=False, **kwargs):
    try:
        res = await coro_func(project_id, **kwargs)
        if is_bottleneck and (res is None or res == []):
            raise Exception("Fallback value returned")
        if not is_bottleneck and res is None:
            raise Exception("Fallback value returned")
        return res
    except Exception as e:
        # Retry once (using the strong model inherently called by the agent)
        try:
            res = await coro_func(project_id, **kwargs)
            if is_bottleneck and (res is None or res == []):
                return {"status": "unavailable", "error": "Fallback value returned on retry"}
            if not is_bottleneck and res is None:
                return {"status": "unavailable", "error": "Fallback value returned on retry"}
            return res
        except Exception as retry_e:
            return {"status": "unavailable", "error": str(retry_e)}

async def build_and_store_bundle(project_id: str, notify: bool = False) -> dict:
    db = await _get_db()
    results = await asyncio.gather(
        _run_with_retry(run_bottleneck_agent, project_id, is_bottleneck=True, notify=notify),
        _run_with_retry(run_health_agent, project_id),
        _run_with_retry(run_deadline_agent, project_id, notify=notify),
        _run_with_retry(run_summary_agent, project_id, summary_type="leader"),
        _run_with_retry(run_leader_next_step_agent, project_id),
        return_exceptions=True
    )
    
    bottleneck_result, health_result, deadline_result, summary_result, leader_next_step_result = results
    
    def safe_result(res):
        if isinstance(res, Exception):
            return {"status": "unavailable", "error": str(res)}
        if res is None:
            return None
        return res
        
    # Wrap bottleneck result in {"bottlenecks": [...]} format for frontend compatibility
    bottleneck_wrapped = {"bottlenecks": safe_result(bottleneck_result)} if isinstance(bottleneck_result, list) else safe_result(bottleneck_result)
    
    bundle = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "bottleneck": bottleneck_wrapped,
        "health": safe_result(health_result),
        "timeline": safe_result(deadline_result),
        "summary": safe_result(summary_result),
        "leader_next_step": safe_result(leader_next_step_result),
    }
    
    await db.table("ai_outputs").insert({
        "id": str(uuid.uuid4()),
        "type": "insights_bundle",
        "project_id": project_id,
        "content": bundle,
        "created_at": bundle["generated_at"]
    }).execute()
    
    return bundle


async def get_or_build_bundle(project_id: str, force: bool = False, notify: bool = False) -> dict:
    if force:
        return await build_and_store_bundle(project_id, notify=notify)
    
    cached = await get_cached_bundle(project_id)
    if cached is not None:
        return cached
        
    return await build_and_store_bundle(project_id, notify=notify)