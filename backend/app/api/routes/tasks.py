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

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.limiter import limiter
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
    tags: list[str] = Field(default_factory=list)
    ai_context: dict = Field(default_factory=dict)


class UpdateStatusRequest(BaseModel):
    status: Literal['todo', 'in_progress', 'in_review', 'done']


class UpdateTaskRequest(BaseModel):
    assigned_to: Optional[str] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    due_date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    priority: Optional[str] = None
    depends_on: Optional[list[str]] = None
    tags: Optional[list[str]] = None


class TaskCompletionReportRequest(BaseModel):
    description: Optional[str] = Field(default="", max_length=5000)
    file_paths: list[str] = Field(default_factory=list)


class TaskSubmissionRequest(BaseModel):
    description: str = Field(min_length=1, max_length=5000)   # "what did you do"
    proof_of_work: str = Field(min_length=1, max_length=5000) # links, paths, etc.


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

def _ensure_project_member(project_id: str, user_id: str) -> None:
    result = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    membership = result.data or {}
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")


@router.get("/project/{project_id}")
@limiter.limit("60/minute")
async def get_project_tasks(request: Request, project_id: str, current_user: dict = Depends(get_current_user)):
    """Fetch all tasks for a given project."""
    _ensure_project_member(project_id, current_user["user_id"])
    tasks_res = (
        db.table("tasks")
        .select("*, users(id, name, avatar_url)")
        .eq("project_id", project_id)
        .order("created_at", desc=False)
        .execute()
    )
    
    return tasks_res.data or []


@router.post("/create")
@limiter.limit("20/minute")
async def create_task(request: Request, body: CreateTaskRequest, current_user: dict = Depends(get_current_user)):
    """
    Insert a new task into Supabase (status='todo') and send a Gmail
    notification to the assigned user.
    """
    # 1. Check authorization: user must be leader OR admin OR have can_review=true
    project_result = (
        db.table("projects")
        .select("leader_id")
        .eq("id", body.project_id)
        .maybe_single()
        .execute()
    )
    project = project_result.data or {}
    leader_id = project.get("leader_id")
    
    member_row = (
        db.table("project_members")
        .select("role, can_review")
        .eq("project_id", body.project_id)
        .eq("user_id", current_user["user_id"])
        .maybe_single()
        .execute()
    )
    member_data = member_row.data or {}
    user_role = member_data.get("role")
    user_can_review = member_data.get("can_review", False)
    
    if current_user["user_id"] != leader_id and user_role != "admin" and not user_can_review:
        raise HTTPException(status_code=403, detail="Only the project leader or an authorized reviewer can create tasks")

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
        "tags":        body.tags,
        "ai_context":  body.ai_context,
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
        asyncio.create_task(_send_gmail_notification(
            to_email=user["email"],
            name=user.get("name", "Team Member"),
            title=body.title,
            description=body.description or "",
            due_date=body.due_date,
            project_name=project_name,
        ))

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

    # Generate AI review checklist asynchronously (non-blocking)
    # Passes workspace context so checklist reflects tech stack.
    try:
        from app.agents.review_agent import generate_review_checklist
        workspace_res = (
            db.table("project_workspaces")
            .select("tech_stack, constraints, deliverables")
            .eq("project_id", body.project_id)
            .maybe_single()
            .execute()
        )
        workspace = workspace_res.data or {}
        asyncio.create_task(generate_review_checklist(task, workspace))
    except ImportError:
        pass  # review_agent not ready yet

    return task


@router.patch("/{task_id}")
@limiter.limit("30/minute")
async def update_task(
    request: Request,
    task_id: str,
    body: UpdateTaskRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update editable details for an existing task."""
    task, project = _get_task_with_project(task_id)
    _ensure_can_update_task(task, project, current_user)

    updates = body.dict(exclude_unset=True)
    # Filter out explicitly-set None values so clients can omit fields
    updates = {k: v for k, v in updates.items() if v is not None}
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
@limiter.limit("45/minute")
async def update_task_status(
    request: Request,
    task_id: str,
    body: UpdateStatusRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update the status of an existing task."""
    valid_statuses = {"todo", "in_progress", "in_review", "done"}
    if body.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{body.status}'. Must be one of: {', '.join(valid_statuses)}",
        )

    task, project = _get_task_with_project(task_id)
    _ensure_can_update_task(task, project, current_user)
    
    current_status = task.get("status", "")
    # State machine: in_review → done is BLOCKED via this endpoint.
    # done is only reachable via the review approval endpoint (POST /review/approve).
    # Also block: done → anything (tasks can't be un-done via status endpoint).
    # Block: todo → done and in_progress → done (must go through in_review first)
    BLOCKED_TRANSITIONS = {
        ("in_review", "done"),   # must go through review approval
        ("done", "todo"),
        ("done", "in_progress"),
        ("done", "in_review"),
        ("todo", "done"),        # must go through in_progress first
        ("in_progress", "done"), # must go through in_review first
    }
    if (current_status, body.status) in BLOCKED_TRANSITIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot transition task from '{current_status}' to '{body.status}' directly."
        )
    
    was_done = task.get("status") in ("done", "completed")
    member = {}  # Initialize safely before the if block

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
                "assigned_to": member.get('name') or member.get('email') or 'Unknown',
                "old_status": task.get('status'),
                "new_status": body.status
            },
            "triggered_by": current_user.get('email', 'User'),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    ))

    return result.data[0]


