"""
notifications.py — FastAPI routes for deadline warning notifications.

Routes:
    POST /api/notifications/deadline-warning  — send deadline warning to all project members
    POST /api/notifications/milestone-warning — send milestone warning to all project members
"""

import os
import base64
import httpx
from email.mime.text import MIMEText
from typing import Optional
from datetime import date, datetime, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core.supabase import db

router = APIRouter()


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class DeadlineWarningRequest(BaseModel):
    project_id: str
    triggered_by: str  # user_id of leader


class MilestoneWarningRequest(BaseModel):
    project_id: str
    milestone_title: str
    milestone_due_date: str  # YYYY-MM-DD
    triggered_by: str


# ── Gmail helpers ─────────────────────────────────────────────────────────────

async def _get_gmail_access_token() -> str:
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


def _build_raw_message(to_email: str, subject: str, body: str) -> str:
    msg = MIMEText(body, "plain")
    msg["To"] = to_email
    msg["Subject"] = subject
    msg["From"] = "me"
    return base64.urlsafe_b64encode(msg.as_bytes()).decode()


async def _send_email(to_email: str, subject: str, body: str) -> None:
    try:
        access_token = await _get_gmail_access_token()
        raw = _build_raw_message(to_email, subject, body)

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"raw": raw},
            )

        if resp.status_code not in (200, 201):
            print(f"[Gmail] Send failed ({resp.status_code}): {resp.text}")
        else:
            print(f"[Gmail] Email sent to {to_email}")

    except Exception as exc:
        print(f"[Gmail] Notification skipped — {exc}")


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_project(project_id: str) -> dict:
    result = (
        db.table("projects")
        .select("id, name, deadline, leader_id")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


def _get_project_members_emails(project_id: str) -> list[dict]:
    result = (
        db.table("project_members")
        .select("user_id, users(name, email)")
        .eq("project_id", project_id)
        .execute()
    )
    members = []
    for row in result.data or []:
        user = row.get("users") or {}
        if user.get("email"):
            members.append({
                "name": user.get("name", "Team Member"),
                "email": user["email"],
            })
    return members


def _days_remaining(deadline_str: str) -> int:
    try:
        deadline = date.fromisoformat(deadline_str)
        today = datetime.now(timezone.utc).date()
        return (deadline - today).days
    except Exception:
        return -1


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/deadline-warning")
async def send_deadline_warning(body: DeadlineWarningRequest):
    """
    Send deadline warning email to all project members.
    Called when project deadline is within 24 hours or at risk.
    """

    # 1. Get project
    project = _get_project(body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 2. Verify requester is leader
    if body.triggered_by != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can send warnings")

    # 3. Calculate days remaining
    deadline = project.get("deadline")
    if not deadline:
        raise HTTPException(status_code=400, detail="Project has no deadline set")

    days_left = _days_remaining(deadline)

    # 4. Get all members
    members = _get_project_members_emails(body.project_id)
    if not members:
        raise HTTPException(status_code=404, detail="No members found for this project")

    # 5. Build email
    project_name = project.get("name", "Your Project")
    subject = f"[{project_name}] ⚠️ Deadline Warning — {days_left} day(s) left"
    dashboard_url = (
        f"{os.environ.get('FRONTEND_URL', 'http://localhost:5173')}"
        f"/?project_id={body.project_id}"
    )

    # 6. Send to all members
    sent_to = []
    for member in members:
        email_body = (
            f"Hi {member['name']},\n\n"
            f"This is a reminder that the project '{project_name}' "
            f"deadline is approaching.\n\n"
            f"Deadline:    {deadline}\n"
            f"Days left:   {days_left} day(s)\n\n"
            f"Please make sure your tasks are completed on time.\n\n"
            f"View the dashboard: {dashboard_url}\n\n"
            f"— ProjectSync"
        )
        await _send_email(member["email"], subject, email_body)
        sent_to.append(member["email"])

    return {
        "success": True,
        "project": project_name,
        "deadline": deadline,
        "days_left": days_left,
        "notified": sent_to,
    }


@router.post("/milestone-warning")
async def send_milestone_warning(body: MilestoneWarningRequest):
    """
    Send milestone warning email to all project members.
    Called when a milestone deadline is within 24 hours and not completed.
    """

    # 1. Get project
    project = _get_project(body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 2. Verify requester is leader
    if body.triggered_by != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can send warnings")

    # 3. Calculate days remaining
    days_left = _days_remaining(body.milestone_due_date)

    # 4. Get all members
    members = _get_project_members_emails(body.project_id)
    if not members:
        raise HTTPException(status_code=404, detail="No members found for this project")

    # 5. Send to all members
    project_name = project.get("name", "Your Project")
    subject = f"[{project_name}] ⚠️ Milestone Due Soon — {body.milestone_title}"
    dashboard_url = (
        f"{os.environ.get('FRONTEND_URL', 'http://localhost:5173')}"
        f"/?project_id={body.project_id}"
    )

    sent_to = []
    for member in members:
        email_body = (
            f"Hi {member['name']},\n\n"
            f"A milestone in '{project_name}' is due soon and not yet completed.\n\n"
            f"Milestone:   {body.milestone_title}\n"
            f"Due Date:    {body.milestone_due_date}\n"
            f"Days left:   {days_left} day(s)\n\n"
            f"Please complete your tasks related to this milestone.\n\n"
            f"View the dashboard: {dashboard_url}\n\n"
            f"— ProjectSync"
        )
        await _send_email(member["email"], subject, email_body)
        sent_to.append(member["email"])

    return {
        "success": True,
        "project": project_name,
        "milestone": body.milestone_title,
        "milestone_due_date": body.milestone_due_date,
        "days_left": days_left,
        "notified": sent_to,
    }