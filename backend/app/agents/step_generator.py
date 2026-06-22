"""step_generator.py — AI Step Generator Agent

Provides streaming step suggestions for a project member using the shared
`pro` Gemini model. Exposes:
- `stream_steps_for_member(project_id, user_id)` — async generator yielding text chunks
- `generate_steps_for_member(project_id, user_id)` — returns final text

The frontend calls `/api/agents/steps/{project_id}/{user_id}` to show a live typing effect.
"""

from __future__ import annotations

import asyncio
import os
from datetime import datetime, timezone
from typing import Any, AsyncGenerator

from app.core.gemini import client, pro_config, PRO_MODEL, get_fallback_model, is_quota_error
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import get_supabase_client
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.db_utils import maybe_single_data

ALLOWED_MODES = {"buddy_checkin", "context_to_todos", "member_steps"}
AI_STREAM_TIMEOUT_SECONDS = float(os.environ.get("AI_STREAM_TIMEOUT_SECONDS", "45"))


def _normalize_mode(mode: str | None) -> str:
    cleaned = (mode or "").strip().lower()
    return cleaned if cleaned in ALLOWED_MODES else "buddy_checkin"


def _parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _format_due(value: str | None) -> str:
    parsed = _parse_iso(value)
    if not parsed:
        return "No due date"
    return parsed.astimezone(timezone.utc).strftime("%Y-%m-%d")


def _safe_json(value: Any) -> dict:
    return value if isinstance(value, dict) else {}





