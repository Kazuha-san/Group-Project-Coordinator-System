"""
Summary Agent.

Generates two kinds of project summaries:
- Leader overall progress dashboard summary.
- Team member personal task summaries.
- Leader task-by-task summaries.
"""

import asyncio
import json
import logging
import re
import uuid
from datetime import date, datetime
from typing import List

from app.core.ai_utils import safe_generate_json, safe_generate_text
from app.core.gemini import flash_config, plain_text_config, FLASH_MODEL
from app.core.groq_client import groq_generate_json_with_backup, GROQ_STRONG_MODEL
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import db
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.notifications import send_notification_to_team, send_notification

logger = logging.getLogger(__name__)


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


def _name_list(items: List[dict], empty_text: str) -> str:
    names = [item.get("title") or item.get("task") for item in items if item.get("title") or item.get("task")]
    if not names:
        return empty_text
    if len(names) <= 4:
        return ", ".join(names)
    return f"{', '.join(names[:4])}, and {len(names) - 4} more"


def _is_placeholder_task_text(value: str | None) -> bool:
    text = re.sub(r"\s+", " ", (value or "").strip().lower())
    if not text:
        return True
    placeholder_phrases = {
        "no description",
        "none",
        "n/a",
        "na",
        "write some stuff",
        "some stuff",
        "do stuff",
        "test",
        "todo",
        "task",
    }
    return text in placeholder_phrases or len(text) < 12


def _task_detail(task: dict) -> str:
    description = (task.get("description") or "").strip()
    return "" if _is_placeholder_task_text(description) else description


def _leader_task_summary_for_task(task: dict, member_names: dict) -> dict:
    status = task.get("status") or "todo"
    due_date = task.get("due_date")
    title = task.get("title") or "Untitled task"
    assignee = member_names.get(task.get("assigned_to"), "Unassigned")
    detail = _task_detail(task)

    if status in ("done", "completed"):
        summary = f'{assignee} completed "{title}" according to the Kanban status.'
        if detail:
            summary += f" Logged work: {detail}."
        else:
            summary += " No detailed completion note is attached, so the leader should verify the final deliverable or commit evidence."
        status_text = f'"{title}" is complete on the board and ready for leader review.'
    elif status == "in_progress":
        summary = f'{assignee} is working on "{title}".'
        if detail:
            summary += f" Logged work focus: {detail}."
        else:
            summary += " No detailed progress note is attached yet."
        status_text = f'"{title}" is in progress; ask for the next concrete update if progress is unclear.'
    else:
        summary = f'{assignee} is assigned to "{title}", but the task is still waiting to start.'
        if detail:
            summary += f" Expected work: {detail}."
        status_text = f'"{title}" is not started on the board.'

    if due_date:
        parsed_due = _parse_datetime(due_date)
        if parsed_due and parsed_due.date() < date.today() and status not in ("done", "completed"):
            status_text = f'"{title}" is overdue and needs leader follow-up with {assignee}.'

    return {
        "task_id": task.get("id"),
        "title": title,
        "assignee": assignee,
        "summary": summary,
        "status": status_text,
    }


def _build_status_sections(activity: dict) -> str:
    commits = activity.get("new_commits", [])
    conflicts = activity.get("open_conflicts", [])
    deadlines = activity.get("upcoming_deadlines", [])
    total_commits = sum(c.get("count", 0) for c in commits)

    github_status = (
        "GitHub status\n"
        f"{total_commits} recent commit(s) are visible in the latest GitHub snapshot.\n"
        "Compare repository activity with Kanban progress so silent work or stale tasks do not hide."
    )
    conflict_status = (
        "Conflict status\n"
        f"{len(conflicts)} open conflict report(s) need leader attention.\n"
        "Resolve blockers early so task progress can continue without confusion."
    )
    deadline_status = (
        "Deadline status\n"
        f"{len(deadlines)} active task(s) are due in the next 7 days.\n"
        f"The project deadline is in {activity.get('days_until_deadline', 'N/A')}."
    )
    return "\n\n".join([github_status, conflict_status, deadline_status])


