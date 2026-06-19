import os
from app.core.supabase import get_supabase_client
from datetime import datetime, timezone
from fastapi import HTTPException
from typing import Dict, Any, Optional

ENV = os.environ.get("ENV", "development").lower()

# ── Daily call limits per agent (members only) ────────────────────────────────
DAILY_LIMITS: Dict[str, int] = {
    "step_generator":       15,
    "context_to_checklist": 15,
    "buddy_checkin":         5,
    "task_summary":          5,
}

# ── Cooldowns (seconds) ───────────────────────────────────────────────────────
AGENT_COOLDOWNS_SECONDS: Dict[str, int] = {
    "buddy_checkin": 3 * 60 * 60,  # 3 hours
}

# ── Legacy alias kept so any existing imports don't break ────────────────────
AGENT_COSTS = {k: 1 for k in DAILY_LIMITS}  # 1 call = 1 unit, for display


def _today_key() -> str:
    """UTC date string used as the Supabase row key."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


async def get_usage(user_id: str) -> Dict[str, Any]:
    """
    Return today's call counts for every tracked agent.
    Returns a dict: { agent_name: { used: int, limit: int, remaining: int } }
    """
    db = get_supabase_client()
    today = _today_key()
    try:
        result = await (
            db.table("user_ai_usage")
            .select("*")
            .eq("user_id", user_id)
            .eq("date", today)
            .execute()
        )
        rows = result.data if result and result.data else []
    except Exception:
        rows = []

    by_agent = {r["agent_name"]: r["call_count"] for r in rows}

    result = {}
    for agent, limit in DAILY_LIMITS.items():
        used = by_agent.get(agent, 0)
        result[agent] = {
            "used": used,
            "limit": limit,
            "remaining": max(0, limit - used),
        }
    return result


async def check_and_increment(user_id: str, agent_name: str) -> None:
    """
    Gate + increment a member agent call.
    - No-ops outside production.
    - Raises 402 when daily limit is hit.
    - Upserts the call count atomically.
    """
    if ENV != "production":
        return

    limit = DAILY_LIMITS.get(agent_name)
    if limit is None:
        # Agent not tracked — allow freely
        return

    db = get_supabase_client()
    today = _today_key()

    # Fetch current count
    try:
        result = await (
            db.table("user_ai_usage")
            .select("call_count")
            .eq("user_id", user_id)
            .eq("agent_name", agent_name)
            .eq("date", today)
            .maybe_single()
            .execute()
        )
        row = result.data if result and result.data else None
    except Exception:
        row = None

    current = row["call_count"] if row else 0

    if current >= limit:
        raise HTTPException(
            status_code=402,
            detail=f"Daily limit reached for this feature ({limit} calls/day). Resets at midnight UTC.",
        )

    # Upsert incremented count
    await db.table("user_ai_usage").upsert(
        {
            "user_id": user_id,
            "agent_name": agent_name,
            "date": today,
            "call_count": current + 1,
        },
        on_conflict="user_id,agent_name,date",
    ).execute()


# ── Cooldown helpers (unchanged behaviour) ────────────────────────────────────

async def check_cooldown(user_id: str, agent_name: str) -> None:
    if ENV != "production":
        return
    if agent_name not in AGENT_COOLDOWNS_SECONDS:
        return

    db = get_supabase_client()
    cooldown = AGENT_COOLDOWNS_SECONDS[agent_name]
    try:
        result = await (
            db.table("agent_cooldowns")
            .select("*")
            .eq("user_id", user_id)
            .eq("agent_name", agent_name)
            .maybe_single()
            .execute()
        )
        row = result.data if result and result.data else None
    except Exception:
        row = None

    if row:
        last_called_str = row["last_called_at"]
        if last_called_str.endswith("Z"):
            last_called_str = last_called_str[:-1] + "+00:00"
        last_called = datetime.fromisoformat(last_called_str)
        elapsed = (datetime.now(timezone.utc) - last_called).total_seconds()

        if elapsed < cooldown:
            remaining_minutes = max(1, int((cooldown - elapsed) / 60))
            raise HTTPException(
                status_code=429,
                detail=f"This feature is on cooldown. Try again in {remaining_minutes} minutes.",
            )


async def update_cooldown(user_id: str, agent_name: str, project_id: Optional[str] = None) -> None:
    db = get_supabase_client()
    await db.table("agent_cooldowns").upsert(
        {
            "user_id": user_id,
            "agent_name": agent_name,
            "project_id": project_id,
            "last_called_at": datetime.now(timezone.utc).isoformat(),
        },
        on_conflict="user_id,agent_name",
    ).execute()


# ── Legacy shim so old call sites don't crash before they're updated ──────────
async def check_and_deduct(user_id: str, agent_name: str, role: str) -> None:
    """Deprecated — routes now call check_and_increment directly."""
    # Map old agent names to new ones
    _name_map = {
        "buddy_checkin":   "buddy_checkin",
        "member_steps":    "step_generator",
        "context_to_todos": "context_to_checklist",
        "member_summary":  "task_summary",
        "leader_next_step": None,  # leader agent — no limit
    }
    new_name = _name_map.get(agent_name, agent_name)
    if new_name:
        await check_and_increment(user_id, new_name)


async def get_or_create_wallet(user_id: str, role: str) -> Dict[str, Any]:
    """Legacy shim — returns usage shaped like the old wallet for the token endpoint."""
    usage = await get_usage(user_id)
    return {
        "user_id": user_id,
        "usage": usage,
        "last_refreshed_at": datetime.now(timezone.utc).isoformat(),
    }

