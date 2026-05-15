"""conflicts.py — FastAPI routes for structured conflict resolution."""

from __future__ import annotations

import base64
import os
import uuid
from datetime import datetime, timezone
from email.mime.text import MIMEText
from typing import Any, Optional

import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.agents.conflict import analyze_conflict
from app.core.supabase import db

router = APIRouter()


class RaiseConflictRequest(BaseModel):
    project_id: str
    raised_by: str
    type: str = Field(pattern="^(task_conflict|member_conflict)$")
    against: Optional[str] = None
    task_id: Optional[str] = None
    description: str
    severity: str = Field(pattern="^(minor|serious)$")


class ConflictActionRequest(BaseModel):
    action_type: str
    leader_id: str
    note: Optional[str] = None
    ai_suggestion_used: bool = False
    params: dict[str, Any] = Field(default_factory=dict)


class ConflictMessageRequest(BaseModel):
    sender_id: str
    message: str


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _get_gmail_access_token() -> str:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": os.environ["GOOGLE_CLIENT_ID"],
                "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
                "refresh_token": os.environ["GOOGLE_REFRESH_TOKEN"],
                "grant_type": "refresh_token",
            },
        )
    if response.status_code != 200:
        raise RuntimeError(f"OAuth token refresh failed: {response.text}")
    return response.json()["access_token"]


def _build_raw_message(to_email: str, subject: str, body: str) -> str:
    message = MIMEText(body, "plain")
    message["To"] = to_email
    message["Subject"] = subject
    message["From"] = "me"
    return base64.urlsafe_b64encode(message.as_bytes()).decode()


async def _send_leader_notification(to_email: str, subject: str, body: str) -> None:
    try:
        access_token = await _get_gmail_access_token()
        raw = _build_raw_message(to_email, subject, body)

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"raw": raw},
            )

        if response.status_code not in (200, 201):
            print(f"[Gmail] Conflict notification failed ({response.status_code}): {response.text}")
    except Exception as exc:
        print(f"[Gmail] Conflict notification skipped — {exc}")


