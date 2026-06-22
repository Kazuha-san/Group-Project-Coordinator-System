"""
Timeline Agent.

Builds a shared project timeline from project dates, task due dates, task
completion state, and generated milestones. The same payload is shown to both
leaders and team members.
"""

import asyncio
import json
import logging
import re
import uuid
from datetime import date, datetime, timedelta
from typing import List

from app.core.ai_utils import async_generate, extract_json
from app.core.gemini import flash_config, FLASH_MODEL
from app.core.groq_client import groq_generate_json_with_backup, GROQ_FAST_MODEL
from app.core.supabase import get_supabase_client
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.notifications import send_notification_to_leader
from app.core.db_utils import maybe_single_data

logger = logging.getLogger(__name__)

logger = logging.getLogger(__name__)


async def _ask(prompt: str) -> str:
    return await async_generate(FLASH_MODEL, prompt, flash_config)


def _parse_date(value: str | None):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).date()
    except ValueError:
        try:
            return date.fromisoformat(str(value)[:10])
        except ValueError:
            return None


def _days_until(value: str | None) -> int | None:
    parsed = _parse_date(value)
    if not parsed:
        return None
    return (parsed - date.today()).days


def _progress_pct(total: int, done: int) -> int:
    return round((done / total) * 100) if total else 0


def _expected_progress_pct(start_value: str | None, deadline_value: str | None) -> int:
    start = _parse_date(start_value)
    deadline = _parse_date(deadline_value)
    if not start or not deadline:
        return 0
    total_days = (deadline - start).days
    if total_days <= 0:
        return 100
    elapsed = max(0, (date.today() - start).days)
    return min(100, round((elapsed / total_days) * 100))


def _fallback_milestones(project: dict, tasks: List[dict]) -> list[dict]:
    return []


