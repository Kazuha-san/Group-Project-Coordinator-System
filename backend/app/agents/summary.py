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
from datetime import date, datetime, timedelta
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
    todo_text = "\n".join(f'  - "{t.get("title")}" - {t.get("assignee")}' for t in activity.get("tasks_todo", []))
    commits_text = "\n".join(f'  - {c.get("member")}: {c.get("count")} commit(s)' for c in activity.get("new_commits", []))
    conflicts_text = "\n".join(f'  - [{c.get("type")}] {c.get("raised_by")}: "{c.get("description")}"' for c in activity.get("open_conflicts", [])) or "  - None"
    deadlines_text = "\n".join(f'  - "{d.get("task")}" assigned to {d.get("assignee")} — due in {d.get("due_in_days") } day(s)' for d in activity.get("upcoming_deadlines", []))

    return f"""
Write a detailed overall project report for a student software development team leader.
This report is shown on the leader's progress dashboard.

PROJECT: {project.get('name')}
Overall Progress: {activity.get('overall_progress_pct')}
Task Totals: {activity.get('done_count')} done / {activity.get('total_count')} total
Days Until Deadline: {activity.get('days_until_deadline')}

COMPLETED TASKS:
{completed_text}

TASKS IN PROGRESS:
{in_progress_text}

TODO TASKS:
{todo_text}

GITHUB COMMITS:
{commits_text}

OPEN CONFLICTS:
{conflicts_text}

UPCOMING DEADLINES:
{deadlines_text}

Instructions:
- Write 4 short sections with labels: Overall status, Work completed, Risks and follow-up, Leader next step
- Be specific about completed work, remaining work, blockers, GitHub activity, and deadline health
- Keep it between 250 and 450 words
- Be encouraging but honest
- If Overall Progress is 100%, clearly say the project work is complete, congratulate the whole team, mention that all tracked tasks are done, and make the next step about final review/submission/archiving instead of catching up
- If Overall Progress is less than 100%, mention who is doing well and what still needs attention
- Prefer this opening line exactly: "Overall Report - {project.get('name')} - {date.today().strftime('%B %d, %Y')}"
- Plain text section labels are allowed; do not return JSON
- Write as plain text only, no JSON and no markdown syntax
- Start with: "Overall Report - {project.get('name')} - {date.today().strftime('%B %d, %Y')}"
"""


# ── MAIN AGENT ────────────────────────────────────────────────────────────────
def _parse_datetime(value: str | None):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        try:
            return datetime.strptime(str(value), "%Y-%m-%d")
        except ValueError:
            return None


def _format_timeline_date(value: str | None) -> str:
    parsed = _parse_datetime(value)
    if not parsed:
        return "Date unknown"
    return parsed.strftime("%b %d, %Y")


def _build_timeline_events(
    project: dict,
    deadline_outputs: List[dict],
    commits: List[dict],
) -> List[dict]:
    events = []

    if project.get("deadline"):
        events.append({
            "date": project.get("deadline"),
            "type": "Project deadline",
            "actor": "Project timeline",
            "description": f"{project.get('name') or 'Project'} final deadline.",
        })

    for output in deadline_outputs:
        content = output.get("content") or {}
        created_at = output.get("created_at")

        if isinstance(content, list):
            milestones = content
        elif isinstance(content, dict):
            milestones = content.get("milestones") or content.get("upcoming_milestones") or []
            if content.get("date"):
                events.append({
                    "date": content.get("date") or created_at,
                    "type": "Deadline check",
                    "actor": "Deadline agent",
                    "description": f"Progress was {content.get('actual_pct', 'unknown')}% against an expected {content.get('expected_pct', 'unknown')}%.",
                })
        else:
            milestones = []

        for milestone in milestones:
            target_date = milestone.get("target_date") or milestone.get("date")
            if not target_date:
                continue
            events.append({
                "date": target_date,
                "type": "Timeline milestone",
                "actor": "Deadline agent",
                "description": milestone.get("title") or milestone.get("description") or "Milestone scheduled.",
            })

    for commit in commits:
        author = (commit.get("author") or {}).get("login") or (commit.get("author") or {}).get("name") or "Unknown"
        message = commit.get("message") or commit.get("title") or "Repository commit"
        events.append({
            "date": commit.get("committed_at") or commit.get("created_at"),
            "type": "GitHub commit",
            "actor": author,
            "description": message,
        })

    def sort_key(event):
        return _parse_datetime(event.get("date")) or datetime.min

    return sorted(events, key=sort_key)[-20:]