@router.post("/{task_id}/submit")
@limiter.limit("20/minute")
async def submit_for_review(
    request: Request,
    task_id: str,
    body: TaskSubmissionRequest,
    current_user: dict = Depends(get_current_user),
):
    """Assignee submits a completion report. Task moves to in_review."""
    task, project = _get_task_with_project(task_id)

    if task.get("assigned_to") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the assigned user can submit this task.")

    if task.get("status") != "in_progress":
        raise HTTPException(
            status_code=400,
            detail=f"Task must be 'in_progress' to submit for review. Current status: {task.get('status')}"
        )

    # Get current attempt number (count existing completions for this task)
    existing = (
        db.table("task_completions")
        .select("id")
        .eq("task_id", task_id)
        .execute()
    )
    attempt_number = len(existing.data or []) + 1

    now = datetime.now(timezone.utc).isoformat()

    # Insert completion row
    completion_result = db.table("task_completions").insert({
        "task_id": task_id,
        "project_id": task["project_id"],
        "submitted_by": current_user["user_id"],
        "description": body.description,
        "proof_of_work": body.proof_of_work,
        "attempt_number": attempt_number,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }).execute()

    if not completion_result.data:
        raise HTTPException(status_code=500, detail="Failed to save completion report.")

    completion = completion_result.data[0]

    # Move task to in_review
    db.table("tasks").update({
        "status": "in_review",
        "last_rejection_reason": None,   # clear any previous rejection
        "correction_deadline": None,     # clear previous correction deadline
    }).eq("id", task_id).execute()

    # Notify all reviewers (leader + members with can_review=true)
    members_res = (
        db.table("project_members")
        .select("user_id, role, can_review")
        .eq("project_id", task["project_id"])
        .execute()
    )
    reviewer_ids = [
        m["user_id"] for m in (members_res.data or [])
        if m.get("role") == "leader" or m.get("can_review")
    ]
    # Don't notify the submitter even if they have review rights
    reviewer_ids = [rid for rid in reviewer_ids if rid != current_user["user_id"]]

    submitter_res = db.table("users").select("name").eq("id", current_user["user_id"]).maybe_single().execute()
    submitter_name = (submitter_res.data or {}).get("name", "A team member")
    task_title = task.get("title", "a task")

    for reviewer_id in reviewer_ids:
        asyncio.create_task(send_notification(
            user_id=reviewer_id,
            type="task_submitted_for_review",
            title=f"Review needed: {task_title}",
            message=f"{submitter_name} submitted their work for review.",
            project_id=task["project_id"],
            link=f"/project/{task['project_id']}/leader/review",
        ))

    # Trigger AI triage asynchronously (don't block the response)
    # Import here to avoid circular imports; review_agent will be created in Step 7.
    try:
        from app.agents.review_agent import run_triage_async
        asyncio.create_task(run_triage_async(completion["id"], task_id, task["project_id"]))
    except ImportError:
        pass  # review_agent not yet implemented — safe to skip

    asyncio.create_task(update_realtime_event(
        project_id=task["project_id"],
        event={
            "type": "task_submitted_for_review",
            "data": {"task_id": task_id, "title": task_title, "submitted_by": submitter_name},
            "triggered_by": current_user.get("email", "User"),
            "timestamp": now,
        }
    ))

    return {"completion": completion, "task_status": "in_review"}


@router.post("/{task_id}/report")
@limiter.limit("30/minute")
async def submit_task_report(
    request: Request,
    task_id: str,
    body: 'TaskReportRequest',
    current_user: dict = Depends(get_current_user),
):
    """Submit a task completion report (description + files)."""
    # Import here to avoid forward-reference issues with Pydantic type
    from pydantic import BaseModel

    class TaskReportRequest(BaseModel):
        description: Optional[str] = Field(default="", max_length=5000)
        files: Optional[list[dict]] = Field(default_factory=list)

    task, project = _get_task_with_project(task_id)

    # Only the assigned user can submit the completion report for now
    if task.get("assigned_to") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the assigned user can submit a task report")

    report_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    insert_payload = {
        "id": report_id,
        "task_id": task_id,
        "project_id": task.get("project_id"),
        "submitted_by": current_user["user_id"],
        "submitted_at": now,
        "description": body.description,
        "files": body.files,
    }

    res = db.table("task_reports").insert(insert_payload).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to save task report")

    # Notify leader asynchronously
    asyncio.create_task(send_notification_to_leader(
        project_id=task.get("project_id"),
        type="task_report_submitted",
        title=f"Report submitted: {task.get('title')}",
        message=f"{current_user.get('email') or current_user.get('user_id')} submitted a completion report.",
        link=f"/project/{task.get('project_id')}/leader/tasks",
    ))

    return {"report_id": report_id, "submitted_at": now}


@router.get("/{task_id}/reports")
@limiter.limit("60/minute")
async def get_task_reports(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Return all reports submitted for a task. Restricted to project leader or assignee."""
    task, project = _get_task_with_project(task_id)
    leader_id = project.get("leader_id")

    if current_user["user_id"] != leader_id and current_user["user_id"] != task.get("assigned_to"):
        raise HTTPException(status_code=403, detail="You are not allowed to view reports for this task")

    res = (
        db.table("task_reports")
        .select("id, task_id, project_id, submitted_by, submitted_at, description, files")
        .eq("task_id", task_id)
        .order("submitted_at", desc=True)
        .execute()
    )

    return res.data or []
