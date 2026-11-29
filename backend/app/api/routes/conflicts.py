"""conflicts.py — FastAPI routes for structured conflict resolution."""

from __future__ import annotations

import json
import logging
import os
import uuid
import asyncio
from datetime import datetime, timezone
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.agents.conflict import analyze_conflict
from app.core.auth import get_current_user

from app.core.memory import update_realtime_event
from app.core.notifications import send_notification, send_notification_to_leader
from app.core.database import get_db

router = APIRouter()

# Member-to-member conflicts are interpersonal disputes between two teammates.
# AI mediation is intentionally NOT generated for this type — these need direct
# human judgment from the project leader, not an automated suggestion. AI
# analysis is only generated for task_conflict (process/blocker-style issues).
AI_INELIGIBLE_CONFLICT_TYPES = {"member_conflict"}


def _ai_not_applicable_payload(conflict_id: str) -> dict[str, Any]:
    return {
        "conflict_id": conflict_id,
        "neutral_summary": (
            "AI-generated suggestions are not produced for member-to-member conflicts. "
            "These involve interpersonal dynamics between teammates and call for direct "
            "judgment from the project leader rather than automated mediation."
        ),
        "suggestions": [],
        "not_applicable": True,
        "generated_at": _utc_now_iso(),
    }
# Read frontend URL from env so deployments using a different Vercel account can set it without code changes
DEFAULT_FRONTEND_URL = os.environ.get("FRONTEND_URL", "https://nexusconnect-project-management.vercel.app")


class RaiseConflictRequest(BaseModel):
    project_id: str
    raised_by: str
    type: Literal['task_conflict', 'member_conflict']
    against: Optional[str] = None
    task_id: Optional[str] = None
    description: str = Field(min_length=10, max_length=2000)
    severity: str = Field(pattern="^(minor|serious)$")


class ConflictActionRequest(BaseModel):
    action_type: str
    leader_id: str
    status: Literal['open', 'in_discussion', 'resolved'] = 'open'
    note: Optional[str] = None
    ai_suggestion_used: bool = False
    params: dict[str, Any] = Field(default_factory=dict)


class ConflictMessageRequest(BaseModel):
    sender_id: str
    message: str
    title: Optional[str] = None
    kind: Literal['message', 'resolution', 'accept', 'send_back'] = 'message'


def _first_row(result) -> dict | None:
    return result.data[0] if result.data else None


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _format_conflict_date(value: str | None) -> str:
    if not value:
        return ""
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).strftime("%b %Y")
    except ValueError:
        return ""


def _build_conflict_labels(conflict: dict, sequence_number: int | None = None) -> dict[str, str]:
    created_label = _format_conflict_date(conflict.get("created_at"))
    number_label = f"{sequence_number}" if sequence_number is not None else ""
    title = f"Conflict {number_label} {created_label}".strip()
    ticket = f"CF-{number_label.zfill(3)}" if number_label else f"CF-{str(conflict.get('id', ''))[:8].upper()}"
    return {
        "title": title or "Conflict",
        "ticket_number": ticket,
        "created_label": created_label,
    }


async def _get_conflict_sequence_number(project_id: str, db, conflict_id: Optional[str] = None) -> int:
    result = (
        await db.table("conflicts")
        .select("id, created_at")
        .eq("project_id", project_id)
        .order("created_at", desc=False)
        .order("id", desc=False)
        .execute()
    )
    rows = result.data or []
    if conflict_id:
        for index, row in enumerate(rows, start=1):
            if row.get("id") == conflict_id:
                return index
    return len(rows) if rows else 1