async def _collect_member_context(project_id: str, user_id: str) -> dict:
    db = get_supabase_client()
    # Fetch project type and connectors
    project_res = await db.table("projects").select("project_type, github_repo_url, drive_folder_url").eq("id", project_id).maybe_single().execute()
    project = maybe_single_data(project_res) or {}
    project_type = project.get("project_type", "software")
    connectors = normalize_project_connectors(project)
    
    use_github = bool(connectors.get("github"))
    use_drive = bool(connectors.get("drive"))
    
    try:
        user_res = await db.table("users").select("id, name, github_username, skills").eq("id", user_id).maybe_single().execute()
    except Exception:
        user_res = await db.table("users").select("id, name, github_username").eq("id", user_id).maybe_single().execute()
    user = maybe_single_data(user_res) or {"name": "Member", "github_username": "", "skills": ""}

    try:
        membership_res = await (
            db.table("project_members")
            .select("role, skill_description")
            .eq("project_id", project_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
    except Exception:
        membership_res = await (
            db.table("project_members")
            .select("role")
            .eq("project_id", project_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )

    role = (membership_res.data or {}).get("role") or "member"

    task_rows = await (
        db.table("tasks")
        .select("id, title, description, status, due_date")
        .eq("project_id", project_id)
        .eq("assigned_to", user_id)
        .execute()
    )
    tasks = task_rows.data or []
    open_tasks = [t for t in tasks if (t.get("status") or "").lower() != "done"]
    open_tasks.sort(key=lambda t: _parse_iso(t.get("due_date")) or datetime.max.replace(tzinfo=timezone.utc))

    conflicts_res = await (
        db.table("conflicts")
        .select("id, description, severity, status, raised_by, against, created_at")
        .eq("project_id", project_id)
        .neq("status", "resolved")
        .order("created_at", desc=True)
        .limit(12)
        .execute()
    )
    conflicts = conflicts_res.data or []
    relevant_conflicts = [c for c in conflicts if c.get("raised_by") == user_id or c.get("against") == user_id]

    # Fetch appropriate snapshot based on configured connectors or project_type
    snapshot = {}
    if use_github:
        snap_res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", "github_snapshot")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = _safe_json((snap_res.data[0] or {}).get("content")) if snap_res.data else {}
    elif use_drive:
        snap_res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", "drive_snapshot")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = _safe_json((snap_res.data[0] or {}).get("content")) if snap_res.data else {}
    else:
        snap_res = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        snapshot = _safe_json((snap_res.data[0] or {}).get("content")) if snap_res.data else {}

    # Extract metrics based on project type
    member_commits = []
    open_issues = []
    open_prs = []
    
    if project_type == "software":
        commits = snapshot.get("commits") or []
        github_username = (user.get("github_username") or "").lower()
        member_name = (user.get("name") or "").lower()
        member_commits = [
            c
            for c in commits
            if (
                github_username
                and github_username == str((c.get("author") or {}).get("login") or "").lower()
            )
            or (
                member_name
                and member_name in str((c.get("author") or {}).get("name") or "").lower()
            )
        ]
        issues = snapshot.get("issues") or []
        pull_requests = snapshot.get("pull_requests") or []
        open_issues = [i for i in issues if str(i.get("state") or "").lower() == "open"]
        open_prs = [p for p in pull_requests if str(p.get("state") or "").lower() == "open"]
    else:
        # For Drive projects, use contributor info
        contributors = snapshot.get("contributors") or []
        recent_changes = snapshot.get("recent_changes") or []
        member_name_lower = (user.get("name") or "").lower()
        member_commits = [
            f for f in recent_changes
            if member_name_lower in str((f.get("modifier") or "")).lower()
        ]

    # Get skill description from project_members, with fallback to user's own profile skills
    skill_description = (membership_res.data or {}).get("skill_description") or ""
    if not skill_description:
        skill_description = user.get("skills") or ""
    
    return {
        "user": user,
        "role": role,
        "skill_description": skill_description,
        "project_type": project_type,
        "tasks": tasks,
        "open_tasks": open_tasks,
        "member_commits": member_commits,
        "open_issues_count": len(open_issues),
        "open_pr_count": len(open_prs),
        "relevant_conflicts": relevant_conflicts,
        "all_open_conflicts_count": len(conflicts),
    }


async def _fetch_selected_task(project_id: str, user_id: str, task_id: str | None) -> dict:
    if not task_id:
        return {}

    db = get_supabase_client()
    task_res = await (
        db.table("tasks")
        .select("id, title, description, status, due_date, assigned_to")
        .eq("id", task_id)
        .eq("project_id", project_id)
        .maybe_single()
        .execute()
    )
    task = task_res.data or {}
    if task.get("assigned_to") != user_id:
        return {}
    return task


def _build_member_prompt(context: dict, mode: str, focus: str | None = None) -> str:
    user = context.get("user") or {}
    member_name = user.get("name") or "Member"
    role = context.get("role") or "member"
    open_tasks = context.get("open_tasks") or []
    task = context.get("task") or {}
    member_commits = context.get("member_commits") or []
    relevant_conflicts = context.get("relevant_conflicts") or []
    all_open_conflicts_count = context.get("all_open_conflicts_count") or 0
    open_issues_count = context.get("open_issues_count") or 0
    open_pr_count = context.get("open_pr_count") or 0

    tasks_text = "\n".join(
        f'- {t.get("title") or "Untitled task"} | status={t.get("status") or "todo"} | due={_format_due(t.get("due_date"))}'
        for t in open_tasks
    )
    commits_text = "\n".join(
        f'- {(c.get("message") or "no message")[:100]} | at={c.get("committed_at") or "unknown"}'
        for c in member_commits[:8]
    )
    conflicts_text = "\n".join(
        f'- {c.get("description") or "Conflict"} | severity={c.get("severity") or "unknown"} | status={c.get("status") or "open"}'
        for c in relevant_conflicts[:8]
    )
    task_title = (task.get("title") or "").strip()
    task_description = (task.get("description") or "").strip()
    task_status = (task.get("status") or "").strip() or "unknown"
    task_due = _format_due(task.get("due_date")) if task.get("due_date") else "No due date"
    focus_text = (focus or "").strip() or "None"

    mode_instructions = {
        "buddy_checkin": (
            "Goal: Act like a personal coach or buddy checking in on the user's progress. "
            "Speak in a warm, conversational, encouraging voice — like a mentor who actually looked at their work. "
            "Identify which task is most behind schedule, which is due soonest, cheer on any completed checklist items, and flag overdue tasks. "
            "Tell the user concretely what to work on today and why, based on real data about their tasks. "
            "Respond in plain conversational prose, 3-5 sentences MAX. No numbered lists, no markdown formatting. "
            "Use the user's name when appropriate to make it personal. "
            "Ground every observation in the data provided in the user custom focus note below: % complete, checklist done/total, days until due, commit count. "
        ),
        "context_to_todos": (
            "Goal: Convert raw pasted text into a clean, actionable todo list tailored to the selected task. "
            "Receive: raw pasted text + task title + task description. "
            "Output: A clean numbered list of actionable todo items derived from the paste. "
            "Each item must be concise (1 sentence), actionable, and relevant to the task. "
            "Strip unnecessary preamble, just give the numbered list. "
            "Do not invent items that weren't suggested by the paste. "
            "If the paste contains broad ideas, break them into specific actionable steps. "
            "Return ONLY the numbered list, nothing else. "
            "Do not repeat the task title or description in your response. "
            "Focus ONLY on extracting or deriving actionable items from the pasted content."
        ),
        "member_steps": (
            "Output a numbered list of 4–6 concrete actionable steps the user should take on their selected task today, based on the project context, their open tasks, and their focus note. "
            "Be specific — use task names, file types, or domain terms from the data. "
            "Return a clean numbered list, no preamble."
        ),
    }

    # For context-to-todos mode, lead with the raw pasted content so the model treats it as primary input.
    if mode == "context_to_todos":
        return f"""You are converting pasted text into a todo list for a specific task.

Task: {task_title or 'No title'}
Task description: {task_description or 'No description'}

Pasted content to convert:
---
{focus_text}
---

{mode_instructions['context_to_todos']}"""

    skill_desc = context.get("skill_description") or ""
    skill_text = f"- skills: {skill_desc}" if skill_desc else ""

    return f"""{f"Project history:{chr(10)}{context['memory_context']}{chr(10)}" if context.get('memory_context') and context['memory_context'] != 'No history yet.' else ''}

You are an AI project coach helping one current user in a student project system.

Current user:
- name: {member_name}
- role in this project: {role}
{skill_text}

Assigned open tasks for this user:
{tasks_text or '- (none)'}

Recent commits by this user:
{commits_text or '- (none)'}

Open conflicts directly involving this user:
{conflicts_text or '- (none)'}

Selected task in focus:
- title: {task_title or 'None'}
- description: {task_description or 'None'}
- status: {task_status}
- due date: {task_due}

Project-wide counts:
- open_issues={open_issues_count}
- open_pull_requests={open_pr_count}
- total_open_conflicts={all_open_conflicts_count}

User custom focus note:
- {focus_text}

Selected request mode: {mode}
{mode_instructions[mode]}

Rules:
- Do not write generic productivity advice.
- Make the selected task the primary source of truth when one is provided.
- Use the user's latest message to specialize the response. If they mention a domain such as payment gateway, architecture, API, UI, database, testing, or research, make the todo list about that domain.
- If no selected task is available, ask the user to open one task first.
- Ground every recommendation in the data above.
- Keep output concise and directly actionable.
- Do not write code or final deliverables for the user.
- Avoid repeating the same generic checklist across different user questions.
- Use short headings only when helpful: Summary, Todo list, Advice.
"""


def _build_fallback(mode: str, context: dict, focus: str | None = None) -> str:
    open_tasks = context.get("open_tasks") or []
    task = context.get("task") or {}
    commits = context.get("member_commits") or []
    conflicts = context.get("relevant_conflicts") or []
    open_issues_count = context.get("open_issues_count") or 0
    open_pr_count = context.get("open_pr_count") or 0
    task_title = (task.get("title") or "").strip()
    task_description = (task.get("description") or "").strip()
    focus_text = (focus or "").strip()
    # Fallback generator: provide simple safe outputs when the model call fails.
    task = context.get("task") or {}
    task_title = (task.get("title") or "").strip()
    task_description = (task.get("description") or "").strip()
    focus_text = (focus or "").strip()

    if mode == "context_to_todos":
        if not task_title:
            return "Open a task first so I can extract todos from your pasted text."
        # Prefer explicit lines in the pasted text
        lines = [ln.strip('-•* \t ') for ln in focus_text.splitlines() if ln.strip()]
        if lines:
            return "\n".join(f"{i+1}. {l}" for i, l in enumerate(lines[:10]))
        # Fallback: break task description into simple actions
        if task_description:
            sentences = [s.strip() for s in task_description.split('.') if s.strip()]
            return "\n".join(f"{i+1}. {s}" for i, s in enumerate(sentences[:6]))
        return "1. Review the pasted content and extract specific actionable steps.\n2. Turn each action into a single-sentence todo.\n3. Prioritize and assign owners/dates."

    if mode == "buddy_checkin":
        open_tasks = context.get("open_tasks") or []
        commits = context.get("member_commits") or []
        conflicts = context.get("relevant_conflicts") or []
        if task_title:
            return (
                f"You're working on '{task_title}' (status: {task.get('status') or 'unknown'}). "
                f"You have {len(commits)} recent matching commit(s) and {len(conflicts)} open conflict(s) involving you. "
                "Focus on the highest-priority overdue item and make one small commit today."
            )
        if not open_tasks:
            return "No open tasks found. Ask your leader to assign one so I can give a focused check-in."
        return "Check your top open task, pick one concrete next step, and commit progress today."

    return "I couldn't generate a fallback response; please try again with a focused paste or open a task."


async def stream_steps_for_member(
    project_id: str,
    user_id: str,
    focus: str | None = None,
    mode: str | None = None,
    task_id: str | None = None,
    task_title: str | None = None,
    task_description: str | None = None,
    task_status: str | None = None,
    task_due_date: str | None = None,
) -> AsyncGenerator[str, None]:
    """Stream step suggestions for a project member as text chunks.

    Yields plain text chunks suitable for a `StreamingResponse`.
    """
    selected_mode = _normalize_mode(mode)
    
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))
    
    context = await _collect_member_context(project_id, user_id)
    context["memory_context"] = memory_context
    
    if not context.get("tasks"):
        yield "You have no assigned tasks in this project. Ask your leader to assign tasks to you."
        return

    selected_task = await _fetch_selected_task(project_id, user_id, task_id)
    if selected_task:
        context["task"] = selected_task
    elif task_title or task_description or task_status or task_due_date:
        context["task"] = {
            "title": task_title,
            "description": task_description,
            "status": task_status,
            "due_date": task_due_date,
        }

    prompt = _build_member_prompt(context, selected_mode, focus)

    try:
        async with asyncio.timeout(AI_STREAM_TIMEOUT_SECONDS):
            resp = await client.aio.models.generate_content_stream(
                model=PRO_MODEL,
                contents=prompt,
                config=pro_config
            )

            async for chunk in resp:
                text = getattr(chunk, "text", None) or getattr(chunk, "content", None) or ''
                if text:
                    yield text
    except Exception as exc:
        import logging
        log = logging.getLogger(__name__)
        log.warning("Gemini step stream failed: %s", exc)

        # If it was a quota error, try once with lite model before raising an explicit error.
        if is_quota_error(exc):
            fallback_model = get_fallback_model(PRO_MODEL)
            log.info("Retrying with %s due to quota error", fallback_model)
            try:
                async with asyncio.timeout(AI_STREAM_TIMEOUT_SECONDS):
                    resp = await client.aio.models.generate_content_stream(
                        model=fallback_model,
                        contents=prompt,
                        config=pro_config
                    )
                    async for chunk in resp:
                        text = getattr(chunk, "text", None) or getattr(chunk, "content", None) or ''
                        if text:
                            yield text
                    return
            except Exception as inner_exc:
                log.warning("Fallback to %s also failed: %s", fallback_model, inner_exc)

        # All attempts failed — yield deterministic fallback text
        fallback_text = _build_fallback(selected_mode, context, focus)
        yield fallback_text


async def generate_steps_for_member(
    project_id: str,
    user_id: str,
    focus: str | None = None,
    mode: str | None = None,
    task_id: str | None = None,
    task_title: str | None = None,
    task_description: str | None = None,
    task_status: str | None = None,
    task_due_date: str | None = None,
) -> str:
    """Return the final generated steps as a single string."""
    parts = []
    async for chunk in stream_steps_for_member(
        project_id,
        user_id,
        focus,
        mode,
        task_id,
        task_title,
        task_description,
        task_status,
        task_due_date,
    ):
        parts.append(chunk)
    result = "".join(parts)
    # Update periodic context with the latest step generator output
    try:
        await update_periodic_context(project_id, 'step_generator', {
            'last_response': result,
            'mode': mode,
            'user_id': user_id,
        })
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning("Failed to update periodic context for step generator: %s", exc)
    return result


__all__ = ["stream_steps_for_member", "generate_steps_for_member"]