async def generate_full_timeline(project: dict, tasks: List[dict], members: List[dict]) -> dict:
    """Generate a comprehensive timeline analysis using Gemini.

    Returns a dict matching the new schema:
    {
        "timeline_analysis": {...},
        "task_distribution": [...],
        "milestones": [...],
        "completed_task_history": [...],
        "warnings": [...],
        "recommendations": [...]
    }
    """
    db = get_supabase_client()
    # --- Data collection ----------------------------------------------------
    # Project basics
    created_at = _parse_date(project.get("created_at"))
    deadline = _parse_date(project.get("deadline"))
    today = date.today()
    days_total = (deadline - created_at).days if deadline and created_at else None
    days_remaining = (deadline - today).days if deadline else None
    days_elapsed = days_total - days_remaining if days_total is not None and days_remaining is not None else None

    # Tasks enriched with derived fields
    enriched_tasks = []
    for t in tasks:
        due = _parse_date(t.get("due_date"))
        days_until_due = (due - today).days if due else None
        is_overdue = due < today and t.get("status") not in ("done", "completed", "in_review") if due else False
        enriched_tasks.append({
            "id": t.get("id"),
            "title": t.get("title"),
            "description": t.get("description"),
            "status": t.get("status"),
            "priority": t.get("priority"),
            "due_date": t.get("due_date"),
            "created_at": t.get("created_at"),
            "assigned_to": t.get("assigned_to"),
            "days_until_due": days_until_due,
            "is_overdue": is_overdue,
        })

    # Task categories
    completed_tasks = [t for t in enriched_tasks if t["status"] in ("done", "completed")]
    in_progress_tasks = [t for t in enriched_tasks if t["status"] == "in_progress"]
    todo_tasks = [t for t in enriched_tasks if t["status"] == "todo"]
    overdue_tasks = [t for t in enriched_tasks if t["is_overdue"]]

    # Member workload
    member_stats = []
    for m in members:
        member_id = m.get("id")
        member_tasks = [t for t in enriched_tasks if t["assigned_to"] == member_id]
        tasks_done = [t for t in member_tasks if t["status"] in ("done", "completed")]
        tasks_overdue = [t for t in member_tasks if t["is_overdue"]]
        member_stats.append({
            "id": member_id,
            "name": m.get("name") or m.get("email"),
            "role": m.get("role"),
            "tasks_assigned": len(member_tasks),
            "tasks_done": len(tasks_done),
            "tasks_overdue": len(tasks_overdue),
            "current_load": len([t for t in member_tasks if t["status"] in ("in_progress", "todo")]),
        })

    # Progress calculations
    total_tasks = len(enriched_tasks)
    completion_rate = (len(completed_tasks) / total_tasks * 100) if total_tasks else 0
    expected_completion_rate = (days_elapsed / days_total * 100) if days_total and days_elapsed else 0
    is_behind = completion_rate < expected_completion_rate
    deficit = max(0, expected_completion_rate - completion_rate)

    # Previous milestones & recent agent outputs
    previous_milestones = []
    try:
        res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project.get("id"))
            .eq("type", "milestones")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        if res.data:
            previous_milestones = res.data[0].get("content", {}).get("milestones", [])
    except Exception as exc:
        logger.warning("Failed to load previous milestones: %s", exc)

    recent_agent_outputs = []
    try:
        res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project.get("id"))
            .order("created_at", desc=True)
            .limit(3)
            .execute()
        )
        recent_agent_outputs = [row.get("content") for row in res.data or []]
    except Exception as exc:
        logger.warning("Failed to fetch recent agent outputs: %s", exc)

    # Existing calendar events
    existing_calendar_events = []
    try:
        res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project.get("id"))
            .eq("type", "calendar_sync")
            .execute()
        )
        for row in res.data or []:
            ev = row.get("content") or {}
            if ev.get("event_id"):
                existing_calendar_events.append(ev)
    except Exception as exc:
        logger.warning("Failed to load calendar sync events: %s", exc)

    # ---------------- Gemini Prompt ----------------------------------------
    prompt = f"""
    You are a project timeline analyst for a student team.

    PROJECT: {project.get('name')}
    Description: {project.get('description') or 'No description provided'}
    Start date: {project.get('created_at') or 'Unknown'}
    Deadline: {project.get('deadline') or 'Unknown'}
    Days elapsed: {days_elapsed or 'N/A'} of {days_total or 'N/A'} total days
    Days remaining: {days_remaining or 'N/A'}
    Overall progress: {round(completion_rate)}% complete (expected: {round(expected_completion_rate)}%)
    Status: {'BEHIND SCHEDULE' if is_behind else 'ON TRACK'}

    TEAM ({len(member_stats)} members):
    {chr(10).join(f"  - {m['name']}: {m['tasks_assigned']} tasks assigned, {m['tasks_done']} done, {m['tasks_overdue']} overdue" for m in member_stats)}

    TASKS BY STATUS:
      Completed ({len(completed_tasks)}): {', '.join(t['title'] for t in completed_tasks[:5]) or 'none'}
      In progress ({len(in_progress_tasks)}): {', '.join(t['title'] for t in in_progress_tasks[:5]) or 'none'}
      Todo ({len(todo_tasks)}): {', '.join(t['title'] for t in todo_tasks[:5]) or 'none'}
      Overdue ({len(overdue_tasks)}): {', '.join(t['title'] for t in overdue_tasks[:5]) or 'none'}

    Return ONLY valid JSON matching this exact structure — no extra text, no markdown:
    {{
      "timeline_analysis": {{
        "health": "on_track | behind | critical | complete",
        "completion_rate": 45,
        "expected_rate": 60,
        "deficit": 15,
        "summary": "2 sentence plain English summary of where the project stands"
      }},
      "task_distribution": [
        {{"member": "name", "assigned": 3, "done": 1, "overdue": 0, "load": "balanced | overloaded | underloaded"}}
      ],
      "milestones": [
        {{
          "id": "m1",
          "title": "short milestone name",
          "target_date": "YYYY-MM-DD",
          "description": "what should be done by this date",
          "tasks_expected_done": 3,
          "completion_criteria": "how to know this milestone is met"
        }}
      ],
      "completed_task_history": [
        {{"title": "task name", "completed_by": "member name", "date": "YYYY-MM-DD"}}
      ],
      "warnings": ["plain text warning string"],
      "recommendations": ["plain text recommendation string"]
    }}

    Rules:
    - Generate 4 to 5 milestones spaced between today and the deadline
    - Base milestones on actual tasks and due dates, not invented deliverables
    - warnings should flag overdue tasks, at-risk members, and deadline pressure
    - recommendations should be specific actions the leader can take today
    - completed_task_history should only include actually completed tasks
    """
    try:
        response_text = await _ask(prompt)
        data = extract_json(response_text)
        # Ensure required top‑level keys exist, otherwise fallback
        required_keys = {
            "timeline_analysis",
            "task_distribution",
            "milestones",
            "completed_task_history",
            "warnings",
            "recommendations",
        }
        if not isinstance(data, dict) or not required_keys.issubset(data.keys()):
            raise ValueError("Missing required keys in Gemini response")
        return data
    except Exception as exc:
        logger.warning("Smart timeline Gemini generation failed: %s", exc)
        # Fallback to legacy milestones only
        legacy = await generate_milestones(project, tasks, members)
        return {
            "timeline_analysis": {
                "health": "behind" if is_behind else "on_track",
                "completion_rate": completion_rate,
                "expected_rate": expected_completion_rate,
                "deficit": deficit,
                "summary": f"Project is {'behind' if is_behind else 'on track'}.",
            },
            "task_distribution": [],
            "milestones": legacy,
            "completed_task_history": [],
            "warnings": [],
            "recommendations": [],
        }