async def _get_project(project_id: str, db) -> dict:
    result = (
        await db.table("projects")
        .select("id, name, leader_id")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


async def _ensure_project_members(project_id: str, user_ids: list[str | None], db) -> None:
    expected_user_ids = {user_id for user_id in user_ids if user_id}
    if not expected_user_ids:
        return

    result = await (
        db.table("project_members")
        .select("user_id")
        .eq("project_id", project_id)
        .in_("user_id", list(expected_user_ids))
        .execute()
    )
    member_ids = {row.get("user_id") for row in result.data or []}
    if member_ids != expected_user_ids:
        raise HTTPException(
            status_code=400,
            detail="Conflict participants must be members of the selected project",
        )


async def _ensure_project_task(project_id: str, task_id: str, db) -> None:
    result = await (
        db.table("tasks")
        .select("id, project_id")
        .eq("id", task_id)
        .maybe_single()
        .execute()
    )
    task = result.data or {}
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.get("project_id") != project_id:
        raise HTTPException(
            status_code=400,
            detail="The task must belong to the conflict's project",
        )


async def _get_conflict(conflict_id: str, db) -> dict:
    result = (
        await db.table("conflicts")
        .select("*")
        .eq("id", conflict_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


async def _get_users(user_ids: list[str], db) -> dict[str, dict]:
    unique_ids = [user_id for user_id in dict.fromkeys(user_ids) if user_id]
    if not unique_ids:
        return {}

    result = (
        await db.table("users")
        .select("id, name, avatar_url, email, github_username")
        .in_("id", unique_ids)
        .execute()
    )
    return {row["id"]: row for row in (result.data or [])}


async def _get_tasks(task_ids: list[str], db) -> dict[str, dict]:
    unique_ids = [task_id for task_id in dict.fromkeys(task_ids) if task_id]
    if not unique_ids:
        return {}

    result = (
        await db.table("tasks")
        .select("id, project_id, assigned_to, title, description, status, due_date, created_at")
        .in_("id", unique_ids)
        .execute()
    )
    task_rows = result.data or []
    assignee_users = await _get_users([row.get("assigned_to") for row in task_rows if row.get("assigned_to")], db)

    return {
        row["id"]: {
            **row,
            "users": assignee_users.get(row.get("assigned_to")),
        }
        for row in task_rows
    }


async def _build_conflict_thread_context(conflict_id: str, db) -> dict[str, list[dict]]:
    messages_result = (
        await db.table("conflict_messages")
        .select("id, sender_id, message, created_at")
        .eq("conflict_id", conflict_id)
        .order("created_at", desc=False)
        .execute()
    )
    logs_result = (
        await db.table("conflict_log")
        .select("id, action_taken, action_by, note, created_at")
        .eq("conflict_id", conflict_id)
        .order("created_at", desc=False)
        .execute()
    )

    sender_ids = [row.get("sender_id") for row in (messages_result.data or []) if row.get("sender_id")]
    action_ids = [row.get("action_by") for row in (logs_result.data or []) if row.get("action_by")]
    users = await _get_users(sender_ids + action_ids, db)

    return {
        "messages": [
            {
                **row,
                "sender": users.get(row.get("sender_id")),
            }
            for row in (messages_result.data or [])
        ],
        "audit_log": [
            {
                **row,
                "action_by_user": users.get(row.get("action_by")),
            }
            for row in (logs_result.data or [])
        ],
    }


def _parse_conflict_message_payload(message: str) -> dict[str, str]:
    try:
        payload = json.loads(message)
        if isinstance(payload, dict):
            return {
                "kind": str(payload.get("kind") or "message"),
                "title": str(payload.get("title") or "").strip(),
                "body": str(payload.get("body") or "").strip(),
            }
    except Exception:
        pass
    return {"kind": "message", "title": "", "body": message}


def _parse_resolution_payload(message: str) -> dict[str, str]:
    try:
        payload = json.loads(message)
        if isinstance(payload, dict):
            return {
                "title": str(payload.get("title") or "").strip(),
                "body": str(payload.get("body") or "").strip(),
            }
    except Exception:
        pass
    return {"title": "", "body": message}


async def _get_latest_ai_outputs(project_id: str, db) -> dict[str, dict]:
    # Fetch both legacy `conflict_suggestion` rows and summary-style AI outputs
    # (some deployments restrict allowed `type` values in the DB). This
    # ensures we can find AI outputs created under either type.
    result = (
        await db.table("ai_outputs")
        .select("id, content, created_at, type")
        .eq("project_id", project_id)
        .in_("type", ["conflict_suggestion"]) 
        .order("created_at", desc=True)
        .execute()
    )

    latest: dict[str, dict] = {}
    for row in result.data or []:
        content = row.get("content") or {}
        conflict_id = content.get("conflict_id")
        if conflict_id and conflict_id not in latest:
            latest[conflict_id] = row
    return latest


async def _enrich_conflict(conflict: dict, users: dict[str, dict], tasks: dict[str, dict], ai_outputs: dict[str, dict], db) -> dict:
    latest_ai_output = ai_outputs.get(conflict["id"])
    sequence_number = await _get_conflict_sequence_number(conflict.get("project_id"), db, conflict.get("id"))
    labels = _build_conflict_labels(conflict, sequence_number)
    return {
        **conflict,
        "raised_by_user": users.get(conflict.get("raised_by")),
        "against_user": users.get(conflict.get("against")),
        "task": tasks.get(conflict.get("task_id")),
        "latest_ai_output": latest_ai_output,
        **labels,
    }


def _sort_conflicts(rows: list[dict]) -> list[dict]:
    status_weight = {"open": 0, "in_discussion": 1, "resolved": 2}
    severity_weight = {"serious": 0, "minor": 1}

    def _created_at_value(row: dict) -> float:
        created_at = row.get("created_at")
        if not created_at:
          return 0.0
        try:
            return datetime.fromisoformat(str(created_at).replace("Z", "+00:00")).timestamp()
        except ValueError:
            return 0.0

    return sorted(
        rows,
        key=lambda row: (
            status_weight.get(row.get("status"), 99),
            severity_weight.get(row.get("severity"), 99),
            -_created_at_value(row),
        ),
    )


async def _get_project_context(project_id: str, db) -> dict:
    tasks_result = (
        await db.table("tasks")
        .select("id, title, assigned_to, status, due_date")
        .eq("project_id", project_id)
        .execute()
    )
    tasks = tasks_result.data or []

    members_result = (
        await db.table("project_members")
        .select("user_id, role, users(id, name, avatar_url)")
        .eq("project_id", project_id)
        .execute()
    )
    members = members_result.data or []

    open_conflicts_result = (
        await db.table("conflicts")
        .select("id")
        .eq("project_id", project_id)
        .neq("status", "resolved")
        .execute()
    )

    task_by_assignee: dict[str, list[dict]] = {}
    for task in tasks:
        assignee = task.get("assigned_to")
        if not assignee:
            continue
        task_by_assignee.setdefault(assignee, []).append(task)

    member_workloads = []
    for member in members:
        user = member.get("users") or {}
        user_id = member.get("user_id")
        workload_tasks = task_by_assignee.get(user_id, [])
        member_workloads.append(
            {
                "user_id": user_id,
                "name": user.get("name"),
                "role": member.get("role"),
                "open_tasks": len([task for task in workload_tasks if task.get("status") != "done"]),
                "tasks": [task.get("title") for task in workload_tasks[:5]],
            }
        )

    recent_bottlenecks_result = (
        await db.table("ai_outputs")
        .select("content, created_at")
        .eq("project_id", project_id)
        .eq("type", "bottleneck")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    recent_bottlenecks = []
    if recent_bottlenecks_result.data:
        content = recent_bottlenecks_result.data[0].get("content")
        if isinstance(content, list):
            recent_bottlenecks = content
        elif isinstance(content, dict):
            recent_bottlenecks = [content]

    return {
        "tasks": tasks,
        "member_workloads": member_workloads,
        "recent_bottlenecks": recent_bottlenecks,
        "open_conflicts_count": len(open_conflicts_result.data or []),
    }


async def _regenerate_conflict_ai(conflict_id: str, db) -> dict[str, Any]:
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    if conflict.get("type") in AI_INELIGIBLE_CONFLICT_TYPES:
        return _ai_not_applicable_payload(conflict_id)

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    users = await _get_users([conflict.get("raised_by"), conflict.get("against"), project.get("leader_id")], db)
    tasks = await _get_tasks([conflict.get("task_id")] if conflict.get("task_id") else [], db)
    project_context = await _get_project_context(conflict.get("project_id"), db)
    thread_context = await _build_conflict_thread_context(conflict_id, db)

    conflict_for_ai = {
        **conflict,
        "raised_by_name": (users.get(conflict.get("raised_by")) or {}).get("name", "Unknown"),
        "against_name": (users.get(conflict.get("against")) or {}).get("name", "N/A"),
        "task_title": (tasks.get(conflict.get("task_id")) or {}).get("title", "N/A"),
    }

    try:
        ai_result = await analyze_conflict(conflict_for_ai, project_context, thread_context)
        ai_output_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": ai_result.get("neutral_summary", ""),
            "suggestions": ai_result.get("suggestions", []),
            "generated_at": _utc_now_iso(),
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger = logging.getLogger(__name__) if __name__ else __import__('logging').getLogger(__name__)
        import traceback
        logger.error("CONFLICT AI FAILED: %s\n%s", exc, traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(exc)}")

    ai_insert = (
        await db.table("ai_outputs")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "project_id": conflict.get("project_id"),
                "type": "conflict_suggestion",
                "content": ai_output_payload,
            }
        )
        .execute()
    )
    if not ai_insert.data:
        raise HTTPException(status_code=500, detail="Failed to store AI conflict suggestion")

    return ai_output_payload


@router.post("/raise")
async def raise_conflict(body: RaiseConflictRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    project = await _get_project(body.project_id, db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Verify user is a member of the project
    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", body.project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    if body.raised_by != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only raise conflicts as yourself")

    await _ensure_project_members(
        body.project_id,
        [body.raised_by, body.against],
        db,
    )
    if body.task_id:
        await _ensure_project_task(body.project_id, body.task_id, db)

    conflict_id = str(uuid.uuid4())
    insert_result = (
        await db.table("conflicts")
        .insert(
            {
                "id": conflict_id,
                "project_id": body.project_id,
                "raised_by": body.raised_by,
                "against": body.against,
                "task_id": body.task_id,
                "type": body.type,
                "description": body.description,
                "severity": body.severity,
                "status": "open",
            }
        )
        .execute()
    )
    if not insert_result.data:
        raise HTTPException(status_code=500, detail="Failed to raise conflict")

    conflict = insert_result.data[0]
    sequence_number = await _get_conflict_sequence_number(body.project_id, db, conflict_id)
    labels = _build_conflict_labels(conflict, sequence_number)

    creation_log_result = (
        await db.table("conflict_log")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "action_taken": "Conflict Created",
                "action_by": body.raised_by,
                "note": body.description,
                "ai_suggestion_used": False,
            }
        )
        .execute()
    )
    if not creation_log_result.data:
        raise HTTPException(status_code=500, detail="Failed to create conflict audit entry")

    users = await _get_users([body.raised_by, body.against, project.get("leader_id")], db)
    tasks = await _get_tasks([body.task_id] if body.task_id else [], db)

    if body.type in AI_INELIGIBLE_CONFLICT_TYPES:
        ai_suggestion_payload = _ai_not_applicable_payload(conflict_id)
    else:
        conflict_for_ai = {
            **conflict,
            "raised_by_name": (users.get(body.raised_by) or {}).get("name", "Unknown"),
            "against_name": (users.get(body.against) or {}).get("name", "N/A"),
            "task_title": (tasks.get(body.task_id) or {}).get("title", "N/A"),
        }

        project_context = await _get_project_context(body.project_id, db)

        # Start background AI analysis - fire and forget so the endpoint returns quickly
        task = asyncio.create_task(_run_and_store_conflict_ai(
            conflict_id=conflict_id,
            conflict_for_ai=conflict_for_ai,
            project_context=project_context,
            project_id=body.project_id,
            db=db,
        ))
        # Add done callback to capture exceptions in background task
        def _handle_task_exception(t):
            try:
                t.result()
            except Exception as exc:
                logger = logging.getLogger(__name__)
                import traceback
                logger.error("CONFLICT AI BACKGROUND TASK FAILED: %s\n%s", exc, traceback.format_exc())
        task.add_done_callback(_handle_task_exception)

        ai_suggestion_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": "AI analysis is being generated...",
            "suggestions": [],
            "generated_at": _utc_now_iso(),
            "pending": True,
        }

    leader = users.get(project.get("leader_id")) or {}
    raiser_name = (users.get(body.raised_by) or {}).get("name", "Unknown")
    asyncio.create_task(send_notification_to_leader(
        project_id=body.project_id,
        type="conflict_raised",
        title=f"New conflict raised: {body.type}",
        message=f"Raised by {raiser_name}. Severity: {body.severity}",
        link=f"/project/{body.project_id}/leader/conflicts",
    ))
    if body.against:
        asyncio.create_task(send_notification(
            user_id=body.against,
            type="conflict_raised",
            title="A conflict has been raised involving you",
            message="Please check the conflicts page",
            project_id=body.project_id,
            link=f"/project/{body.project_id}/team/conflicts",
        ))



    asyncio.create_task(update_realtime_event(
        project_id=body.project_id,
        event={
            "type": "conflict_raised",
            "data": { "conflict_id": conflict_id, "against": body.against },
            "triggered_by": current_user.get('email', 'User'),
            "timestamp": _utc_now_iso()
        }
    ))

    return {
        "conflict": {
            **conflict,
            **labels,
        },
        "ai_suggestion": ai_suggestion_payload,
    }