def _fallback_timeline_report(project: dict, events: List[dict]) -> str:
    if not events:
        return f"Timeline Report - {project.get('name')}\n\nNo deadline milestones or GitHub commits were found yet."

    lines = [f"Timeline Report - {project.get('name')}"]
    for event in events:
        actor = event.get("actor") or "Unknown"
        lines.append(f"{_format_timeline_date(event.get('date'))} - {event.get('type')} - {actor}: {event.get('description')}")
    return "\n".join(lines)


def _build_timeline_prompt(project: dict, events: List[dict]) -> str:
    timeline_text = "\n".join(
        f"- {_format_timeline_date(event.get('date'))}: {event.get('type')} - {event.get('actor') or 'Unknown'} - {event.get('description')}"
        for event in events
    ) or "- No deadline milestones or GitHub commits found."

    return f"""
Write a simple timeline report for the project "{project.get('name')}".

Timeline data:
{timeline_text}

Instructions:
- Only use the timeline data above
- Focus on what happened, when it happened, and who did it
- Use simple chronological lines
- Keep it under 180 words
- Do not add task/conflict analysis or recommendations
- Return plain text only, no markdown headings and no JSON
"""


def _name_list(items: List[dict], empty_text: str) -> str:
    names = [item.get("title") or item.get("task") for item in items if item.get("title") or item.get("task")]
    if not names:
        return empty_text
    if len(names) <= 4:
        return ", ".join(names)
    return f"{', '.join(names[:4])}, and {len(names) - 4} more"


def _build_fallback_overall_report(project: dict, activity: dict) -> str:
    done_count = activity.get("done_count") or 0
    total_count = activity.get("total_count") or 0
    progress = activity.get("overall_progress_pct") or "0%"
    completed = activity.get("tasks_completed_since_last_summary", [])
    in_progress = activity.get("tasks_in_progress", [])
    todo = activity.get("tasks_todo", [])
    conflicts = activity.get("open_conflicts", [])
    commits = activity.get("new_commits", [])
    deadlines = activity.get("upcoming_deadlines", [])
    is_complete = total_count > 0 and done_count == total_count

    title = f"Overall Report - {project.get('name')} - {date.today().strftime('%B %d, %Y')}"
    if is_complete:
        return (
            f"{title}\n\n"
            "Overall status\n"
            f"The project is 100% complete. Congratulations to the whole team: every tracked task is done, and there is no remaining todo or in-progress work on the dashboard. This is the point where the team can shift from delivery mode into final review, polish, submission, and archiving.\n\n"
            "Work completed\n"
            f"The team completed {done_count} out of {total_count} tracked task(s). Completed work includes {_name_list(completed, 'all tracked project tasks')}. "
            f"Repository activity shows {sum(c.get('count', 0) for c in commits)} recent commit(s), which should now be checked against the final deliverables and documentation.\n\n"
            "Risks and follow-up\n"
            f"There are {len(conflicts)} open conflict report(s). Even with delivery complete, the leader should quickly confirm that no unresolved issue affects grading, handoff, or final submission quality. "
            "If the deadline is still ahead, use the remaining time for testing, cleanup, and presentation readiness.\n\n"
            "Leader next step\n"
            "Run a final acceptance review, confirm the repository and project files are ready to submit, thank the team for finishing the work, and archive the project once submission is complete."
        )

    return (
        f"{title}\n\n"
        "Overall status\n"
        f"The project is {progress} complete, with {done_count} of {total_count} tracked task(s) marked done and {activity.get('days_until_deadline')} remaining until the project deadline. "
        f"There are {len(in_progress)} task(s) in progress and {len(todo)} task(s) still waiting to start, so the project still needs active coordination from the leader.\n\n"
        "Work completed\n"
        f"Recently completed work includes {_name_list(completed, 'no newly completed tasks in the latest summary window')}. "
        f"Current active work includes {_name_list(in_progress, 'no active in-progress tasks')}. "
        f"GitHub activity shows {sum(c.get('count', 0) for c in commits)} recent commit(s), which gives the leader a useful signal for whether code progress matches task updates.\n\n"
        "Risks and follow-up\n"
        f"There are {len(conflicts)} open conflict report(s). Upcoming deadline pressure includes {_name_list(deadlines, 'no tasks due in the next 7 days')}. "
        "The leader should compare the Kanban status with actual repository progress and ask members to update stale tasks before the next check-in.\n\n"
        "Leader next step\n"
        "Prioritize the oldest in-progress task, unblock any conflict reports, and ask each member to post one concrete next action before the next work session."
    )


