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

from app.core.gemini import client, flash_config
from app.core.supabase import db
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context

logger = logging.getLogger(__name__)


def _strip_fences(text: str) -> str:
    cleaned = (text or "").strip()
    if cleaned.startswith("```") and cleaned.endswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.rsplit("```", 1)[0].strip()
    return cleaned


async def _ask(prompt: str) -> str:
    response = await client.aio.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=flash_config,
    )
    return _strip_fences(getattr(response, "text", getattr(response, "content", "")))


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
    start = _parse_date(project.get("created_at")) or date.today()
    deadline = _parse_date(project.get("deadline")) or (date.today() + timedelta(days=14))
    if deadline < start:
        deadline = start + timedelta(days=1)

    total_tasks = len(tasks)
    span_days = max(1, (deadline - start).days)
    fractions = [0.25, 0.5, 0.75, 1]
    titles = ["Foundation Complete", "Core Features Ready", "Integration Review", "Final Submission Ready"]

    milestones = []
    for index, fraction in enumerate(fractions, start=1):
        target = start + timedelta(days=round(span_days * fraction))
        if target > deadline:
            target = deadline
        expected_done = min(total_tasks, max(1 if total_tasks else 0, round(total_tasks * fraction)))
        milestones.append({
            "id": f"m{index}",
            "title": titles[index - 1],
            "target_date": target.isoformat(),
            "description": f"{expected_done} of {total_tasks} tracked task(s) should be complete by this point.",
            "tasks_expected_done": expected_done,
            "completion_criteria": "Kanban progress and repository work should match this milestone.",
        })
    return milestones


async def generate_milestones(project: dict, tasks: List[dict], members: List[dict]) -> list[dict]:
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
        parsed = json.loads(await _ask(prompt))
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
            "status": "done" if status in ("done", "completed") else ("overdue" if due_date < date.today() else status),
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


def _load_archived_achieved_milestones(project_id: str) -> list[dict]:
    try:
        res = (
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
        parsed = json.loads(await _ask(prompt))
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


async def run_deadline_agent(project_id: str) -> dict:
    logger.info("TIMELINE AGENT - Building timeline for project %s", project_id)

    project_res = db.table("projects").select("id, name, description, deadline, created_at").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {"id": project_id, "name": "Unknown", "deadline": None, "created_at": None}

    # 0) Fetch project memory first
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))
    project["memory_context"] = memory_context

    tasks_res = (
        db.table("tasks")
        .select("id, title, description, assigned_to, status, due_date, created_at")
        .eq("project_id", project_id)
        .order("due_date", desc=False)
        .execute()
    )
    tasks = tasks_res.data or []

    members_res = db.table("project_members").select("user_id, role, users(id, name, email)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = [row.get("users") or {} for row in members_rows]
    member_names = {member.get("id"): member.get("name") or member.get("email") for member in members if member.get("id")}

    milestones = await generate_milestones(project, tasks, members)
    events = _build_timeline_events(project, tasks, milestones, member_names)
    calendar_markers = _build_calendar_markers(events)
    generated_achieved = await generate_achieved_milestones(project, tasks, events)
    archived_achieved = _load_archived_achieved_milestones(project_id)
    achieved_milestones = _merge_achieved_milestones(generated_achieved, archived_achieved)
    check = await check_daily_progress(project, tasks, milestones)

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
        "milestones": milestones,
        "timeline_events": events,
        "calendar_markers": calendar_markers,
        "achieved_milestones": achieved_milestones,
        "check": check,
    }

    today = date.today().isoformat()
    try:
        db.table("ai_outputs").insert({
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
