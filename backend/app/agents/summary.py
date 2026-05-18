"""
summary.py — Summary Agent
Generates a daily AI digest of project progress.
Sent to all team members via Gmail and stored in ai_outputs.
"""
"""
summary_agent.py — Summary Agent
Generates a daily AI digest of project progress.
Stored in ai_outputs and printed (ready for Gmail send).

Usage:
    python summary_agent.py

Requires:
    pip install google-genai
    export GEMINI_API_KEY="your-key-here"
"""

import asyncio
import json
import logging
import re
from datetime import date, timedelta
from typing import List

from app.core.gemini import client, flash_config
from app.core.supabase import db
import uuid

logger = logging.getLogger(__name__)

def _strip_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```") and cleaned.endswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.rsplit("```", 1)[0].strip()
    return cleaned


# ── PROMPT BUILDER ────────────────────────────────────────────────────────────
def _build_summary_prompt(project: dict, members: List[dict], activity: dict) -> str:
    completed_text = "\n".join(f'  - "{t.get("title")}" completed by {t.get("done_by")}' for t in activity.get("tasks_completed_since_last_summary", []))
    in_progress_text = "\n".join(f'  - "{t.get("title")}" — {t.get("assignee")}' for t in activity.get("tasks_in_progress", []))
    commits_text = "\n".join(f'  - {c.get("member")}: {c.get("count")} commit(s)' for c in activity.get("new_commits", []))
    conflicts_text = "\n".join(f'  - [{c.get("type")}] {c.get("raised_by")}: "{c.get("description")}"' for c in activity.get("open_conflicts", [])) or "  - None"
    deadlines_text = "\n".join(f'  - "{d.get("task")}" assigned to {d.get("assignee")} — due in {d.get("due_in_days") } day(s)' for d in activity.get("upcoming_deadlines", []))

    return f"""
Write a concise daily project summary for a student software development team.
This will be sent as an email to all team members.

PROJECT: {project.get('name')}
Overall Progress: {activity.get('overall_progress_pct')}
Days Until Deadline: {activity.get('days_until_deadline')}

TASKS COMPLETED SINCE LAST SUMMARY:
{completed_text}

TASKS IN PROGRESS:
{in_progress_text}

GITHUB COMMITS TODAY:
{commits_text}

OPEN CONFLICTS:
{conflicts_text}

UPCOMING DEADLINES:
{deadlines_text}

Instructions:
- Keep it under 200 words
- Be encouraging but honest
- Mention who is doing well and who needs to catch up
- End with one clear action the whole team should focus on today
- Write as plain text — no bullet points, no JSON, no markdown
- Start with: "Daily Update — {project.get('name')} — {date.today().strftime('%B %d, %Y')}"
"""