async def run_summary_agent(project_id: str, include_timeline: bool = False) -> dict:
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
    total_tasks_res = db.table("tasks").select("id, title, assigned_to, status, due_date, created_at").eq("project_id", project_id).execute()
    all_tasks = total_tasks_res.data or []
    done_count = sum(1 for t in all_tasks if t.get("status") in ("done", "completed"))
    total_count = len(all_tasks)
    overall_progress_pct = f"{round((done_count / total_count) * 100)}%" if total_count > 0 else "0%"
    completed = [t for t in all_tasks if t.get("status") in ("done", "completed")]
    in_progress = [t for t in all_tasks if t.get("status") == "in_progress"]
    todo_tasks = [t for t in all_tasks if t.get("status") not in ("done", "completed", "in_progress")]
    completed_list = [{"title": t.get("title"), "done_by": member_names.get(t.get("assigned_to"), "Unknown")} for t in completed]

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
    conflicts_res = db.table("conflicts").select("type, raised_by, description, created_at").eq("project_id", project_id).neq("status", "resolved").execute()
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
        "tasks_todo": [{"title": t.get("title"), "assignee": member_names.get(t.get("assigned_to"), "Unknown")} for t in todo_tasks],
        "new_commits": commits,
        "open_conflicts": conflicts_list,
        "upcoming_deadlines": upcoming_tasks,
        "overall_progress_pct": overall_progress_pct,
        "days_until_deadline": days_until_deadline,
        "done_count": done_count,
        "total_count": total_count,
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

    if (total_count > 0 and done_count == total_count) or len(summary.split()) < 120:
        summary = _build_fallback_overall_report(project, activity)

    timeline_report = None
    timeline_events = []
    if include_timeline:
        commit_events = (snapshot.get("commits") or [])[:20] if snapshot else []
        timeline_events = _build_timeline_events(completed, in_progress, open_conflicts, commit_events, member_names)
        try:
            response = await client.aio.models.generate_content(
                model='gemini-2.5-flash',
                contents=_build_timeline_prompt(project, timeline_events),
                config=flash_config
            )
            timeline_report = _strip_fences(getattr(response, "text", getattr(response, "content", "")))
        except Exception as exc:
            logger.warning("Gemini timeline call failed, using deterministic timeline report: %s", exc)
            timeline_report = _fallback_timeline_report(project, timeline_events)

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

    result = {"summary": summary, "sent_to": [m.get("email") for m in members]}
    if include_timeline:
        result["timeline_report"] = timeline_report
        result["timeline_events"] = timeline_events
    return result


# ── ENTRY POINT ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.summary <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_summary_agent(pid))