async def generate_milestones(project: dict, tasks: List[dict], members: List[dict]) -> list[dict]:
    """Generate timeline milestones for a project."""
    total_tasks = len(tasks)
    done_tasks = sum(1 for task in tasks if task.get("status") in ("done", "completed"))
    days_left = _days_until(project.get("deadline"))
    task_lines = "\n".join(
        f'- "{task.get("title")}" | status: {task.get("status") or "todo"} | due: {task.get("due_date") or "no due date"}'
        for task in tasks
    ) or "- No tasks yet."

    prompt = f"""
PROJECT MEMORY (What has happened so far):
{project.get('memory_context', 'No history yet.')}

You are the project timeline agent for a student software project.

PROJECT: {project.get('name')}
Created: {project.get('created_at') or 'unknown'}
Deadline: {project.get('deadline') or 'unknown'} ({days_left if days_left is not None else 'unknown'} days left)
Team Size: {len(members)}
Task Progress: {done_tasks}/{total_tasks} done

TASKS:
{task_lines}

Create 4 to 6 timeline milestones using the real project deadline and task due dates.
Return JSON only as an array ordered by target_date.
Each milestone must have: id, title, target_date, description, tasks_expected_done, completion_criteria.
Do not invent external deliverables. Base the timeline on the tasks and dates above.
"""

    try:
        parsed = await groq_generate_json_with_backup(
            primary_model=GROQ_FAST_MODEL,
            system="Always respond with valid JSON only.",
            user=prompt,
            fallback=[]
        )
        if isinstance(parsed, list) and parsed:
            return parsed
    except Exception as exc:
        logger.warning("Timeline milestone generation failed, using fallback: %s", exc)
    return _fallback_milestones(project, tasks)