@router.get("/detail/{conflict_id}")
async def get_conflict_detail(
    conflict_id: str,
    user_id: Optional[str] = Query(default=None, description="Deprecated; user is read from the auth token"),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    user_id = current_user["user_id"]
    if user_id != project.get("leader_id") and user_id not in {conflict.get("raised_by"), conflict.get("against")}:
        raise HTTPException(status_code=403, detail="You do not have access to this conflict")

    users = await _get_users(
        [
            conflict.get("raised_by"),
            conflict.get("against"),
            project.get("leader_id"),
        ],
        db,
    )
    tasks = await _get_tasks([conflict.get("task_id")] if conflict.get("task_id") else [], db)

    ai_result = (
        await db.table("ai_outputs")
        .select("id, content, created_at, type")
        .eq("project_id", conflict.get("project_id"))
        .in_("type", ["conflict_suggestion"])
        .order("created_at", desc=True)
        .execute()
    )
    ai_suggestion = None
    for row in ai_result.data or []:
        content = row.get("content") or {}
        if content.get("conflict_id") == conflict_id:
            ai_suggestion = content
            break

    logs_result = (
        await db.table("conflict_log")
        .select("*")
        .eq("conflict_id", conflict_id)
        .order("created_at", desc=False)
        .execute()
    )
    logs = []
    for row in logs_result.data or []:
        logs.append(
            {
                **row,
                "action_by_user": users.get(row.get("action_by")),
            }
        )
    if not logs or logs[0].get("action_taken") != "Conflict Created":
        logs.insert(
            0,
            {
                "id": f"synthetic-{conflict_id}-created",
                "conflict_id": conflict_id,
                "action_taken": "Conflict Created",
                "action_by": conflict.get("raised_by"),
                "action_by_user": users.get(conflict.get("raised_by")),
                "note": conflict.get("description"),
                "ai_suggestion_used": False,
                "created_at": conflict.get("created_at"),
            },
        )

    messages_result = (
        await db.table("conflict_messages")
        .select("*")
        .eq("conflict_id", conflict_id)
        .order("created_at", desc=False)
        .execute()
    )
    message_sender_ids = [row.get("sender_id") for row in (messages_result.data or [])]
    message_users = await _get_users(message_sender_ids + [conflict.get("raised_by"), project.get("leader_id")], db)
    messages = []
    for row in messages_result.data or []:
        parsed = _parse_conflict_message_payload(row.get("message") or "")
        messages.append(
            {
                **row,
                "kind": parsed.get("kind") or "message",
                "resolution_title": parsed.get("title") or None,
                "resolution_body": parsed.get("body") or row.get("message"),
                "sender": message_users.get(row.get("sender_id")),
            }
        )

    return {
        "conflict": {
            **conflict,
            "raised_by_user": users.get(conflict.get("raised_by")),
            "against_user": users.get(conflict.get("against")),
            "task": tasks.get(conflict.get("task_id")),
            **_build_conflict_labels(conflict, await _get_conflict_sequence_number(conflict.get("project_id"), db, conflict_id)),
        },
        "ai_suggestion": ai_suggestion,
        "audit_log": logs,
        "messages": messages,
    }


@router.get("/{project_id}")
async def list_conflicts(
    project_id: str,
    user_id: Optional[str] = Query(default=None, description="Deprecated; user is read from the auth token"),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    project = await _get_project(project_id, db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    result = (
        await db.table("conflicts")
        .select("*")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = result.data or []

    user_id = current_user["user_id"]
    if user_id != project.get("leader_id"):
        rows = [row for row in rows if row.get("raised_by") == user_id or row.get("against") == user_id]

    users = await _get_users(
        [
            *(row.get("raised_by") for row in rows),
            *(row.get("against") for row in rows),
            project.get("leader_id"),
        ],
        db,
    )
    tasks = await _get_tasks([row.get("task_id") for row in rows if row.get("task_id")], db)
    ai_outputs = await _get_latest_ai_outputs(project_id, db)

    conflicts = _sort_conflicts([
        await _enrich_conflict(row, users, tasks, ai_outputs, db)
        for row in rows
    ])

    return conflicts


@router.patch("/{conflict_id}/action")
async def take_conflict_action(conflict_id: str, body: ConflictActionRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user["user_id"] != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can take conflict actions")

    action_type = body.action_type
    task_id = body.params.get("task_id") or conflict.get("task_id")
    task_updates: dict[str, Any] = {}

    if action_type == "task_reassigned":
        new_assigned_to = body.params.get("new_assigned_to") or body.params.get("assigned_to")
        if not task_id or not new_assigned_to:
            raise HTTPException(status_code=400, detail="task_reassigned requires task_id and new_assigned_to")
        await _ensure_project_task(conflict["project_id"], task_id, db)
        await _ensure_project_members(conflict["project_id"], [new_assigned_to], db)
        task_updates["assigned_to"] = new_assigned_to

    elif action_type == "deadline_extended":
        new_due_date = body.params.get("due_date") or body.params.get("new_due_date")
        if not task_id or not new_due_date:
            raise HTTPException(status_code=400, detail="deadline_extended requires task_id and due_date")
        await _ensure_project_task(conflict["project_id"], task_id, db)
        task_updates["due_date"] = new_due_date

    if task_updates and task_id:
        task_result = await db.table("tasks").update(task_updates).eq("id", task_id).execute()
        if not task_result.data:
            raise HTTPException(status_code=404, detail="Task not found for conflict action")

    if action_type == "resolved":
        conflict_updates = {"status": "resolved"}
    elif action_type in {"task_reassigned", "deadline_extended", "escalated", "flagged"}:
        conflict_updates = {"status": "in_discussion"}
    else:
        conflict_updates = {}

    if conflict_updates:
        await db.table("conflicts").update(conflict_updates).eq("id", conflict_id).execute()

    if action_type == "resolved":
        for user_id in {conflict.get("raised_by"), conflict.get("against")}:
            if user_id:
                asyncio.create_task(send_notification(
                    user_id=user_id,
                    type="conflict_resolved",
                    title="Your conflict has been resolved",
                    project_id=conflict.get("project_id"),
                    link=f"/project/{conflict.get('project_id')}/team/conflicts",
                ))
        asyncio.create_task(update_realtime_event(
            project_id=conflict.get('project_id'),
            event={
                "type": "conflict_resolved",
                "data": { "conflict_id": conflict_id },
                "triggered_by": current_user.get('email', 'User'),
                "timestamp": _utc_now_iso()
            }
        ))

    log_result = (
        await db.table("conflict_log")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "action_taken": action_type,
                "action_by": current_user["user_id"],
                "note": body.note,
                "ai_suggestion_used": body.ai_suggestion_used,
            }
        )
        .execute()
    )
    if not log_result.data:
        raise HTTPException(status_code=500, detail="Failed to create conflict log entry")

    updated_conflict = await _get_conflict(conflict_id, db)
    users = await _get_users([
        updated_conflict.get("raised_by"),
        updated_conflict.get("against"),
        project.get("leader_id"),
    ], db)
    tasks = await _get_tasks([updated_conflict.get("task_id")] if updated_conflict.get("task_id") else [], db)

    return {
        "conflict": {
            **updated_conflict,
            "raised_by_user": users.get(updated_conflict.get("raised_by")),
            "against_user": users.get(updated_conflict.get("against")),
            "task": tasks.get(updated_conflict.get("task_id")),
            **_build_conflict_labels(updated_conflict, await _get_conflict_sequence_number(updated_conflict.get("project_id"), db, conflict_id)),
        }
    }


@router.delete("/{conflict_id}/log/{log_id}")
async def delete_conflict_log(conflict_id: str, log_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user["user_id"] != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can edit the audit trail")

    entry_result = (
        await db.table("conflict_log")
        .select("id, action_taken")
        .eq("id", log_id)
        .eq("conflict_id", conflict_id)
        .maybe_single()
        .execute()
    )
    entry = entry_result.data or {}
    if entry.get("action_taken") == "Conflict Created":
        raise HTTPException(status_code=400, detail="Cannot delete the Conflict Created audit entry")

    delete_result = (
        await db.table("conflict_log")
        .delete()
        .eq("id", log_id)
        .eq("conflict_id", conflict_id)
        .execute()
    )
    if not delete_result.data:
        raise HTTPException(status_code=404, detail="Audit trail entry not found")

    return {"deleted": True, "id": log_id}


@router.post("/{conflict_id}/regenerate")
async def regenerate_conflict_ai(conflict_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    user_id = current_user["user_id"]
    if user_id != project.get("leader_id") and user_id not in {conflict.get("raised_by"), conflict.get("against")}:
        raise HTTPException(status_code=403, detail="You do not have access to this conflict")

    ai_output = await _regenerate_conflict_ai(conflict_id, db)
    return {"ai_suggestion": ai_output}


@router.post("/{conflict_id}/message")
async def send_conflict_message(conflict_id: str, body: ConflictMessageRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    conflict = await _get_conflict(conflict_id, db)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = await _get_project(conflict.get("project_id"), db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    allowed_senders = {project.get("leader_id"), conflict.get("raised_by")}
    if body.sender_id != current_user["user_id"] or body.sender_id not in allowed_senders:
        raise HTTPException(status_code=403, detail="Only the leader and conflict raiser can send messages")

    if body.kind == "resolution" and body.sender_id != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can send resolutions")
    if body.kind in {"accept", "send_back"} and body.sender_id != conflict.get("raised_by"):
        raise HTTPException(status_code=403, detail="Only the conflict raiser can accept or send back a resolution")

    stored_message = body.message
    if body.kind in {"resolution", "accept", "send_back"}:
        payload: dict[str, Any] = {
            "kind": body.kind,
            "body": body.message,
        }
        if body.kind == "resolution":
            payload["title"] = (body.title or "Resolution").strip()
        stored_message = json.dumps(payload)

    message_result = (
        await db.table("conflict_messages")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "sender_id": body.sender_id,
                "message": stored_message,
            }
        )
        .execute()
    )
    if not message_result.data:
        raise HTTPException(status_code=500, detail="Failed to store conflict message")

    action_taken = {
        "resolution": "Resolution Proposed",
        "accept": "Resolution Accepted",
        "send_back": "Resolution Sent Back",
    }.get(body.kind, "Conflict Message Sent")

    log_result = (
        await db.table("conflict_log")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "action_taken": action_taken,
                "action_by": body.sender_id,
                "note": body.title or body.message,
                "ai_suggestion_used": False,
            }
        )
        .execute()
    )
    if not log_result.data:
        raise HTTPException(status_code=500, detail="Failed to store conflict log entry")

    if body.kind in {"resolution", "accept", "send_back"} and conflict.get("status") == "open":
        await db.table("conflicts").update({"status": "in_discussion"}).eq("id", conflict_id).execute()

    # Smart AI regeneration: only on meaningful events, not every chat message.
    # Triggers: resolution proposed, resolution sent_back, or every 3rd plain message.
    # Member-to-member conflicts never regenerate AI suggestions (see AI_INELIGIBLE_CONFLICT_TYPES).
    MEANINGFUL_KINDS = {"resolution", "send_back"}
    ai_suggestion = None
    should_regenerate = (
        conflict.get("type") not in AI_INELIGIBLE_CONFLICT_TYPES
        and body.kind in MEANINGFUL_KINDS
    )

    if not should_regenerate and body.kind == "message" and conflict.get("type") not in AI_INELIGIBLE_CONFLICT_TYPES:
        last_ai = (
            await db.table("ai_outputs")
            .select("created_at")
            .eq("content->>conflict_id", conflict_id)
            .order("created_at", desc=True)
            .limit(1)
            .maybe_single()
            .execute()
        ).data
        if last_ai:
            msgs_since = (
                await db.table("conflict_messages")
                .select("id", count="exact")
                .eq("conflict_id", conflict_id)
                .gt("created_at", last_ai["created_at"])
                .execute()
            ).count or 0
            should_regenerate = msgs_since >= 3
        else:
            should_regenerate = True

    if should_regenerate:
        ai_suggestion = await _regenerate_conflict_ai(conflict_id, db)

    sender = (await _get_users([body.sender_id], db)).get(body.sender_id)
    recipients = {project.get("leader_id"), conflict.get("raised_by")}
    if conflict.get("against"):
        recipients.add(conflict.get("against"))
    recipients.discard(body.sender_id)
    labels = _build_conflict_labels(
        conflict,
        await _get_conflict_sequence_number(conflict.get("project_id"), db, conflict_id),
    )
    sender_name = (sender or {}).get("name") or (sender or {}).get("email") or "Unknown"
    for recipient_id in recipients:
        if recipient_id:
            asyncio.create_task(send_notification(
                user_id=recipient_id,
                type="conflict_message",
                title=f"New message in conflict {labels.get('ticket_number')}",
                message=f"From {sender_name}",
                project_id=conflict.get("project_id"),
                link=f"/project/{conflict.get('project_id')}/leader/conflicts/{conflict_id}",
            ))

    return {
        "id": message_result.data[0]["id"],
        "conflict_id": conflict_id,
        "sender_id": body.sender_id,
        "message": body.message,
        "title": body.title,
        "kind": body.kind,
        "created_at": message_result.data[0].get("created_at") or _utc_now_iso(),
        "sender": sender,
        "ai_suggestion": ai_suggestion,
    }


async def _run_and_store_conflict_ai(conflict_id: str, conflict_for_ai: dict, project_context: dict, project_id: str, db) -> None:
    """Background task: run AI conflict analysis and store result."""
    if conflict_for_ai.get("type") in AI_INELIGIBLE_CONFLICT_TYPES:
        # Backstop only — the /raise endpoint already avoids scheduling this task
        # for member_conflict, so this should not normally be reached.
        return
    try:
        ai_result = await analyze_conflict(conflict_for_ai, project_context, {"messages": [], "audit_log": []})
        ai_output_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": ai_result.get("neutral_summary", ""),
            "suggestions": ai_result.get("suggestions", []),
            "generated_at": _utc_now_iso(),
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger = logging.getLogger(__name__) if __name__ else __import__('logging').getLogger(__name__)
        import traceback
        logger.error("CONFLICT AI FAILED: %s\n%s", exc, traceback.format_exc())
        ai_output_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": "A conflict was raised and is awaiting leader review.",
            "suggestions": [
                {"action": "Review the report with both parties", "rationale": "Confirms the details before changing work assignments.", "impact": "Creates a clear shared understanding of the issue."},
                {"action": "Adjust the task plan or workload", "rationale": "Reduces immediate pressure and can remove the source of tension.", "impact": "Updates responsibilities or timing for the affected work."},
                {"action": "Escalate for further review", "rationale": "Provides a path forward when the issue needs additional oversight.", "impact": "Moves the conflict into a formal follow-up process."},
            ],
            "generated_at": _utc_now_iso(),
            "error": str(exc),
        }

    try:
        await (
            db.table("ai_outputs").insert({
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "type": "conflict_suggestion",
                "content": ai_output_payload,
            })
            .execute()
        )
    except Exception as db_exc:
        logger = logging.getLogger(__name__) if __name__ else __import__('logging').getLogger(__name__)
        logger.warning("Failed to save conflict AI output for %s: %s", conflict_id, db_exc)