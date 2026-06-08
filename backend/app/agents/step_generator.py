# """
# step_generator.py — AI Step Generator Agent
# Uses Gemini 2.5 Pro (better reasoning) with streaming for live typing effect.
# Triggered on dashboard load or manually by member.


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
from app.core.supabase import db
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context

ALLOWED_MODES = {"task_chat", "task_steps", "timeline_plan", "status_summary", "todo_list"}
AI_STREAM_TIMEOUT_SECONDS = float(os.environ.get("AI_STREAM_TIMEOUT_SECONDS", "45"))


def _normalize_mode(mode: str | None) -> str:
    cleaned = (mode or "").strip().lower()
    return cleaned if cleaned in ALLOWED_MODES else "task_chat"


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


def _is_off_scope_request(message: str | None) -> bool:
    text = (message or "").lower()
    if not text.strip():
        return False

    blocked_patterns = [
        "write code",
        "code for me",
        "implement it",
        "build it for me",
        "do the task",
        "complete the task",
        "make the project",
        "write the essay",
        "write my report",
        "generate code",
        "give me code",
        "solve it for me",
    ]
    return any(pattern in text for pattern in blocked_patterns)


def _extract_focus_topic(message: str | None, task: dict) -> str:
    text = (message or "").strip()
    lowered = text.lower()
    markers = ["about ", "for ", "of ", "on "]
    for marker in markers:
        if marker in lowered:
            start = lowered.rfind(marker) + len(marker)
            topic = text[start:].strip(" .?!")
            for stop in [" so ", " and i ", " i need ", " can you ", " please ", ","]:
                stop_index = topic.lower().find(stop)
                if stop_index > 0:
                    topic = topic[:stop_index].strip(" .?!")
            if topic:
                return topic[:120]

    task_description = (task.get("description") or "").strip()
    task_title = (task.get("title") or "").strip()
    return task_description[:120] or task_title or "the selected task"


def _build_task_specific_todos(task: dict, focus: str | None = None) -> list[str]:
    topic = _extract_focus_topic(focus, task)
    display_topic = topic
    for article in ("a ", "an ", "the "):
        if display_topic.lower().startswith(article):
            display_topic = display_topic[len(article):]
            break
    lower_topic = topic.lower()

    if any(word in lower_topic for word in ["architecture", "design", "module", "gateway", "payment"]):
        return [
            f"Define the responsibility and boundaries of the {display_topic}.",
            "List the main actors and data flow: user, frontend, backend, payment provider, database, and notification/error path.",
            "Sketch the core components: payment request API, provider adapter, transaction record, callback/webhook handler, and status checker.",
            "Decide the transaction states you need, such as pending, authorized, paid, failed, refunded, and cancelled.",
            "Write the required database fields for a transaction record, including amount, currency, provider reference, status, timestamps, and user/project link.",
            "Identify failure cases and security concerns: duplicate callbacks, invalid signatures, timeout, retry, idempotency, and sensitive data handling.",
            "Turn the architecture into 2-3 deliverables you can show: diagram, API list, and database/entity outline.",
        ]

    if any(word in lower_topic for word in ["ui", "screen", "page", "frontend", "form"]):
        return [
            f"Identify the user flow for {topic} from entry point to completion.",
            "List the fields, buttons, empty states, loading states, and error states needed on the screen.",
            "Define what data each UI action sends to the backend and what response it expects.",
            "Create the simplest layout first, then verify it works on desktop and mobile sizes.",
            "Add validation rules and user-facing error messages for missing or invalid input.",
            "Test the flow with success, failure, and retry scenarios.",
        ]

    if any(word in lower_topic for word in ["api", "backend", "database", "schema", "endpoint"]):
        return [
            f"Define the data model and ownership rules for {topic}.",
            "List the API endpoints needed, including method, path, request body, and response shape.",
            "Add validation rules for required fields, invalid values, and permission checks.",
            "Plan database reads/writes and how failed operations should be reported.",
            "Add tests or manual checks for success, not found, forbidden, and invalid input cases.",
            "Document what the frontend needs to call and what errors it should display.",
        ]

    return [
        f"Clarify the exact output expected for {topic}.",
        "Break the task into research, design, implementation, validation, and handoff steps.",
        "Identify the inputs you need before starting and any assumptions you must confirm.",
        "Complete the smallest useful piece first so you have visible progress.",
        "Check the result against the task description and note anything missing.",
        "Update your task notes with progress, blockers, and the next action.",
    ]


