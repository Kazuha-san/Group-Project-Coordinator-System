import os
from app.core.supabase import db
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from typing import Dict, Any, Optional

ENV = os.environ.get("ENV", "development").lower()

WEEKLY_BUDGET_MEMBER = 50.0
WEEKLY_BUDGET_LEADER = 80.0

AGENT_COSTS = {
    "buddy_checkin": 5.0,
    "member_steps": 2.5,
    "context_to_todos": 2.0,
    "leader_next_step": 3.0,
    "member_summary": 5.0,
}

AGENT_COOLDOWNS_SECONDS = {
    "buddy_checkin": 3 * 60 * 60,  # 3 hours
}

def get_or_create_wallet(user_id: str, role: str) -> Dict[str, Any]:
    response = db.table("user_ai_tokens").select("*").eq("user_id", user_id).execute()
    budget = WEEKLY_BUDGET_LEADER if role == "leader" else WEEKLY_BUDGET_MEMBER
    
    now = datetime.now(timezone.utc)
    
    if not response.data:
        # Insert a new wallet
        new_row = {
            "user_id": user_id,
            "weekly_budget": budget,
            "tokens_remaining": budget,
            "last_refreshed_at": now.isoformat()
        }
        res = db.table("user_ai_tokens").insert(new_row).execute()
        return res.data[0]
        
    row = response.data[0]
    
    # Parse last_refreshed_at, handling 'Z' for UTC
    last_refreshed_str = row["last_refreshed_at"]
    if last_refreshed_str.endswith('Z'):
        last_refreshed_str = last_refreshed_str[:-1] + '+00:00'
    last_refreshed = datetime.fromisoformat(last_refreshed_str)
    
    # Check if date has changed (daily refresh at midnight UTC)
    if now.date() > last_refreshed.date():
        update_data = {
            "tokens_remaining": budget,
            "weekly_budget": budget,
            "last_refreshed_at": now.isoformat()
        }
        res = db.table("user_ai_tokens").update(update_data).eq("user_id", user_id).execute()
        return res.data[0]
        
    return row

def check_and_deduct(user_id: str, agent_name: str, role: str) -> None:
    if ENV != "production":
        return
    wallet = get_or_create_wallet(user_id, role)
    cost = AGENT_COSTS.get(agent_name, 0.0)
    
    if wallet["tokens_remaining"] < cost:
        raise HTTPException(
            status_code=402, 
            detail="Insufficient AI tokens. Your daily budget refreshes at midnight UTC."
        )
        
    new_remaining = wallet["tokens_remaining"] - cost
    db.table("user_ai_tokens").update({"tokens_remaining": new_remaining}).eq("user_id", user_id).execute()

def check_cooldown(user_id: str, agent_name: str) -> None:
    if ENV != "production":
        return
    if agent_name not in AGENT_COOLDOWNS_SECONDS:
        return
        
    cooldown = AGENT_COOLDOWNS_SECONDS[agent_name]
    response = db.table("agent_cooldowns").select("*").eq("user_id", user_id).eq("agent_name", agent_name).execute()
    
    if response.data:
        row = response.data[0]
        last_called_str = row["last_called_at"]
        if last_called_str.endswith('Z'):
            last_called_str = last_called_str[:-1] + '+00:00'
            
        last_called = datetime.fromisoformat(last_called_str)
        now = datetime.now(timezone.utc)
        elapsed = (now - last_called).total_seconds()
        
        if elapsed < cooldown:
            remaining_seconds = cooldown - elapsed
            remaining_minutes = max(1, int(remaining_seconds / 60))
            raise HTTPException(
                status_code=429, 
                detail=f"This feature is on cooldown. Try again in {remaining_minutes} minutes."
            )

def update_cooldown(user_id: str, agent_name: str, project_id: Optional[str] = None) -> None:
    now = datetime.now(timezone.utc).isoformat()
    data = {
        "user_id": user_id,
        "agent_name": agent_name,
        "project_id": project_id,
        "last_called_at": now
    }
    db.table("agent_cooldowns").upsert(data, on_conflict="user_id,agent_name").execute()
