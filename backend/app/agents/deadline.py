"""
deadline.py — Deadline Tracking Agent
Breaks the final project deadline into internal milestones.
Also checks daily if the team is on track and sends warnings.
"""

"""
deadline_agent.py — Deadline Tracking Agent
Using Gemini 2.5 Flash (matches ProjectSync tech stack)

Usage:
    python deadline_agent.py

Requires:
    pip install google-generativeai
    export GEMINI_API_KEY="your-key-here"
"""

import asyncio
import json
import logging
import re
from datetime import date, datetime
from typing import List

from app.core.gemini import client, flash_config
from app.core.supabase import db
import uuid

logger = logging.getLogger(__name__)


# ── HELPERS ───────────────────────────────────────────────────────────────────
def get_progress_pct(project_stats: dict) -> int:
    total = project_stats.get("total_tasks") or 0
    done = project_stats.get("done_tasks") or 0
    return round((done / total) * 100) if total else 0


def days_until_deadline(project_deadline: str) -> int:
    try:
        return (date.fromisoformat(project_deadline) - date.today()).days
    except Exception:
        return 0


def expected_progress_pct(project_stats: dict) -> int:
    try:
        created_at_str = project_stats.get("created_at")
        if not created_at_str:
            return 0
        try:
            start = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).date()
        except ValueError:
            start = date.fromisoformat(created_at_str)

        deadline_str = project_stats.get("deadline")
        if not deadline_str:
            return 0
        deadline = date.fromisoformat(deadline_str)

        today = date.today()
        total_days = (deadline - start).days
        if total_days <= 0:
            return 100
        elapsed = (today - start).days
        return round((elapsed / total_days) * 100)
    except Exception:
        return 0


def _strip_fences(text: str) -> str:
    """Remove accidental markdown code fences from model output."""
    cleaned = text.strip()
    if cleaned.startswith("```") and cleaned.endswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.rsplit("```", 1)[0].strip()
    return cleaned


async def _ask(prompt: str) -> str:
    """Call Gemini asynchronously and return stripped response text."""
    response = await client.aio.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=flash_config
    )
    return _strip_fences(getattr(response, "text", getattr(response, "content", "")))