def _collect_member_context(project_id: str, user_id: str) -> dict:
    # Fetch project type and connectors
    project_res = db.table("projects").select("project_type, github_repo_url, drive_folder_url").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {}
    project_type = project.get("project_type", "software")
    connectors = normalize_project_connectors(project)
    
    use_github = bool(connectors.get("github"))
    use_drive = bool(connectors.get("drive"))
    
    user_res = db.table("users").select("id, name, github_username").eq("id", user_id).maybe_single().execute()
    user = user_res.data or {"name": "Member", "github_username": ""}

    membership_res = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    role = (membership_res.data or {}).get("role") or "member"

    task_rows = (
        db.table("tasks")
        .select("id, title, description, status, due_date")
        .eq("project_id", project_id)
        .eq("assigned_to", user_id)
        .execute()
    )
    tasks = task_rows.data or []
    open_tasks = [t for t in tasks if (t.get("status") or "").lower() != "done"]
    open_tasks.sort(key=lambda t: _parse_iso(t.get("due_date")) or datetime.max.replace(tzinfo=timezone.utc))

    conflicts_res = (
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
        snap_res = (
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
        snap_res = (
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
        snap_res = (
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

    # Get skill description from project_members
    skill_description = (membership_res.data or {}).get("skill_description") or ""
    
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


def _fetch_selected_task(project_id: str, user_id: str, task_id: str | None) -> dict:
    if not task_id:
        return {}

    task_res = (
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
        "task_chat": (
            "Goal: Act like a focused task assistant for the currently open task. "
            "First state a concise understanding of the task, then give a task-specific todo list, then give helpful advice. "
            "If the user asks for a plan, checklist, summary, advice, priorities, blockers, or clarification, answer fully. "
            "If the user asks you to write code, write the report, complete the task, or produce final deliverables for them, politely refuse and offer a plan instead."
        ),
        "task_steps": (
            "Goal: Give execution steps specifically for THIS user's selected task. "
            "Output exactly 5 numbered steps. Each step must include an action and expected output."
        ),
        "timeline_plan": (
            "Goal: Build a schedule for this user's selected task based on its due date and urgency. "
            "Output exactly 5 numbered timeline entries in order (what to do first, second, etc.). "
            "Include date guidance like 'today', 'tomorrow', or concrete date when possible."
        ),
        "status_summary": (
            "Goal: Summarize GitHub health and conflict feed for this user and this project. "
            "Output exactly 4 numbered bullets: 1) GitHub status, 2) Conflict status, 3) Main risk, 4) Next best action."
        ),
        "todo_list": (
            "Goal: Generate a practical todo checklist for the selected task and context. "
            "Output exactly 6 numbered todo items, each short and checkbox-ready."
        ),
    }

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
    todos = _build_task_specific_todos(task, focus_text)
    numbered_todos = "\n".join(f"{idx}. {todo}" for idx, todo in enumerate(todos[:7], start=1))

    if mode == "task_chat":
        if not task_title:
            return (
                "Open a task first, then ask me for a plan, checklist, summary, or advice. "
                "I can only help with the task currently in focus."
            )
        return (
            f"Summary\n"
            f"You are working on '{task_title}'. "
            f"From your message, the useful focus is: {_extract_focus_topic(focus_text, task)}. "
            f"The task brief says: {task_description or 'no detailed description was provided, so confirm the expected deliverable with the leader'}.\n\n"
            "Todo list\n"
            f"{numbered_todos}\n\n"
            "Advice\n"
            "Keep this as a design/planning task first. Produce a clear outline or diagram before implementation, then ask your leader to confirm the architecture direction."
        )

    if mode == "timeline_plan":
        if task_title:
            return (
                f"1. Today: Review '{task_title}' and confirm the exact outcome you need to deliver.\n"
                f"2. Today: Use the description to scope the work: {task_description or 'no description provided'}.\n"
                "3. Tomorrow: Complete the first concrete subtask and check it against the requirements.\n"
                "4. This week: Push progress in small increments and keep status updated.\n"
                "5. End of week: Verify the task is ready to close or identify the final blocker."
            )
        if not open_tasks:
            return (
                "1. Today: No assigned open tasks are in your queue.\n"
                "2. Today: Sync with your leader and pick one next task from backlog.\n"
                "3. Tomorrow: Confirm due dates and priorities before starting work.\n"
                "4. This week: Push at least one meaningful commit tied to your selected task.\n"
                "5. End of week: Review conflicts and update task status with evidence."
            )
        lines = []
        for idx, task in enumerate(open_tasks[:5], start=1):
            lines.append(f"{idx}. {_format_due(task.get('due_date'))}: Work on '{task.get('title') or 'Untitled task'}' and update status after progress.")
        while len(lines) < 5:
            lines.append(f"{len(lines)+1}. Today: Review remaining backlog and split large tasks into smaller deliverables.")
        return "\n".join(lines)

    if mode == "status_summary":
        return (
            f"1. GitHub status: You have {len(commits)} recent matching commit(s); project has {open_issues_count} open issue(s) and {open_pr_count} open PR(s).\n"
            f"2. Conflict status: {len(conflicts)} open conflict(s) currently involve you.\n"
            "3. Main risk: Open conflicts and unfinished tasks can cause deadline drift if not handled in order.\n"
            "4. Next best action: Resolve one blocker, then complete and update the highest-priority due task."
        )

    if mode == "todo_list":
        if task_title:
            return (
                f"1. Read '{task_title}' carefully and restate the expected deliverable in your own words.\n"
                f"2. Break '{task_title}' into 3 concrete subtasks using the description as your scope guide.\n"
                "3. Implement the first subtask and verify the result against the task description.\n"
                "4. Add or update validation so the work matches the task requirements.\n"
                "5. Commit and push progress with a message that names the task.\n"
                "6. Update the task status and leave a short note about blockers or next steps."
            )
        if not open_tasks:
            return (
                "1. Confirm the exact deliverable with your leader.\n"
                "2. Define acceptance criteria for the deliverable.\n"
                "3. Create implementation subtasks with clear owners.\n"
                "4. Implement the first subtask and validate output.\n"
                "5. Commit and push your progress with a clear message.\n"
                "6. Update task status and leave a short progress note."
            )
        primary_title = open_tasks[0].get("title") or "current task"
        return (
            f"1. Break '{primary_title}' into 3 concrete subtasks.\n"
            "2. Implement the first subtask and verify the result.\n"
            "3. Add/update tests or validation for the changed behavior.\n"
            "4. Commit and push code with a task-specific message.\n"
            "5. Resolve blockers or conflicts that affect completion.\n"
            "6. Update status and post a brief end-of-session summary."
        )

    if not open_tasks:
        return (
            "1. Review backlog with your leader and get one concrete task assigned today.\n"
            "2. Align due dates and acceptance criteria before implementation starts.\n"
            "3. Push at least one commit linked to the selected task and update progress status.\n"
            "4. Check open conflicts and clear blockers that could delay execution.\n"
            "5. Post an end-of-day update with what was done and what remains."
        )

    lines = [
        f"{idx}. {todo}" for idx, todo in enumerate(todos[:6], start=1)
    ]
    return "\n".join(lines)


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
    
    context = _collect_member_context(project_id, user_id)
    context["memory_context"] = memory_context
    
    if not context.get("tasks"):
        yield "You have no assigned tasks in this project. Ask your leader to assign tasks to you."
        return

    selected_task = _fetch_selected_task(project_id, user_id, task_id)
    if selected_task:
        context["task"] = selected_task
    elif task_title or task_description or task_status or task_due_date:
        context["task"] = {
            "title": task_title,
            "description": task_description,
            "status": task_status,
            "due_date": task_due_date,
        }

    if selected_mode == "task_chat" and _is_off_scope_request(focus):
        refusal = (
            "I can't do that for you. I can help you understand this task, break it into a todo list, "
            "make a plan, identify blockers, or suggest how to approach it step by step."
        )
        yield refusal
        return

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

        # If it was a quota error, try once with lite model before falling back to text
        if is_quota_error(exc):
            fallback_model = get_fallback_model(PRO_MODEL)
            log.info(f"Retrying with {fallback_model} due to quota error")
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
                log.warning(f"Fallback to {fallback_model} also failed: {inner_exc}")

        fallback_text = _build_fallback(selected_mode, context, focus)

        chunk_size = 15
        for i in range(0, len(fallback_text), chunk_size):
            yield fallback_text[i:i+chunk_size]
            await asyncio.sleep(0.05)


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
