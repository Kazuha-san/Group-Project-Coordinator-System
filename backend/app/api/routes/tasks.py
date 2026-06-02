"""
tasks.py — FastAPI routes for task management.

Routes:
    POST  /api/tasks/create          — create task + send Gmail notification
    PATCH /api/tasks/{task_id}/status — update task status

Gmail uses OAuth2 refresh token flow via google-auth + httpx.
"""

import uuid
import asyncio
from typing import Literal, Optional
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.gmail import _send_gmail_notification
from app.core.memory import update_realtime_event
from app.core.notifications import send_notification, send_notification_to_leader
from app.core.supabase import db

router = APIRouter()


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class CreateTaskRequest(BaseModel):
    project_id: str
    assigned_to: str
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default="", max_length=2000)
    due_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    priority: Optional[str] = "medium"
    depends_on: list[str] = Field(default_factory=list)


class UpdateStatusRequest(BaseModel):
    status: Literal['todo', 'in_progress', 'done']


class UpdateTaskRequest(BaseModel):
    assigned_to: Optional[str] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    due_date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    priority: Optional[str] = None
    depends_on: Optional[list[str]] = None


def _get_task_with_project(task_id: str):
    task_result = (
        db.table("tasks")
        .select("id, title, assigned_to, project_id, status")
        .eq("id", task_id)
        .maybe_single()
        .execute()
    )
    task = task_result.data or {}
    if not task:
        raise HTTPException(status_code=404, detail=f"Task '{task_id}' not found")

    project_result = (
        db.table("projects")
        .select("leader_id")
        .eq("id", task.get("project_id"))
        .maybe_single()
        .execute()
    )
    return task, project_result.data or {}


def _ensure_can_update_task(task: dict, project: dict, current_user: dict):
    current_user_id = current_user["user_id"]
    if task.get("assigned_to") != current_user_id and project.get("leader_id") != current_user_id:
        raise HTTPException(status_code=403, detail="You do not have permission to update this task")


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/project/{project_id}")
async def get_project_tasks(project_id: str, current_user: dict = Depends(get_current_user)):
    """Fetch all tasks for a given project."""
    tasks_res = (
        db.table("tasks")
        .select("*, users(id, name, avatar_url)")
        .eq("project_id", project_id)
        .order("created_at", desc=False)
        .execute()
    )
    
    return tasks_res.data or []


@router.post("/create")
async def create_task(body: CreateTaskRequest, current_user: dict = Depends(get_current_user)):
    """
    Insert a new task into Supabase (status='todo') and send a Gmail
    notification to the assigned user.
    """
    # 1. Validate status values aren't needed — we always set 'todo' on create.

    # 2. Insert task
    task_id = str(uuid.uuid4())
    insert_result = db.table("tasks").insert({
        "id":          task_id,
        "project_id":  body.project_id,
        "assigned_to": body.assigned_to,
        "title":       body.title,
        "description": body.description,
        "status":      "todo",
        "due_date":    body.due_date,
        "priority":    body.priority,
        "depends_on":  body.depends_on,
    }).execute()

    if not insert_result.data:
        raise HTTPException(status_code=500, detail="Failed to insert task into database")

    task = insert_result.data[0]

    # 3. Fetch assigned user
    user_result = (
        db.table("users")
        .select("name, email")
        .eq("id", body.assigned_to)
        .maybe_single()
        .execute()
    )
    user = user_result.data or {}

    # 4. Fetch project name
    project_result = (
        db.table("projects")
        .select("name")
        .eq("id", body.project_id)
        .maybe_single()
        .execute()
    )
    project_name = (project_result.data or {}).get("name", "Your Project")

    # 5. Send Gmail notification (non-blocking — failure won't 500 the route)
    asyncio.create_task(send_notification(
        user_id=body.assigned_to,
        type="task_assigned",
        title=f"New task assigned: {body.title}",
        message=f"Due {body.due_date}. Priority: {body.priority or 'medium'}",
        project_id=body.project_id,
        link=f"/project/{body.project_id}/team/tasks",
    ))

    if user.get("email"):
        await _send_gmail_notification(
            to_email=user["email"],
            name=user.get("name", "Team Member"),
            title=body.title,
            description=body.description or "",
            due_date=body.due_date,
            project_name=project_name,
        )

    asyncio.create_task(update_realtime_event(
        project_id=body.project_id,
        event={
            "type": "task_created",
            "data": {
                "task_id": task_id,
                "title": body.title,
                "assigned_to": user.get('name', 'Unknown')
            },
            "triggered_by": current_user.get('email', 'User'),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    ))

    return task


@router.patch("/{task_id}")
async def update_task(
    task_id: str,
    body: UpdateTaskRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update editable details for an existing task."""
    task, project = _get_task_with_project(task_id)
    _ensure_can_update_task(task, project, current_user)

    updates = body.dict(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No task updates were provided")

    result = (
        db.table("tasks")
        .update(updates)
        .eq("id", task_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to update task")

    return result.data[0]


@router.patch("/{task_id}/status")
async def update_task_status(
    task_id: str,
    body: UpdateStatusRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update the status of an existing task."""
    valid_statuses = {"todo", "in_progress", "done"}
    if body.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{body.status}'. Must be one of: {', '.join(valid_statuses)}",
        )

    task, project = _get_task_with_project(task_id)
    _ensure_can_update_task(task, project, current_user)
    was_done = task.get("status") in ("done", "completed")

    result = (
        db.table("tasks")
        .update({"status": body.status})
        .eq("id", task_id)
        .execute()
    )

    if body.status == "done" and not was_done:
        member_result = (
            db.table("users")
            .select("name, email")
            .eq("id", current_user["user_id"])
            .maybe_single()
            .execute()
        )
        member = member_result.data or {}
        asyncio.create_task(send_notification_to_leader(
            project_id=task["project_id"],
            type="task_completed",
            title=f"Task completed: {task.get('title')}",
            message=f"Completed by {member.get('name') or member.get('email') or 'a team member'}",
            link=f"/project/{task['project_id']}/leader/tasks",
        ))

    asyncio.create_task(update_realtime_event(
        project_id=task['project_id'],
        event={
            "type": "task_completed" if body.status in ("done", "completed") else "task_status_changed",
            "data": {
                "task_id": task_id,
                "title": task.get('title'),
                "assigned_to": task.get('assigned_to'),
                "old_status": task.get('status'),
                "new_status": body.status
            },
            "triggered_by": current_user.get('email', 'User'),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    ))

    return result.data[0]
