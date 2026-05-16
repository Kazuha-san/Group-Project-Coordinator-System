"""
summary.py — Summary Agent
Generates a daily AI digest of project progress.
Sent to all team members via Gmail and stored in ai_outputs.
"""

from app.core.gemini import flash
from app.core.supabase import db


# ── Summary Agent ─────────────────────────────────────────────────────────────

async def generate_daily_summary(project_id: str) -> dict:
    """
    Generates a daily progress digest.
    Called by APScheduler cron or manually by leader.
    After generating, sends via Gmail to all project members.
    """

    # TODO: fetch tasks completed since last summary
    # TODO: fetch new commits from github snapshot
    # TODO: fetch open conflicts
    # TODO: fetch upcoming deadlines

    activity = {}  # fill from above

    prompt = f"""
    Write a concise daily project summary for a student development team.
    
    Activity since last summary: {activity}
    
    Include: what was completed, what's in progress, any blockers, what's due soon.
    Keep it under 200 words. Be encouraging but honest.
    Return as plain text (not JSON) — this will be sent as an email.
    """

    response = await flash.generate_content_async(prompt)

    # TODO: store in ai_outputs with type='summary'
    # TODO: trigger Gmail send to all project members
    return {"summary": response.text}