def _build_summary_prompt(project: dict, members: List[dict], activity: dict, reports_map: dict | None = None) -> str:
    # Memory context cleanup - only include if there's real content
    memory_text = project.get('memory_context', '').strip()
    memory_section = f"PROJECT HISTORY (for context only):\n{memory_text}\n\n" if memory_text and memory_text != 'No history yet.' else ""
    
    def _format_completed_with_reports(tasks: List[dict]) -> str:
        lines = []
        for t in tasks:
            line = f'  - "{t.get("title")}" completed by {t.get("done_by")}'
            # Add report context if available
            if reports_map:
                task_reports = reports_map.get(t.get("id"), [])
                if task_reports:
                    report = task_reports[0]
                    files = report.get("files", [])
                    if files:
                        file_paths = []
                        for f in files:
                            if isinstance(f, dict) and f.get("name"):
                                file_paths.append(f.get("name"))
                            elif isinstance(f, str):
                                file_paths.append(f)
                        if file_paths:
                            line += f" (files: {', '.join(file_paths[:2])})"
            lines.append(line)
        return "\n".join(lines) if lines else ""
    
    completed_text = _format_completed_with_reports(activity.get("tasks_completed_since_last_summary", [])) or "  - No newly completed tasks"
    in_progress_text = "\n".join(
        f'  - "{t.get("title")}" - {t.get("assignee")}'
        for t in activity.get("tasks_in_progress", [])
    )
    todo_text = "\n".join(
        f'  - "{t.get("title")}" - {t.get("assignee")}'
        for t in activity.get("tasks_todo", [])
    )
    commits_text = "\n".join(
        f'  - {c.get("member")}: {c.get("count")} commit(s)'
        for c in activity.get("new_commits", [])
    )
    conflicts_text = "\n".join(
        f'  - [{c.get("type")}] {c.get("raised_by")}: "{c.get("description")}"'
        for c in activity.get("open_conflicts", [])
    ) or "  - None"
    deadlines_text = "\n".join(
        f'  - "{d.get("task")}" assigned to {d.get("assignee")} - due in {d.get("due_in_days")} day(s)'
        for d in activity.get("upcoming_deadlines", [])
    )

    return f"""
{memory_section}Write a detailed overall project report for a student software development team leader.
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
- When available, include file paths and project data locations from submitted task completion reports in your analysis
- After the report, add three short status sections with labels: GitHub status, Conflict status, Deadline status
- Each status section must be only 2-3 short lines with simple explanations
- Keep it between 250 and 450 words
- Be encouraging but honest
- If Overall Progress is 100%, clearly say the project work is complete, congratulate the whole team, mention that all tracked tasks are done, and make the next step about final review/submission/archiving instead of catching up
- If Overall Progress is less than 100%, mention who is doing well and what still needs attention
- Prefer this opening line exactly: "Overall Report - {project.get('name')} - {date.today().strftime('%B %d, %Y')}"
- Plain text section labels are allowed; do not return JSON
- Write as plain text only, no JSON and no markdown syntax
- Start with: "Overall Report - {project.get('name')} - {date.today().strftime('%B %d, %Y')}"
"""


def _build_member_summary_prompt(project: dict, member: dict, tasks: List[dict]) -> str:
    # Memory context cleanup - only include if there's real content
    memory_text = project.get('memory_context', '').strip()
    memory_section = f"PROJECT HISTORY (for context only):\n{memory_text}\n\n" if memory_text and memory_text != 'No history yet.' else ""
    
    tasks_text = "\n".join(
        f'- "{t.get("title")}" | id: {t.get("id")} | status: {t.get("status")} | due: {t.get("due_date") or "no due date"} | description: {t.get("description") or "no description"}'
        for t in tasks
    ) or "- No assigned tasks."

    return f"""
{memory_section}Write personal task summaries for {member.get('name') or member.get('email') or 'this team member'} in the project "{project.get('name')}".

Assigned tasks:
{tasks_text}

Instructions:
- Return JSON only with this shape: {{"tasks":[{{"task_id":"", "title":"", "summary":"", "status":""}}]}}
- Include one item for every assigned task
- The summary must be one short sentence
- The status must be 2 short simple sentences about the current task state and what the member should focus on next
- Do not invent tasks or deadlines
"""


