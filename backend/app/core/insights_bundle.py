import asyncio
import uuid
from datetime import datetime, timezone, timedelta
from app.core.supabase import db
from app.agents.bottleneck import run_bottleneck_agent
from app.agents.health_agent import run_health_agent
from app.agents.deadline import run_deadline_agent
from app.agents.summary import run_summary_agent

def get_cached_bundle(project_id: str) -> dict | None:
    response = db.table("ai_outputs") \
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
    if (now - created_at) <= timedelta(hours=12):
        return row.get("content")
        
    return None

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

async def build_and_store_bundle(project_id: str) -> dict:
    results = await asyncio.gather(
        _run_with_retry(run_bottleneck_agent, project_id, is_bottleneck=True),
        _run_with_retry(run_health_agent, project_id),
        _run_with_retry(run_deadline_agent, project_id),
        _run_with_retry(run_summary_agent, project_id, summary_type="leader"),
        return_exceptions=True
    )
    
    bottleneck_result, health_result, deadline_result, summary_result = results
    
    def safe_result(res):
        if isinstance(res, Exception):
            return {"status": "unavailable", "error": str(res)}
        return res
        
    bundle = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "bottleneck": safe_result(bottleneck_result),
        "health": safe_result(health_result),
        "timeline": safe_result(deadline_result),
        "summary": safe_result(summary_result),
    }
    
    db.table("ai_outputs").insert({
        "id": str(uuid.uuid4()),
        "type": "insights_bundle",
        "project_id": project_id,
        "content": bundle,
        "created_at": bundle["generated_at"]
    }).execute()
    
    return bundle

async def get_or_build_bundle(project_id: str) -> dict:
    cached = get_cached_bundle(project_id)
    if cached is not None:
        return cached
        
    return await build_and_store_bundle(project_id)