def _build_timeline_events(project: dict, tasks: List[dict], milestones: List[dict], member_names: dict) -> list[dict]:
    events = []
    start_date = _parse_date(project.get("created_at"))
    if start_date:
        events.append({
            "id": "project-start",
            "date": start_date.isoformat(),
            "type": "project",
            "title": "Project Started",
            "description": f"{project.get('name') or 'Project'} workspace was created.",
            "status": "done",
        })

    for milestone in milestones:
        target_date = _parse_date(milestone.get("target_date"))
        if not target_date:
            continue
        events.append({
            "id": milestone.get("id") or f"milestone-{target_date.isoformat()}",
            "date": target_date.isoformat(),
            "type": "milestone",
            "title": milestone.get("title") or "Timeline milestone",
            "description": milestone.get("description") or milestone.get("completion_criteria") or "",
            "status": "upcoming" if target_date >= date.today() else "past",
            "tasks_expected_done": milestone.get("tasks_expected_done"),
        })

    for task in tasks:
        due_date = _parse_date(task.get("due_date"))
        if not due_date:
            continue
        status = task.get("status") or "todo"
        events.append({
            "id": task.get("id"),
            "date": due_date.isoformat(),
            "type": "task",
            "title": task.get("title") or "Task due",
            "description": task.get("description") or "",
            "status": (
                "done" if status in ("done", "completed")
                else "in_review" if status == "in_review"
                else "overdue" if due_date < date.today() and status != "in_review"
                else status
            ),
            "assignee": member_names.get(task.get("assigned_to"), "Unassigned"),
        })

    deadline = _parse_date(project.get("deadline"))
    if deadline:
        events.append({
            "id": "project-deadline",
            "date": deadline.isoformat(),
            "type": "deadline",
            "title": "Project Deadline",
            "description": f"Final deadline for {project.get('name') or 'this project'}.",
            "status": "overdue" if deadline < date.today() else "upcoming",
        })

    return sorted(events, key=lambda event: (_parse_date(event.get("date")) or date.max, event.get("type") or ""))


def _build_calendar_markers(events: List[dict]) -> list[dict]:
    markers = []
    for event in events:
        markers.append({
            "id": event.get("id"),
            "date": event.get("date"),
            "title": event.get("title"),
            "type": event.get("type"),
            "status": event.get("status"),
            "assignee": event.get("assignee"),
        })
    return markers


def _fallback_achieved_milestones(project: dict, tasks: List[dict], events: List[dict]) -> list[dict]:
    achieved = []
    done_tasks = [task for task in tasks if task.get("status") in ("done", "completed")]
    if done_tasks:
        achieved.append({
            "title": "Completed Tasks Recorded",
            "date": date.today().isoformat(),
            "summary": f"{len(done_tasks)} task(s) are marked complete in {project.get('name') or 'the project'}.",
        })

    past_events = [event for event in events if (_parse_date(event.get("date")) or date.max) <= date.today()]
    for event in past_events[:5]:
        if event.get("type") in {"project", "milestone", "task"}:
            achieved.append({
                "title": event.get("title") or "Timeline item reached",
                "date": event.get("date"),
                "summary": event.get("description") or f"{event.get('title')} is now part of the project record.",
            })
    return achieved[:6]


def _normalise_achieved_milestone(item: dict) -> dict | None:
    if not isinstance(item, dict):
        return None

    title = str(item.get("title") or "").strip()
    parsed_date = _parse_date(item.get("date"))
    summary = str(item.get("summary") or "").strip()
    if not title or not parsed_date:
        return None

    return {
        "title": title,
        "date": parsed_date.isoformat(),
        "summary": summary or f"{title} is now part of the project record.",
    }


def _merge_achieved_milestones(*groups: list[dict], limit: int = 6) -> list[dict]:
    merged = []
    seen = set()
    for group in groups:
        for item in group or []:
            normalised = _normalise_achieved_milestone(item)
            if not normalised:
                continue
            key = (normalised["title"].casefold(), normalised["date"])
            if key in seen:
                continue
            seen.add(key)
            merged.append(normalised)

    merged.sort(key=lambda item: item["date"], reverse=True)
    return merged[:limit]