def _get_project(project_id: str) -> dict:
    result = (
        db.table("projects")
        .select("id, name, leader_id")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


def _get_conflict(conflict_id: str) -> dict:
    result = (
        db.table("conflicts")
        .select("*")
        .eq("id", conflict_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


def _get_users(user_ids: list[str]) -> dict[str, dict]:
    unique_ids = [user_id for user_id in dict.fromkeys(user_ids) if user_id]
    if not unique_ids:
        return {}

    result = (
        db.table("users")
        .select("id, name, avatar_url, email, github_username")
        .in_("id", unique_ids)
        .execute()
    )
    return {row["id"]: row for row in (result.data or [])}


def _get_tasks(task_ids: list[str]) -> dict[str, dict]:
    unique_ids = [task_id for task_id in dict.fromkeys(task_ids) if task_id]
    if not unique_ids:
        return {}

    result = (
        db.table("tasks")
        .select("id, project_id, assigned_to, title, description, status, due_date, created_at")
        .in_("id", unique_ids)
        .execute()
    )
    task_rows = result.data or []
    assignee_users = _get_users([row.get("assigned_to") for row in task_rows if row.get("assigned_to")])

    return {
        row["id"]: {
            **row,
            "users": assignee_users.get(row.get("assigned_to")),
        }
        for row in task_rows
    }


def _get_latest_ai_outputs(project_id: str) -> dict[str, dict]:
    result = (
        db.table("ai_outputs")
        .select("id, content, created_at")
        .eq("project_id", project_id)
        .eq("type", "conflict_suggestion")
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


def _enrich_conflict(conflict: dict, users: dict[str, dict], tasks: dict[str, dict], ai_outputs: dict[str, dict]) -> dict:
    latest_ai_output = ai_outputs.get(conflict["id"])
    return {
        **conflict,
        "raised_by_user": users.get(conflict.get("raised_by")),
        "against_user": users.get(conflict.get("against")),
        "task": tasks.get(conflict.get("task_id")),
        "latest_ai_output": latest_ai_output,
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


def _get_project_context(project_id: str) -> dict:
    tasks_result = (
        db.table("tasks")
        .select("id, title, assigned_to, status, due_date")
        .eq("project_id", project_id)
        .execute()
    )
    tasks = tasks_result.data or []

    members_result = (
        db.table("project_members")
        .select("user_id, role, users(id, name, avatar_url)")
        .eq("project_id", project_id)
        .execute()
    )
    members = members_result.data or []

    open_conflicts_result = (
        db.table("conflicts")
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
        db.table("ai_outputs")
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


@router.post("/raise")
async def raise_conflict(body: RaiseConflictRequest):
    project = _get_project(body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    conflict_id = str(uuid.uuid4())
    insert_result = (
        db.table("conflicts")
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

    users = _get_users([body.raised_by, body.against, project.get("leader_id")])
    tasks = _get_tasks([body.task_id] if body.task_id else [])

    conflict_for_ai = {
        **conflict,
        "raised_by_name": (users.get(body.raised_by) or {}).get("name", "Unknown"),
        "against_name": (users.get(body.against) or {}).get("name", "N/A"),
        "task_title": (tasks.get(body.task_id) or {}).get("title", "N/A"),
    }

    project_context = _get_project_context(body.project_id)

    try:
        ai_result = await analyze_conflict(conflict_for_ai, project_context)
    except Exception as exc:
        ai_result = {
            "neutral_summary": "A conflict was raised and is awaiting leader review.",
            "suggestions": [
                {
                    "action": "Review the report with both parties",
                    "rationale": "Confirms the details before changing work assignments.",
                    "impact": "Creates a clear shared understanding of the issue.",
                },
                {
                    "action": "Adjust the task plan or workload",
                    "rationale": "Reduces immediate pressure and can remove the source of tension.",
                    "impact": "Updates responsibilities or timing for the affected work.",
                },
                {
                    "action": "Escalate for further review",
                    "rationale": "Provides a path forward when the issue needs additional oversight.",
                    "impact": "Moves the conflict into a formal follow-up process.",
                },
            ],
            "error": str(exc),
        }

    ai_output_payload = {
        "conflict_id": conflict_id,
        "neutral_summary": ai_result.get("neutral_summary", ""),
        "suggestions": ai_result.get("suggestions", []),
        "generated_at": _utc_now_iso(),
    }

    ai_insert = (
        db.table("ai_outputs")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "project_id": body.project_id,
                "type": "conflict_suggestion",
                "content": ai_output_payload,
            }
        )
        .execute()
    )
    if not ai_insert.data:
        raise HTTPException(status_code=500, detail="Failed to store AI conflict suggestion")

    leader = users.get(project.get("leader_id")) or {}
    if leader.get("email"):
        conflict_link = (
            f"{os.environ.get('FRONTEND_URL', 'http://localhost:5173')}"
            f"/?project_id={body.project_id}&user_id={project.get('leader_id')}&conflict_id={conflict_id}"
        )
        subject = f"[{project.get('name', 'Project')}] New Conflict Raised — {body.type} ({body.severity})"
        body_text = (
            f"A new conflict has been raised in {project.get('name', 'the project')}.\n\n"
            f"Type: {body.type}\n"
            f"Severity: {body.severity}\n"
            f"Raised by: {(users.get(body.raised_by) or {}).get('name', 'Unknown')}\n"
            f"Against: {(users.get(body.against) or {}).get('name', 'N/A')}\n"
            f"Task: {(tasks.get(body.task_id) or {}).get('title', 'N/A')}\n\n"
            f"Description:\n{body.description}\n\n"
            f"Review it here: {conflict_link}\n"
        )
        await _send_leader_notification(leader["email"], subject, body_text)

    return {
        "conflict": conflict,
        "ai_suggestion": ai_output_payload,
    }


@router.get("/detail/{conflict_id}")
async def get_conflict_detail(conflict_id: str, user_id: Optional[str] = Query(default=None)):
    conflict = _get_conflict(conflict_id)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = _get_project(conflict.get("project_id"))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if user_id and user_id != project.get("leader_id") and user_id not in {conflict.get("raised_by"), conflict.get("against")}: 
        raise HTTPException(status_code=403, detail="You do not have access to this conflict")

    users = _get_users(
        [
            conflict.get("raised_by"),
            conflict.get("against"),
            project.get("leader_id"),
        ]
    )
    tasks = _get_tasks([conflict.get("task_id")] if conflict.get("task_id") else [])

    ai_result = (
        db.table("ai_outputs")
        .select("id, content, created_at")
        .eq("project_id", conflict.get("project_id"))
        .eq("type", "conflict_suggestion")
        .execute()
    )
    ai_suggestion = None
    for row in ai_result.data or []:
        content = row.get("content") or {}
        if content.get("conflict_id") == conflict_id:
            ai_suggestion = content
            break

    logs_result = (
        db.table("conflict_log")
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

    messages_result = (
        db.table("conflict_messages")
        .select("*")
        .eq("conflict_id", conflict_id)
        .order("created_at", desc=False)
        .execute()
    )
    message_sender_ids = [row.get("sender_id") for row in (messages_result.data or [])]
    message_users = _get_users(message_sender_ids + [conflict.get("raised_by"), project.get("leader_id")])
    messages = []
    for row in messages_result.data or []:
        messages.append(
            {
                **row,
                "sender": message_users.get(row.get("sender_id")),
            }
        )

    return {
        "conflict": {
            **conflict,
            "raised_by_user": users.get(conflict.get("raised_by")),
            "against_user": users.get(conflict.get("against")),
            "task": tasks.get(conflict.get("task_id")),
        },
        "ai_suggestion": ai_suggestion,
        "audit_log": logs,
        "messages": messages,
    }


@router.get("/{project_id}")
async def list_conflicts(project_id: str, user_id: Optional[str] = Query(default=None)):
    project = _get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    result = (
        db.table("conflicts")
        .select("*")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = result.data or []

    if user_id and user_id != project.get("leader_id"):
        rows = [row for row in rows if row.get("raised_by") == user_id or row.get("against") == user_id]

    users = _get_users(
        [
            *(row.get("raised_by") for row in rows),
            *(row.get("against") for row in rows),
            project.get("leader_id"),
        ]
    )
    tasks = _get_tasks([row.get("task_id") for row in rows if row.get("task_id")])
    ai_outputs = _get_latest_ai_outputs(project_id)

    conflicts = _sort_conflicts([
        _enrich_conflict(row, users, tasks, ai_outputs)
        for row in rows
    ])

    return conflicts


@router.patch("/{conflict_id}/action")
async def take_conflict_action(conflict_id: str, body: ConflictActionRequest):
    conflict = _get_conflict(conflict_id)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = _get_project(conflict.get("project_id"))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if body.leader_id != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can take conflict actions")

    action_type = body.action_type
    task_id = body.params.get("task_id") or conflict.get("task_id")
    task_updates: dict[str, Any] = {}

    if action_type == "task_reassigned":
        new_assigned_to = body.params.get("new_assigned_to") or body.params.get("assigned_to")
        if not task_id or not new_assigned_to:
            raise HTTPException(status_code=400, detail="task_reassigned requires task_id and new_assigned_to")
        task_updates["assigned_to"] = new_assigned_to

    elif action_type == "deadline_extended":
        new_due_date = body.params.get("due_date") or body.params.get("new_due_date")
        if not task_id or not new_due_date:
            raise HTTPException(status_code=400, detail="deadline_extended requires task_id and due_date")
        task_updates["due_date"] = new_due_date

    if task_updates and task_id:
        task_result = db.table("tasks").update(task_updates).eq("id", task_id).execute()
        if not task_result.data:
            raise HTTPException(status_code=404, detail="Task not found for conflict action")

    if action_type == "resolved":
        conflict_updates = {"status": "resolved"}
    elif action_type in {"task_reassigned", "deadline_extended", "escalated", "flagged"}:
        conflict_updates = {"status": "in_discussion"}
    else:
        conflict_updates = {}

    if conflict_updates:
        db.table("conflicts").update(conflict_updates).eq("id", conflict_id).execute()

    log_result = (
        db.table("conflict_log")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "action_taken": action_type,
                "action_by": body.leader_id,
                "note": body.note,
                "ai_suggestion_used": body.ai_suggestion_used,
            }
        )
        .execute()
    )
    if not log_result.data:
        raise HTTPException(status_code=500, detail="Failed to create conflict log entry")

    updated_conflict = _get_conflict(conflict_id)
    users = _get_users([
        updated_conflict.get("raised_by"),
        updated_conflict.get("against"),
        project.get("leader_id"),
    ])
    tasks = _get_tasks([updated_conflict.get("task_id")] if updated_conflict.get("task_id") else [])

    return {
        "conflict": {
            **updated_conflict,
            "raised_by_user": users.get(updated_conflict.get("raised_by")),
            "against_user": users.get(updated_conflict.get("against")),
            "task": tasks.get(updated_conflict.get("task_id")),
        }
    }


@router.post("/{conflict_id}/message")
async def send_conflict_message(conflict_id: str, body: ConflictMessageRequest):
    conflict = _get_conflict(conflict_id)
    if not conflict:
        raise HTTPException(status_code=404, detail="Conflict not found")

    project = _get_project(conflict.get("project_id"))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    allowed_senders = {project.get("leader_id"), conflict.get("raised_by")}
    if body.sender_id not in allowed_senders:
        raise HTTPException(status_code=403, detail="Only the leader and conflict raiser can send messages")

    message_result = (
        db.table("conflict_messages")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "conflict_id": conflict_id,
                "sender_id": body.sender_id,
                "message": body.message,
            }
        )
        .execute()
    )
    if not message_result.data:
        raise HTTPException(status_code=500, detail="Failed to store conflict message")

    sender = _get_users([body.sender_id]).get(body.sender_id)
    return {
        "id": message_result.data[0]["id"],
        "conflict_id": conflict_id,
        "sender_id": body.sender_id,
        "message": body.message,
        "created_at": message_result.data[0].get("created_at") or _utc_now_iso(),
        "sender": sender,
    }