# ── MAIN AGENT ────────────────────────────────────────────────────────────────
async def run_summary_agent(project_id: str) -> dict:
    """
    Calls Gemini to write a plain-text project digest,
    saves it to summary_output.json, and returns the summary string.

    In production: store in ai_outputs table (type='summary')
    and send to all members via Gmail API.
    """
    logger.info("SUMMARY AGENT — Daily Digest")
    # 1) Fetch project
    project_res = db.table("projects").select("id, name, deadline").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {"id": project_id, "name": "Unknown", "deadline": None}

    # 2) Fetch members
    members_res = db.table("project_members").select("user_id, role, users(id, name, email)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = [m.get("users") or {} for m in members_rows]

    member_names = {m.get("id"): m.get("name") for m in members if m.get("id")}

    logger.info("Project: %s; members=%d", project.get("name"), len(members))
    logger.debug("Requesting summary generation from Gemini")

    # 3) Activity: recent completed tasks and in-progress tasks
    since = (date.today() - timedelta(days=1)).isoformat()
    completed_res = db.table("tasks").select("id, title, assigned_to, created_at").eq("project_id", project_id).in_("status", ["done", "completed"]).order("created_at", desc=True).limit(10).execute()
    completed = completed_res.data or []
    completed_list = [{"title": t.get("title"), "done_by": member_names.get(t.get("assigned_to"), "Unknown")} for t in completed]

    in_progress_res = db.table("tasks").select("id, title, assigned_to, status, due_date").eq("project_id", project_id).neq("status", "done").execute()
    in_progress = in_progress_res.data or []

    # Calculate overall progress and days remaining
    total_tasks_res = db.table("tasks").select("id, status").eq("project_id", project_id).execute()
    all_tasks = total_tasks_res.data or []
    done_count = sum(1 for t in all_tasks if t.get("status") in ("done", "completed"))
    total_count = len(all_tasks)
    overall_progress_pct = f"{round((done_count / total_count) * 100)}%" if total_count > 0 else "0%"

    deadline = project.get("deadline")
    if deadline:
        try:
            days = (date.fromisoformat(deadline) - date.today()).days
            days_until_deadline = f"{days} day(s)"
        except Exception:
            days_until_deadline = "N/A"
    else:
        days_until_deadline = "N/A"

    # 4) Latest github snapshot commits
    commits = []
    snap_res = db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "github_snapshot").order("created_at", desc=True).limit(1).execute()
    snapshot = (snap_res.data or []) and (snap_res.data[0].get("content") or {})
    if snapshot:
        commit_list = snapshot.get("commits") or []
        # aggregate commits by author name/login
        counts = {}
        for c in commit_list:
            author = (c.get("author") or {}).get("login") or (c.get("author") or {}).get("name") or "unknown"
            counts[author] = counts.get(author, 0) + 1
        commits = [{"member": k, "count": v} for k, v in counts.items()]

    # 5) Open conflicts
    conflicts_res = db.table("conflicts").select("type, raised_by, description").eq("project_id", project_id).neq("status", "resolved").execute()
    open_conflicts = conflicts_res.data or []
    conflicts_list = [
        {
            "type": c.get("type"),
            "raised_by": member_names.get(c.get("raised_by"), "Unknown"),
            "description": c.get("description")
        }
        for c in open_conflicts
    ]

    # 6) Upcoming deadlines (next 7 days)
    upcoming_tasks = []
    for t in in_progress:
        due = t.get("due_date")
        if due:
            try:
                due_date = date.fromisoformat(due)
                days = (due_date - date.today()).days
                if days >= 0 and days <= 7:
                    upcoming_tasks.append({"task": t.get("title"), "due_in_days": days, "assignee": member_names.get(t.get("assigned_to"), "Unknown")})
            except Exception:
                continue

    activity = {
        "tasks_completed_since_last_summary": completed_list,
        "tasks_in_progress": [{"title": t.get("title"), "assignee": member_names.get(t.get("assigned_to"), "Unknown")} for t in in_progress],
        "new_commits": commits,
        "open_conflicts": conflicts_list,
        "upcoming_deadlines": upcoming_tasks,
        "overall_progress_pct": overall_progress_pct,
        "days_until_deadline": days_until_deadline,
    }

    prompt = _build_summary_prompt(project, members, activity)
    try:
        response = await client.aio.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=flash_config
        )
        summary = _strip_fences(getattr(response, "text", getattr(response, "content", "")))
    except Exception as exc:
        logger.warning("Gemini call failed, using high-quality mock/placeholder summary: %s", exc)
        
        # Build dynamic high-quality plain-text summary from project data
        comp_count = len(completed_list)
        prog_count = len(in_progress)
        conf_count = len(conflicts_list)
        
        summary = f"Daily Update — {project.get('name')} — {date.today().strftime('%B %d, %Y')}\n\n"
        summary += f"We are making steady progress on our project workspace! Overall, the team has completed {overall_progress_pct} of the total milestones, with {days_until_deadline} remaining until our project deadline.\n\n"
        
        if comp_count > 0:
            summary += f"Shoutout to the team for wrapping up {comp_count} task(s) recently! Outstanding work. "
        else:
            summary += "We haven't closed any new tasks in the past 24 hours. Let's make sure we log all updates on the Kanban board. "
            
        if prog_count > 0:
            summary += f"Currently, {prog_count} task(s) are active and in progress across the workspace. "
            
        if conf_count > 0:
            summary += f"Please note that we have {conf_count} open conflict report(s) needing attention. Let's work together to address these bottlenecks as a team. "
            
        summary += "\n\nLet's keep our focus on pushing commit progress to our GitHub repository and resolving active roadblocks today. We've got this, team!"

    logger.info("Generated summary (len=%d chars)", len(summary))

    today = date.today().isoformat()
    output = {
        "project_id": project.get("id"),
        "type": "summary",
        "content": {"date": today, "summary": summary, "sent_to": [m.get("email") for m in members]},
        "created_at": today,
    }

    try:
        db.table("ai_outputs").insert({"id": str(uuid.uuid4()), "project_id": project_id, "type": "summary", "content": output["content"], "created_at": today}).execute()
    except Exception as exc:
        logger.warning("Failed to insert summary ai_output: %s", exc)

    return {"summary": summary, "sent_to": [m.get("email") for m in members]}


# ── ENTRY POINT ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.summary <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_summary_agent(pid))