async def _load_archived_achieved_milestones(project_id: str) -> list[dict]:
    db = get_supabase_client()
    try:
        res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", "timeline")
            .order("created_at", desc=True)
            .limit(5)
            .execute()
        )
    except Exception as exc:
        logger.warning("Failed to load archived timeline milestones: %s", exc)
        return []

    archived = []
    for row in res.data or []:
        content = row.get("content") or {}
        archived.extend(content.get("achieved_milestones") or [])
    return _merge_achieved_milestones(archived)


async def generate_achieved_milestones(project: dict, tasks: List[dict], events: List[dict]) -> list[dict]:
    fallback = _fallback_achieved_milestones(project, tasks, events)
    completed_text = "\n".join(
        f'- "{task.get("title")}" completed, due {task.get("due_date") or "no due date"}'
        for task in tasks
        if task.get("status") in ("done", "completed")
    ) or "- No completed tasks yet."
    past_events_text = "\n".join(
        f'- {event.get("date")}: {event.get("title")} ({event.get("type")})'
        for event in events
        if (_parse_date(event.get("date")) or date.max) <= date.today()
    ) or "- No past timeline events yet."

    prompt = f"""
Act as the summariser agent for project milestones already achieved.

PROJECT: {project.get('name')}

COMPLETED TASKS:
{completed_text}

PAST TIMELINE EVENTS:
{past_events_text}

Return JSON only with this shape:
{{"achieved":[{{"title":"", "date":"YYYY-MM-DD", "summary":""}}]}}

Rules:
- Only list milestones or work that has already happened.
- Do not include future milestones or recommendations.
- Keep each summary short and record-like.
"""
    try:
        parsed = await groq_generate_json_with_backup(
            primary_model=GROQ_FAST_MODEL,
            system="Always respond with valid JSON only.",
            user=prompt,
            fallback={"achieved": []}
        )
        achieved = parsed.get("achieved", []) if isinstance(parsed, dict) else []
        if isinstance(achieved, list) and achieved:
            return _merge_achieved_milestones(achieved, fallback)
    except Exception as exc:
        logger.warning("Achieved milestone summary failed, using fallback: %s", exc)
    return fallback


async def check_daily_progress(project: dict, tasks: List[dict], milestones: list[dict]) -> dict:
    total_tasks = len(tasks)
    done_tasks = sum(1 for task in tasks if task.get("status") in ("done", "completed"))
    actual_pct = _progress_pct(total_tasks, done_tasks)
    expected_pct = _expected_progress_pct(project.get("created_at"), project.get("deadline"))
    days_left = _days_until(project.get("deadline"))
    is_behind = actual_pct < expected_pct

    upcoming = []
    for milestone in milestones:
        days = _days_until(milestone.get("target_date"))
        if days is not None and 0 <= days <= 1:
            upcoming.append(milestone)

    warning = None
    if is_behind:
        warning = (
            f"The project is {expected_pct - actual_pct}% behind the expected timeline. "
            "Review overdue tasks and adjust the next milestone before the next check-in."
        )

    return {
        "project_id": project.get("id"),
        "type": "timeline_check",
        "date": date.today().isoformat(),
        "actual_pct": actual_pct,
        "expected_pct": expected_pct,
        "is_behind": is_behind,
        "days_left": days_left,
        "upcoming_milestones": upcoming,
        "warning": warning,
    }


