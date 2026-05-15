"""
conflict.py — Conflict Resolution Agent
summary.py  — Summary Agent
deadline.py — Deadline Tracking Agent

All use flash model. All follow the same pattern:
1. Collect context from Supabase
2. Build prompt
3. Call flash.generate_content_async()
4. Parse JSON response
5. Store in ai_outputs
6. Return result
"""

from app.core.gemini import flash
from app.core.supabase import db


# ── Conflict Resolution ───────────────────────────────────────────────────────

async def suggest_conflict_resolution(conflict_id: str) -> dict:
    """
    Takes a conflict record and suggests resolution options.
    Called automatically when a conflict is raised.
    """

    # TODO: fetch conflict from db by conflict_id
    # TODO: fetch project context (tasks, members, recent activity)

    conflict = {}   # fill from db
    project_context = {}  # fill from db

    prompt = f"""
    A conflict has been raised in a student project team.
    
    Conflict details: {conflict}
    Project context: {project_context}
    
    Suggest 2-3 resolution options for the project leader.
    For each option return:
    - action: what to do
    - rationale: why this helps
    - impact: what changes as a result
    
    Respond ONLY in valid JSON as a list.
    """

    response = await flash.generate_content_async(prompt)

    # TODO: parse and store in ai_outputs with type='conflict_suggestion'
    return {"raw": response.text}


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


# ── Deadline Tracking Agent ───────────────────────────────────────────────────

async def generate_milestones(project_id: str) -> dict:
    """
    Called on project creation. Breaks the final deadline into internal milestones.
    Also called daily to check if team is on track.
    """

    # TODO: fetch project deadline, total tasks, member count
    # TODO: fetch current progress %

    project_info = {}  # fill from db

    prompt = f"""
    You are helping a student team plan their project timeline.
    
    Project info: {project_info}
    
    Generate a milestone breakdown from today to the deadline.
    For each milestone return:
    - title: short name
    - target_date: ISO date string
    - description: what should be done by this date
    - completion_criteria: how to know it's done
    
    Respond ONLY in valid JSON as a list ordered by target_date.
    """

    response = await flash.generate_content_async(prompt)

    # TODO: parse and store in ai_outputs with type='milestones'
    return {"raw": response.text}