def _build_leader_task_summary_prompt(project: dict, tasks: List[dict], member_names: dict, reports_map: dict | None = None) -> str:
    # Memory context cleanup - only include if there's real content
    memory_text = project.get('memory_context', '').strip()
    memory_section = f"PROJECT HISTORY (for context only):\n{memory_text}\n\n" if memory_text and memory_text != 'No history yet.' else ""
    
    def _format_report_info(reports: List[dict]) -> str:
        if not reports:
            return ""
        latest_report = reports[0]
        info_parts = [f"reports: {len(reports)}"]
        
        # Add description snippet
        desc = latest_report.get("description", "")
        if desc:
            info_parts.append(f"latest: {desc[:120].replace(chr(10), ' ')}")
        
        # Add file paths from reports
        files = latest_report.get("files", [])
        if files:
            file_paths = []
            for f in files:
                if isinstance(f, dict):
                    # Handle file objects with name/url properties
                    if f.get("name"):
                        file_paths.append(f.get("name"))
                    elif f.get("url"):
                        file_paths.append(f.get("url"))
                elif isinstance(f, str):
                    # Handle simple string paths
                    file_paths.append(f)
            if file_paths:
                info_parts.append(f"files: {', '.join(file_paths[:3])}")
        
        return " | " + " | ".join(info_parts)
    
    tasks_text = "\n".join(
        (
            f'- "{t.get("title")}" | id: {t.get("id")} | assignee: {member_names.get(t.get("assigned_to"), "Unassigned")} | status: {t.get("status")} | due: {t.get("due_date") or "no due date"} | description: {t.get("description") or "no description"}'
            + (
                _format_report_info(reports_map.get(t.get("id"), []))
                if reports_map
                else ""
            )
        )
        for t in tasks
    ) or "- No tasks in this project."

    return f"""
{memory_section}Write task-by-task summaries for the leader of project "{project.get('name')}".

Project tasks:
{tasks_text}

Instructions:
- Return JSON only with this shape: {{"tasks":[{{"task_id":"", "title":"", "assignee":"", "summary":"", "status":""}}]}}
- Include one item for every project task
- The assignee must name the person assigned to the task, or "Unassigned"
- The summary must say what that person did or is expected to do, using the task title, meaningful task description, and current status
- When available, use submitted task completion reports to enrich summaries with concrete deliverables, work outputs, and file paths mentioned in the reports
- Reference specific file paths and locations (e.g., "member submitted report with files: X, Y") to help the leader understand where project work artifacts are stored
- The status must be one short sentence that tells the leader whether the task is done, in progress, overdue, or waiting to start
- Do not invent tasks, assignees, commits, or deadlines
"""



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
    # Memory context cleanup - only include if there's real content
    memory_text = project.get('memory_context', '').strip()
    memory = f"PROJECT MEMORY:\n{memory_text}\n\n" if memory_text and memory_text != 'No history yet.' else ""
    status_sections = _build_status_sections(activity)
    if is_complete:
        return (
            f"{title}\n\n{memory}\n\n"
            "Overall status\n"
            "The project is 100% complete. Congratulations to the whole team: every tracked task is done, "
            "and there is no remaining todo or in-progress work on the dashboard. This is the point where "
            "the team can shift from delivery mode into final review, polish, submission, and archiving.\n\n"
            "Work completed\n"
            f"The team completed {done_count} out of {total_count} tracked task(s). Completed work includes "
            f"{_name_list(completed, 'all tracked project tasks')}. Repository activity shows "
            f"{sum(c.get('count', 0) for c in commits)} recent commit(s), which should now be checked against "
            "the final deliverables and documentation.\n\n"
            "Risks and follow-up\n"
            f"There are {len(conflicts)} open conflict report(s). Even with delivery complete, the leader should "
            "quickly confirm that no unresolved issue affects grading, handoff, or final submission quality. "
            "If the deadline is still ahead, use the remaining time for testing, cleanup, and presentation readiness.\n\n"
            "Leader next step\n"
            "Run a final acceptance review, confirm the repository and project files are ready to submit, thank "
            "the team for finishing the work, and archive the project once submission is complete.\n\n"
            f"{status_sections}"
        )

    return (
        f"{title}\n\n{memory}\n\n"
        "Overall status\n"
        f"The project is {progress} complete, with {done_count} of {total_count} tracked task(s) marked done "
        f"and {activity.get('days_until_deadline')} remaining until the project deadline. There are "
        f"{len(in_progress)} task(s) in progress and {len(todo)} task(s) still waiting to start, so the project "
        "still needs active coordination from the leader.\n\n"
        "Work completed\n"
        f"Recently completed work includes {_name_list(completed, 'no newly completed tasks in the latest summary window')}. "
        f"Current active work includes {_name_list(in_progress, 'no active in-progress tasks')}. GitHub activity shows "
        f"{sum(c.get('count', 0) for c in commits)} recent commit(s), which gives the leader a useful signal for "
        "whether code progress matches task updates.\n\n"
        "Risks and follow-up\n"
        f"There are {len(conflicts)} open conflict report(s). Upcoming deadline pressure includes "
        f"{_name_list(deadlines, 'no tasks due in the next 7 days')}. The leader should compare the Kanban status "
        "with actual repository progress and ask members to update stale tasks before the next check-in.\n\n"
        "Leader next step\n"
        "Prioritize the oldest in-progress task, unblock any conflict reports, and ask each member to post one "
        "concrete next action before the next work session.\n\n"
        f"{status_sections}"
    )