async def run_deadline_agent(project_id: str, notify: bool = False) -> dict:
    logger.info("TIMELINE AGENT - Building timeline for project %s", project_id)
    db = get_supabase_client()

    project_res = await db.table("projects").select("id, name, description, deadline, created_at").eq("id", project_id).maybe_single().execute()
    project = maybe_single_data(project_res) or {"id": project_id, "name": "Unknown", "deadline": None, "created_at": None}

    # 0) Fetch project memory first
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))
    project["memory_context"] = memory_context

    tasks_res = await (
        db.table("tasks")
        .select("id, title, description, assigned_to, status, due_date, created_at")
        .eq("project_id", project_id)
        .order("due_date", desc=False)
        .execute()
    )
    tasks = tasks_res.data or []

    members_res = await db.table("project_members").select("user_id, role, users(id, name, email)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = [row.get("users") or {} for row in members_rows]
    member_names = {member.get("id"): member.get("name") or member.get("email") for member in members if member.get("id")}

    # ---------------------------------------------------------------
    # Generate comprehensive timeline data
    timeline_data = await generate_full_timeline(project, tasks, members)

    # Build timeline events using the plain milestone list (fallback still works)
    milestones = timeline_data.get("milestones", [])
    events = _build_timeline_events(project, tasks, milestones, member_names)
    calendar_markers = _build_calendar_markers(events)

    generated_achieved = await generate_achieved_milestones(project, tasks, events)
    archived_achieved = await _load_archived_achieved_milestones(project_id)
    achieved_milestones = _merge_achieved_milestones(generated_achieved, archived_achieved)
    check = await check_daily_progress(project, tasks, milestones)

    # Fetch previous timeline to compare for notifications
    prev_was_behind = False
    prev_milestone_ids = set()
    if notify:
        try:
            prev = await db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "timeline").order("created_at", desc=True).limit(1).maybe_single().execute()
            prev_content = (maybe_single_data(prev) or {}).get("content") if maybe_single_data(prev) else {}
            prev_check = (prev_content or {}).get("check") or {}
            prev_was_behind = bool(prev_check.get("is_behind"))
            prev_milestone_ids = {
                m.get("id") for m in (prev_check.get("upcoming_milestones") or []) if isinstance(m, dict)
            }
        except Exception:
            prev_was_behind = False
            prev_milestone_ids = set()

    if notify:
        # New upcoming milestones (due within 1 day) that weren't already flagged
        new_milestones = [
            m for m in (check.get("upcoming_milestones") or [])
            if isinstance(m, dict) and m.get("id") not in prev_milestone_ids
        ]
        if new_milestones:
            names = ", ".join(m.get("title", "Untitled") for m in new_milestones[:3])
            asyncio.create_task(send_notification_to_leader(
                project_id=project_id,
                type="milestone_warning",
                title=f"Milestone due soon: {names}",
                message="Check the timeline for details.",
                link=f"/project/{project_id}/leader/insights",
            ))

        # Only notify the FIRST time the project crosses into "behind schedule"
        if check.get("is_behind") and not prev_was_behind:
            asyncio.create_task(send_notification_to_leader(
                project_id=project_id,
                type="milestone_warning",
                title="Project has fallen behind schedule",
                message=check.get("warning") or "Review overdue tasks and timeline.",
                link=f"/project/{project_id}/leader/insights",
            ))

    result = {
        "project": {
            "id": project.get("id"),
            "name": project.get("name"),
            "description": project.get("description"),
            "created_at": project.get("created_at"),
            "deadline": project.get("deadline"),
        },
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "refresh_interval_hours": 12,
        # Smart timeline sections
        "timeline_analysis": timeline_data.get("timeline_analysis"),
        "task_distribution": timeline_data.get("task_distribution"),
        "milestones": milestones,
        "timeline_events": events,
        "calendar_markers": calendar_markers,
        "achieved_milestones": achieved_milestones,
        "check": check,
    }

    today = date.today().isoformat()
    try:
        await db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "timeline",
            "content": result,
            "created_at": today,
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert timeline ai_output: %s", exc)

    try:
        await update_periodic_context(project_id, 'timeline', {
            'health': 'behind' if check.get('is_behind') else 'on_track',
            'warnings': [check['warning']] if check.get('warning') else [],
            'recommendations': []
        })
    except Exception as exc:
        logger.warning("Failed to update periodic memory: %s", exc)

    return result


if __name__ == "__main__":
    import sys

    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.deadline <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_deadline_agent(pid))