# ── 1. GENERATE MILESTONES ────────────────────────────────────────────────────
async def generate_milestones(project_id: str) -> list[dict]:
    """
    Asks Gemini to produce a milestone breakdown from today to the deadline.
    Saves result to milestones_output.json.

    In production: store in ai_outputs table (type='milestones').
    """
    logger.info("DEADLINE AGENT — Generating Milestones for project %s", project_id)

    # 1) Fetch project
    project_res = db.table("projects").select("id, name, deadline, created_at").eq("id", project_id).maybe_single().execute()
    project_row = project_res.data or {}

    # Compute task counts from the tasks table
    tasks_res = db.table("tasks").select("id, status").eq("project_id", project_id).execute()
    tasks_data = tasks_res.data or []

    # Compute member count from project_members table
    members_count_res = db.table("project_members").select("user_id").eq("project_id", project_id).execute()

    project_stats = {
        "id": project_row.get("id", project_id),
        "name": project_row.get("name", "Unknown"),
        "deadline": project_row.get("deadline"),
        "total_tasks": len(tasks_data),
        "done_tasks": sum(1 for t in tasks_data if t.get("status") in ("done", "completed")),
        "member_count": len(members_count_res.data or []),
        "created_at": project_row.get("created_at"),
    }

    today = date.today().isoformat()
    days_left = days_until_deadline(project_stats.get("deadline") or "")
    progress_pct = get_progress_pct(project_stats)

    # 2) Fetch members
    members_res = db.table("project_members").select("user_id, role, users(id, name)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = []
    for m in members_rows:
        user = m.get("users") or {}
        members.append({"name": user.get("name"), "done": 0, "total": 0})

    members_text = "\n".join(f'- {m["name"]}: {m["done"]}/{m["total"]} tasks done' for m in members)

    prompt = f"""
You are helping a student team plan their project timeline.

PROJECT: {project_stats.get('name')}
Start Date: {today}
Deadline: {project_stats.get('deadline')} ({days_left} days away)
Total Tasks: {project_stats.get('total_tasks')}
Current Progress: {project_stats.get('done_tasks')} done ({progress_pct}%)
Team Size: {project_stats.get('member_count')} members

TEAM PROGRESS:
{members_text}

Generate a milestone breakdown from today to the deadline.
Create 4 to 5 milestones spaced evenly between today and the deadline.

Each milestone must have:
- id                  : "m1", "m2", etc.
- title               : short milestone name (e.g. "Backend Auth Done")
- target_date         : ISO date string between today and deadline
- description         : what should be completed by this date
- tasks_expected_done : how many of the {project_stats.get('total_tasks')} total tasks should be done by this date
- completion_criteria : one sentence on how to know this milestone is achieved

Return a JSON array ordered by target_date.
"""

    logger.debug("Requesting milestones from Gemini for project %s", project_stats.get("name"))

    try:
        raw = await _ask(prompt)
        cleaned = _strip_fences(raw)
        milestones: list[dict] = json.loads(cleaned)
    except Exception as exc:
        logger.warning("Gemini milestone generation failed, using fallback milestones: %s", exc)
        # Create 4 realistic fallback milestones based on project deadline
        from datetime import timedelta
        deadline_str = project_stats.get("deadline")
        try:
            d_date = date.fromisoformat(deadline_str) if deadline_str else date.today() + timedelta(days=14)
        except Exception:
            d_date = date.today() + timedelta(days=14)
            
        milestones = [
            {
                "id": "m1",
                "title": "Milestone 1: Project Setup & Baseline",
                "target_date": (date.today() + timedelta(days=3)).isoformat(),
                "description": "Establish repository architecture and complete environment configurations.",
                "tasks_expected_done": max(1, round(project_stats.get('total_tasks', 4) * 0.25)),
                "completion_criteria": "All team members successfully bypass dev authentication and access the workspace dashboard."
            },
            {
                "id": "m2",
                "title": "Milestone 2: Functional Prototype Ready",
                "target_date": (date.today() + timedelta(days=7)).isoformat(),
                "description": "Implement core routing, data fetching services, and initial visual panels.",
                "tasks_expected_done": max(2, round(project_stats.get('total_tasks', 4) * 0.50)),
                "completion_criteria": "The core Kanban workspace operates smoothly with real-time updates and notifications."
            },
            {
                "id": "m3",
                "title": "Milestone 3: AI Integration & Edge Cases",
                "target_date": (date.today() + timedelta(days=10)).isoformat(),
                "description": "Integrate local agent fallbacks, state analysis flows, and user action trails.",
                "tasks_expected_done": max(3, round(project_stats.get('total_tasks', 4) * 0.75)),
                "completion_criteria": "The conflicts and bottleneck tabs operate securely with no blank page render loops."
            },
            {
                "id": "m4",
                "title": "Milestone 4: Final Testing & Optimization",
                "target_date": d_date.isoformat(),
                "description": "Conduct thorough visual polish, check responsiveness, and execute stress-testing profiles.",
                "tasks_expected_done": project_stats.get('total_tasks', 4),
                "completion_criteria": "The application deploys to the cloud infrastructure with full test suite coverage and 100% green builds."
            }
        ]

    logger.info("Generated %d milestones for project %s", len(milestones), project_stats.get("name"))

    # Persist milestones to ai_outputs
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "milestones",
            "content": milestones,
            "created_at": today,
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert milestones ai_output: %s", exc)

    return milestones


# ── 2. DAILY PROGRESS CHECK ───────────────────────────────────────────────────
async def check_daily_progress(project_id: str, milestones: list[dict]) -> dict:
    """
    Compares actual vs expected progress, flags upcoming milestones,
    and asks Gemini to write a warning message if the team is behind.

    In production: send warning via Gmail API and save to ai_outputs.
    """
    logger.info("DEADLINE AGENT — Daily Progress Check for project %s", project_id)

    today = date.today().isoformat()
    # Fetch project stats
    project_res = db.table("projects").select("id, name, deadline, created_at").eq("id", project_id).maybe_single().execute()
    project_row = project_res.data or {}

    tasks_res = db.table("tasks").select("id, status").eq("project_id", project_id).execute()
    tasks_data = tasks_res.data or []

    project_stats = {
        "id": project_row.get("id", project_id),
        "name": project_row.get("name", "Unknown"),
        "deadline": project_row.get("deadline"),
        "total_tasks": len(tasks_data),
        "done_tasks": sum(1 for t in tasks_data if t.get("status") in ("done", "completed")),
        "created_at": project_row.get("created_at"),
    }

    actual_pct = get_progress_pct(project_stats)
    expected_pct = expected_progress_pct(project_stats)
    days_left = days_until_deadline(project_stats.get("deadline") or "")
    is_behind = actual_pct < expected_pct

    logger.info("Today=%s actual=%d expected=%d status=%s days_left=%d", today, actual_pct, expected_pct, ('BEHIND' if is_behind else 'ON_TRACK'), days_left)

    # Check milestones due within 24 hours
    upcoming = [m for m in milestones if 0 <= (date.fromisoformat(m.get("target_date")) - date.today()).days <= 1]

    if upcoming:
        logger.warning("%d milestone(s) due within 24 hours for project %s", len(upcoming), project_id)

    warning = None
    if is_behind:
        warn_prompt = f"""
The student project team is behind schedule.

PROJECT: {project_stats.get('name')}
Deadline: {project_stats.get('deadline')} ({days_left} days left)
Actual Progress: {actual_pct}%
Expected Progress by today: {expected_pct}%
Gap: {expected_pct - actual_pct}% behind

Write a short warning message (3-4 sentences) for the project leader. Return plain text only.
"""
        try:
            warn_raw = await _ask(warn_prompt)
            warning = warn_raw.strip()
        except Exception as exc:
            logger.warning("Gemini warning generation failed, using fallback warning: %s", exc)
            warning = f"Alert: The project team '{project_stats.get('name')}' is currently behind the expected milestone trajectory by {expected_pct - actual_pct}%. We recommend scheduling a brief alignment meeting today to adjust task distributions and clear active blockers."
        logger.info("Generated warning message (len=%d)", len(warning))
    else:
        logger.info("Team is on track — no warning needed today for project %s", project_id)

    result = {
        "project_id": project_id,
        "type": "deadline_check",
        "date": today,
        "actual_pct": actual_pct,
        "expected_pct": expected_pct,
        "is_behind": is_behind,
        "days_left": days_left,
        "upcoming_milestones": upcoming,
        "warning": warning,
    }

    # Persist daily check
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "deadline_check",
            "content": result,
            "created_at": today,
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert deadline_check ai_output: %s", exc)

    logger.info("Saved daily deadline check for project %s", project_id)


# ── ENTRY POINT ───────────────────────────────────────────────────────────────
async def run_deadline_agent(project_id: str) -> dict:
    milestones = await generate_milestones(project_id)
    check = await check_daily_progress(project_id, milestones)
    return {"milestones": milestones, "check": check}


if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.deadline <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_deadline_agent(pid))