def _fallback_member_task_summaries(tasks: List[dict]) -> List[dict]:
    summaries = []
    for task in tasks:
        status = task.get("status") or "todo"
        due_date = task.get("due_date")
        title = task.get("title") or "Untitled task"

        if status in ("done", "completed"):
            status_text = "This task is marked complete. Check that the final work is committed and ready for review."
        elif status == "in_progress":
            status_text = "This task is actively in progress. Focus on the next deliverable and update the board after your next work session."
        else:
            status_text = "This task has not started yet. Begin with the first small step and move it into progress when work begins."

        if due_date:
            parsed_due = _parse_datetime(due_date)
            if parsed_due and parsed_due.date() < date.today() and status not in ("done", "completed"):
                status_text = "This task is overdue. Prioritize it now or tell the leader what support is needed."

        summaries.append({
            "task_id": task.get("id"),
            "title": title,
            "summary": task.get("description") or f"{title} is assigned to you for this project.",
            "status": status_text,
        })
    return summaries


def _fallback_leader_task_summaries(tasks: List[dict], member_names: dict) -> List[dict]:
    return [_leader_task_summary_for_task(task, member_names) for task in tasks]


def _parse_member_task_summaries(raw: str, tasks: List[dict]) -> List[dict]:
    try:
        parsed = json.loads(_strip_fences(raw))
        items = parsed.get("tasks", []) if isinstance(parsed, dict) else []
    except Exception:
        return _fallback_member_task_summaries(tasks)

    task_by_id = {str(task.get("id")): task for task in tasks}
    task_by_title = {(task.get("title") or "").strip().lower(): task for task in tasks}
    summaries = []
    for item in items:
        if not isinstance(item, dict):
            continue
        task = task_by_id.get(str(item.get("task_id"))) or task_by_title.get((item.get("title") or "").strip().lower())
        if not task:
            continue
        summaries.append({
            "task_id": task.get("id"),
            "title": task.get("title") or item.get("title") or "Untitled task",
            "summary": item.get("summary") or task.get("description") or "No summary available yet.",
            "status": item.get("status") or "No status was generated for this task yet.",
        })

    return summaries or _fallback_member_task_summaries(tasks)


def _parse_leader_task_summaries(raw: str, tasks: List[dict], member_names: dict) -> List[dict]:
    try:
        parsed = json.loads(_strip_fences(raw))
        items = parsed.get("tasks", []) if isinstance(parsed, dict) else []
    except Exception:
        return _fallback_leader_task_summaries(tasks, member_names)

    task_by_id = {str(task.get("id")): task for task in tasks}
    task_by_title = {(task.get("title") or "").strip().lower(): task for task in tasks}
    summaries = []
    for item in items:
        if not isinstance(item, dict):
            continue
        task = task_by_id.get(str(item.get("task_id"))) or task_by_title.get((item.get("title") or "").strip().lower())
        if not task:
            continue
        assignee = item.get("assignee") or member_names.get(task.get("assigned_to"), "Unassigned")
        fallback = _leader_task_summary_for_task(task, member_names)
        summary = item.get("summary") or fallback["summary"]
        status = item.get("status") or fallback["status"]
        task_description = (task.get("description") or "").strip().lower()
        if _is_placeholder_task_text(task_description) and task_description and task_description in summary.lower():
            summary = fallback["summary"]
            status = fallback["status"]
        summaries.append({
            "task_id": task.get("id"),
            "title": task.get("title") or item.get("title") or "Untitled task",
            "assignee": assignee,
            "summary": summary,
            "status": status,
        })

    return summaries or _fallback_leader_task_summaries(tasks, member_names)


