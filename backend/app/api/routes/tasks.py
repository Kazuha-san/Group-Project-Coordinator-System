"""
tasks.py — FastAPI routes for task management.

Routes:
    POST  /api/tasks/create          — create task + send Gmail notification
    PATCH /api/tasks/{task_id}/status — update task status

Gmail uses OAuth2 refresh token flow via google-auth + httpx.
"""

import os
import uuid
import base64
import httpx
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core.supabase import db

router = APIRouter()


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class CreateTaskRequest(BaseModel):
    project_id: str
    assigned_to: str
    title: str
    description: Optional[str] = ""
    due_date: str  # YYYY-MM-DD format


class UpdateStatusRequest(BaseModel):
    status: str  # "todo" | "in_progress" | "done"


# ── Gmail helpers ─────────────────────────────────────────────────────────────

async def _get_gmail_access_token() -> str:
    """Exchange the stored OAuth2 refresh token for a short-lived access token."""
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id":     os.environ["GOOGLE_CLIENT_ID"],
                "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
                "refresh_token": os.environ["GOOGLE_REFRESH_TOKEN"],
                "grant_type":    "refresh_token",
            },
        )
    if resp.status_code != 200:
        raise RuntimeError(f"OAuth token refresh failed: {resp.text}")
    return resp.json()["access_token"]


def _build_raw_message(
    to_email: str,
    name: str,
    title: str,
    description: str,
    due_date: str,
    project_name: str,
) -> str:
    """Build a base64url-encoded RFC 2822 message for the Gmail API."""
    subject = f"[{project_name}] New Task Assigned: {title}"
    body = (
        f"Hi {name},\n\n"
        f"You have been assigned a new task:\n\n"
        f"Task:        {title}\n"
        f"Description: {description or 'N/A'}\n"
        f"Due Date:    {due_date}\n\n"
        f"Log in to the dashboard to view and update your task.\n\n"
        f"— Project Team"
    )
    msg = MIMEText(body, "plain")
    msg["To"] = to_email
    msg["Subject"] = subject
    msg["From"] = "me"
    return base64.urlsafe_b64encode(msg.as_bytes()).decode()


async def _send_gmail_notification(
    to_email: str,
    name: str,
    title: str,
    description: str,
    due_date: str,
    project_name: str,
) -> None:
    """Send a task-assignment email via the Gmail API. Errors are logged, not raised."""
    try:
        access_token = await _get_gmail_access_token()
        raw = _build_raw_message(to_email, name, title, description, due_date, project_name)

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"raw": raw},
            )

        if resp.status_code not in (200, 201):
            print(f"[Gmail] Send failed ({resp.status_code}): {resp.text}")
        else:
            print(f"[Gmail] Email sent to {to_email} for task '{title}'")

    except Exception as exc:
        # Never let email failure block task creation
        print(f"[Gmail] Notification skipped — {exc}")


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/create")
async def create_task(body: CreateTaskRequest):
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
    if user.get("email"):
        await _send_gmail_notification(
            to_email=user["email"],
            name=user.get("name", "Team Member"),
            title=body.title,
            description=body.description or "",
            due_date=body.due_date,
            project_name=project_name,
        )

    return task


@router.patch("/{task_id}/status")
async def update_task_status(task_id: str, body: UpdateStatusRequest):
    """Update the status of an existing task."""
    valid_statuses = {"todo", "in_progress", "done"}
    if body.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{body.status}'. Must be one of: {', '.join(valid_statuses)}",
        )

    result = (
        db.table("tasks")
        .update({"status": body.status})
        .eq("id", task_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=404, detail=f"Task '{task_id}' not found")

    return result.data[0]
