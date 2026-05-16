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
import re
from datetime import date, datetime
from typing import List

from app.core.gemini import flash
from app.core.supabase import db
import uuid

# ── MOCK PROJECT DATA ─────────────────────────────────────────────────────────
# TODO: replace with Supabase query on projects table

project = {
    "id":           "proj_001",
    "name":         "ProjectSync",
    "deadline":     "2025-06-10",
    "total_tasks":  20,
    "done_tasks":   8,
    "member_count": 4,
    "created_at":   "2025-06-01",
}

# TODO: query project_members joined with tasks table
members = [
    {"name": "Aryan", "done": 1, "total": 6},
    {"name": "Sneha", "done": 4, "total": 5},
    {"name": "Rohan", "done": 0, "total": 4},
    {"name": "Priya", "done": 3, "total": 5},
]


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
        start = date.fromisoformat(project_stats.get("created_at"))
        deadline = date.fromisoformat(project_stats.get("deadline"))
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
    response = await flash.generate_content_async(prompt)
    return _strip_fences(getattr(response, "text", getattr(response, "content", "")))


# ── 1. GENERATE MILESTONES ────────────────────────────────────────────────────
async def generate_milestones(project_id: str) -> list[dict]:
    """
    Asks Gemini to produce a milestone breakdown from today to the deadline.
    Saves result to milestones_output.json.

    In production: store in ai_outputs table (type='milestones').
    """
    print("=" * 50)
    print("  DEADLINE AGENT — Generating Milestones")
    print("=" * 50)

    # 1) Fetch project
    project_res = db.table("projects").select("id, name, deadline, total_tasks, done_tasks, member_count, created_at").eq("id", project_id).maybe_single().execute()
    project_row = project_res.data or {}

    project_stats = {
        "id": project_row.get("id", project_id),
        "name": project_row.get("name", "Unknown"),
        "deadline": project_row.get("deadline"),
        "total_tasks": project_row.get("total_tasks") or 0,
        "done_tasks": project_row.get("done_tasks") or 0,
        "member_count": project_row.get("member_count") or 0,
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

PROJECT: {project["name"]}
Start Date: {today}
Deadline: {project["deadline"]} ({days_left} days away)
Total Tasks: {project["total_tasks"]}
Current Progress: {project["done_tasks"]} done ({progress_pct}%)
Team Size: {project["member_count"]} members

TEAM PROGRESS:
{members_text}

Generate a milestone breakdown from today to the deadline.
Create 4 to 5 milestones spaced evenly between today and the deadline.

Each milestone must have:
- id                  : "m1", "m2", etc.
- title               : short milestone name (e.g. "Backend Auth Done")
- target_date         : ISO date string between today and deadline
- description         : what should be completed by this date
- tasks_expected_done : how many of the {project["total_tasks"]} total tasks should be done by this date
- completion_criteria : one sentence on how to know this milestone is achieved

Return a JSON array ordered by target_date.
"""

    print(f"\nProject  : {project['name']}")
    print(f"Deadline : {project['deadline']} ({days_left} days away)")
    print(f"Progress : {progress_pct}%")
    print("\nAsking Gemini to generate milestones...\n")

    raw = await _ask(prompt)

    cleaned = _strip_fences(raw)
    try:
        milestones: list[dict] = json.loads(cleaned)
    except json.JSONDecodeError:
        m = re.search(r"\[.*\]", cleaned, re.DOTALL)
        if m:
            try:
                milestones = json.loads(m.group(0))
            except Exception:
                print("[ERROR] Could not parse milestones JSON from model response")
                print(cleaned)
                milestones = []
        else:
            print("[ERROR] No JSON array found in model response")
            print(cleaned)
            milestones = []

    print(f"Generated {len(milestones)} milestones:\n")
    print("-" * 50)

    for m in milestones:
        print(f"[{m.get('id', '?').upper()}]  {m.get('title', '')}")
        print(f"Date     : {m.get('target_date', '')}")
        print(f"Goal     : {m.get('description', '')}")
        print(f"Tasks    : {m.get('tasks_expected_done', '?')}/{project['total_tasks']} should be done")
        print(f"Done when: {m.get('completion_criteria', '')}")
        print("-" * 50)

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
        print(f"[WARN] Failed to insert milestones ai_output: {exc}")

    return milestones


# ── 2. DAILY PROGRESS CHECK ───────────────────────────────────────────────────
async def check_daily_progress(project_id: str, milestones: list[dict]) -> dict:
    """
    Compares actual vs expected progress, flags upcoming milestones,
    and asks Gemini to write a warning message if the team is behind.

    In production: send warning via Gmail API and save to ai_outputs.
    """
    print("\n" + "=" * 50)
    print("  DEADLINE AGENT — Daily Progress Check")
    print("=" * 50)

    today = date.today().isoformat()
    # Fetch project stats
    project_res = db.table("projects").select("id, name, deadline, total_tasks, done_tasks, created_at").eq("id", project_id).maybe_single().execute()
    project_row = project_res.data or {}
    project_stats = {
        "id": project_row.get("id", project_id),
        "name": project_row.get("name", "Unknown"),
        "deadline": project_row.get("deadline"),
        "total_tasks": project_row.get("total_tasks") or 0,
        "done_tasks": project_row.get("done_tasks") or 0,
        "created_at": project_row.get("created_at"),
    }

    actual_pct = get_progress_pct(project_stats)
    expected_pct = expected_progress_pct(project_stats)
    days_left = days_until_deadline(project_stats.get("deadline") or "")
    is_behind = actual_pct < expected_pct

    print(f"\nToday          : {today}")
    print(f"Actual Progress: {actual_pct}%")
    print(f"Expected by now: {expected_pct}%")
    print(f"Status         : {'⚠️  BEHIND SCHEDULE' if is_behind else '✓ On Track'}")
    print(f"Days Left      : {days_left}")

    # Check milestones due within 24 hours
    upcoming = [m for m in milestones if 0 <= (date.fromisoformat(m.get("target_date")) - date.today()).days <= 1]

    if upcoming:
        print(f"\n⚠️  {len(upcoming)} milestone(s) due within 24 hours!")
        for m in upcoming:
            print(f"  → {m.get('title')} due {m.get('target_date')}")
        print("  (In production: send Gmail alert to all members)")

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
        warn_raw = await _ask(warn_prompt)
        warning = warn_raw.strip()
        print("\n── Gemini Warning Message ──")
        print(warning)
        print("─" * 50)
        print("(In production: send via Gmail API to project leader)")
    else:
        print("\n✓ Team is on track — no warning needed today.")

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
        print(f"[WARN] Failed to insert deadline_check ai_output: {exc}")

    print("\nSaved daily deadline check to ai_outputs")


# ── ENTRY POINT ───────────────────────────────────────────────────────────────
async def run_deadline_agent(project_id: str) -> dict:
    milestones = await generate_milestones(project_id)
    check = await check_daily_progress(project_id, milestones)
    return {"milestones": milestones, "check": check}


if __name__ == "__main__":
    import sys

    pid = sys.argv[1] if len(sys.argv) > 1 else "proj_001"
    asyncio.run(run_deadline_agent(pid))