async def run_summary_agent(project_id: str, summary_type: str = "leader", user_id: str | None = None) -> dict:
    logger.info("SUMMARY AGENT - %s", summary_type)

    project_res = db.table("projects").select("id, name, deadline, project_type, github_repo_url, drive_folder_url").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {"id": project_id, "name": "Unknown", "deadline": None, "project_type": "software"}
    project["connectors"] = normalize_project_connectors(project)
    
    # 0) Fetch project memory first
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))
    project["memory_context"] = memory_context
    
    connectors = project.get("connectors") or {}
    project_type = project.get("project_type", "software")
    
    use_github = bool(connectors.get("github"))
    use_drive = bool(connectors.get("drive"))

    members_res = db.table("project_members").select("user_id, role, users(id, name, email)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = [m.get("users") or {} for m in members_rows]
    member_names = {m.get("id"): m.get("name") for m in members if m.get("id")}

    completed_res = (
        db.table("tasks")
        .select("id, title, assigned_to, created_at")
        .eq("project_id", project_id)
        .in_("status", ["done", "completed"])
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )
    recently_completed = completed_res.data or []

    total_tasks_res = (
        db.table("tasks")
        .select("id, title, description, assigned_to, status, due_date, created_at")
        .eq("project_id", project_id)
        .execute()
    )
    all_tasks = total_tasks_res.data or []
    done_count = sum(1 for t in all_tasks if t.get("status") in ("done", "completed"))
    total_count = len(all_tasks)

    # ── Minimum data guard ──────────────────────────────────────────────────
    if total_count == 0:
        logger.info("summary_agent: project %s has no tasks — skipping Gemini call", project_id)
        return {"summary": "No tasks have been added to this project yet. Add tasks to generate a summary."}

    if len(members) == 0:
        logger.info("summary_agent: project %s has no members — skipping Gemini call", project_id)
        return {"summary": "No team members found. Add members to the project to generate a summary."}
    # ────────────────────────────────────────────────────────────────────────

    overall_progress_pct = f"{round((done_count / total_count) * 100)}%" if total_count > 0 else "0%"
    completed = [t for t in all_tasks if t.get("status") in ("done", "completed")]
    in_progress = [t for t in all_tasks if t.get("status") == "in_progress"]
    todo_tasks = [t for t in all_tasks if t.get("status") not in ("done", "completed", "in_progress")]
    completed_list = [
        {"title": t.get("title"), "done_by": member_names.get(t.get("assigned_to"), "Unknown")}
        for t in (completed or recently_completed)
    ]

    deadline = project.get("deadline")
    if deadline:
        try:
            days_until_deadline = f"{(date.fromisoformat(deadline) - date.today()).days} day(s)"
        except Exception:
            days_until_deadline = "N/A"
    else:
        days_until_deadline = "N/A"

    commits = []
    snapshot = {}
    if use_github:
        snap_res = (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", "github_snapshot")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = (snap_res.data or []) and (snap_res.data[0].get("content") or {})
        if snapshot:
            counts = {}
            for commit in snapshot.get("commits") or []:
                author = (commit.get("author") or {}).get("login") or (commit.get("author") or {}).get("name") or "unknown"
                counts[author] = counts.get(author, 0) + 1
            commits = [{"member": key, "count": value} for key, value in counts.items()]
    elif use_drive:
        snap_res = (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", "drive_snapshot")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = (snap_res.data or []) and (snap_res.data[0].get("content") or {})
        if snapshot:
            contributors = snapshot.get("contributors") or []
            commits = [{"member": c, "count": 1} for c in contributors]
    else:
        snap_res = (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = (snap_res.data or []) and (snap_res.data[0].get("content") or {})

    conflicts_res = (
        db.table("conflicts")
        .select("type, raised_by, description, created_at")
        .eq("project_id", project_id)
        .neq("status", "resolved")
        .execute()
    )
    open_conflicts = conflicts_res.data or []
    conflicts_list = [
        {
            "type": c.get("type"),
            "raised_by": member_names.get(c.get("raised_by"), "Unknown"),
            "description": c.get("description"),
        }
        for c in open_conflicts
    ]

    upcoming_tasks = []
    for task in in_progress:
        due = task.get("due_date")
        if not due:
            continue
        try:
            days = (date.fromisoformat(due) - date.today()).days
        except Exception:
            continue
        if 0 <= days <= 7:
            upcoming_tasks.append({
                "task": task.get("title"),
                "due_in_days": days,
                "assignee": member_names.get(task.get("assigned_to"), "Unknown"),
            })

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

    if summary_type == "member":
        if not user_id:
            raise ValueError("user_id is required for member summaries")
        member = next((m for m in members if m.get("id") == user_id), {"id": user_id})
        personal_tasks = [t for t in all_tasks if t.get("assigned_to") == user_id]
        if len(personal_tasks) == 0:
            logger.info(
                "summary_agent: user %s in project %s has no assigned tasks — skipping Gemini call",
                user_id,
                project_id,
            )
            return {"summary": "You have no assigned tasks in this project yet."}
        task_summaries = await groq_generate_json_with_backup(
            primary_model=GROQ_STRONG_MODEL,
            system="You are an intelligent project management assistant. Always respond with valid JSON only.",
            user=_build_member_summary_prompt(project, member, personal_tasks),
            fallback=_fallback_member_task_summaries(personal_tasks),
        )
        # safe_generate_json returns the fallback directly on error, but we need parsed list
        if isinstance(task_summaries, dict) and "tasks" in task_summaries:
            task_summaries = task_summaries["tasks"]
        elif not isinstance(task_summaries, list):
            task_summaries = _fallback_member_task_summaries(personal_tasks)

        return {"summary_type": "member", "task_summaries": task_summaries}

    if summary_type == "leader_tasks":
        try:
            # Fetch any submitted task reports and include them in the prompt to enrich summaries
            try:
                reports_res = (
                    db.table("task_reports")
                    .select("task_id, submitted_by, submitted_at, description, files")
                    .eq("project_id", project_id)
                    .order("submitted_at", desc=True)
                    .execute()
                )
                reports_rows = reports_res.data or []
                reports_map = {}
                for r in reports_rows:
                    tid = r.get("task_id")
                    if not tid:
                        continue
                    reports_map.setdefault(tid, []).append(r)
            except Exception:
                reports_map = {}

            response = await client.aio.models.generate_content(
                model=FLASH_MODEL,
                contents=_build_leader_task_summary_prompt(project, all_tasks, member_names, reports_map),
                config=flash_config,
            )
            task_summaries = _parse_leader_task_summaries(
                getattr(response, "text", getattr(response, "content", "")),
                all_tasks,
                member_names,
            )
        except Exception as exc:
            logger.warning("Gemini leader task summary call failed, using deterministic task summaries: %s", exc)
            task_summaries = _fallback_leader_task_summaries(all_tasks, member_names)

        return {"summary_type": "leader_tasks", "task_summaries": task_summaries}

    # Fetch task reports for overall summary context
    try:
        reports_res = (
            db.table("task_reports")
            .select("task_id, submitted_by, submitted_at, description, files")
            .eq("project_id", project_id)
            .order("submitted_at", desc=True)
            .execute()
        )
        reports_rows = reports_res.data or []
        reports_map = {}
        for r in reports_rows:
            tid = r.get("task_id")
            if not tid:
                continue
            reports_map.setdefault(tid, []).append(r)
    except Exception:
        reports_map = {}

    prompt = _build_summary_prompt(project, members, activity, reports_map)
    summary = await safe_generate_text(
        FLASH_MODEL,
        prompt,
        plain_text_config,
        fallback=_build_fallback_overall_report(project, activity),
    )

    if (total_count > 0 and done_count == total_count) or len(summary.split()) < 120:
        summary = _build_fallback_overall_report(project, activity)
    elif (
        "github status" not in summary.lower()
        or "conflict status" not in summary.lower()
        or "deadline status" not in summary.lower()
    ):
        summary = f"{summary}\n\n{_build_status_sections(activity)}"

    logger.info("Generated summary (len=%d chars)", len(summary))

    today = date.today().isoformat()
    output = {
        "project_id": project.get("id"),
        "type": "summary",
        "content": {"date": today, "summary": summary, "sent_to": [m.get("email") for m in members]},
        "created_at": today,
    }

    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "summary",
            "content": output["content"],
            "created_at": today,
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert summary ai_output: %s", exc)

    try:
        if summary_type == "leader":
            await update_periodic_context(project_id, 'summary', {
                'highlights': [],
                'summary': summary[:500] if len(summary) > 500 else summary
            })
    except Exception as exc:
        logger.warning("Failed to update periodic memory: %s", exc)

    # Send role-appropriate notification to each member
    for member_row in members_rows:
        member_user_id = member_row.get("user_id")
        member_role = member_row.get("role", "member")
        if not member_user_id:
            continue
        if member_role == "leader":
            link = f"/project/{project_id}/leader/overview"
        else:
            link = f"/project/{project_id}/team/overview"
        asyncio.create_task(send_notification(
            user_id=member_user_id,
            type="summary_ready",
            title="Daily project summary is ready",
            message=(summary[:100] + "...") if len(summary) > 100 else summary,
            project_id=project_id,
            link=link,
        ))

    return {"summary_type": "leader", "summary": summary, "sent_to": [m.get("email") for m in members]}


if __name__ == "__main__":
    import sys

    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.summary <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_summary_agent(pid))
