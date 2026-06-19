"""review.py — FastAPI routes for task review and approval."""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone, date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.limiter import limiter
from app.core.notifications import send_notification, send_notification_to_leader
from app.core.memory import update_realtime_event
from app.agents.review_agent import run_triage_async


router = APIRouter()


class ApprovalRequest(BaseModel):
    approval: bool
    comment: str = ""


class RejectionRequest(BaseModel):
    comment: str = Field(min_length=1, max_length=5000)
    correction_deadline: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")


class GrantReviewRequest(BaseModel):
    user_id: str
    can_review: bool


class ReviewMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


async def _get_task_with_project(task_id: str, db):
    task_result = (
        await db.table("tasks")
        .select("id, title, assigned_to, project_id, status")
        .eq("id", task_id)
        .maybe_single()
        .execute()
    )
    task = task_result.data or {}
    if not task:
        raise HTTPException(status_code=404, detail=f"Task '{task_id}' not found")

    project_result = (
        await db.table("projects")
        .select("leader_id")
        .eq("id", task.get("project_id"))
        .maybe_single()
        .execute()
    )
    return task, project_result.data or {}


async def _get_project_for_queue(project_id: str, db) -> dict:
    result = (
        await db.table("projects")
        .select("id, name, leader_id, deadline")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


async def _can_review(user_id: str, project_id: str, leader_id: str, db) -> bool:
    if user_id == leader_id:
        return True
    result = (
        await db.table("project_members")
        .select("role, can_review")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    data = result.data or {}
    return data.get("role") == "admin" or bool(data.get("can_review"))


async def _get_latest_pending_completion(task_id: str, db) -> dict:
    result = (
        await db.table("task_completions")
        .select("*")
        .eq("task_id", task_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(1)
        .maybe_single()
        .execute()
    )
    return result.data or {}


@router.get("/queue/{project_id}")
@limiter.limit("60/minute")
async def get_review_queue(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Return all in_review tasks for this project that the current user can review
    and did not submit themselves."""
    project = await _get_project_for_queue(project_id, db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if not await _can_review(current_user["user_id"], project_id, project["leader_id"], db):
        raise HTTPException(status_code=403, detail="You do not have review permissions for this project.")

    # Get all in_review tasks (exclude tasks the current user submitted)
    tasks_res = (
        await db.table("tasks")
        .select("id, title, status, assigned_to, due_date, priority, tags, review_checklist, last_rejection_reason")
        .eq("project_id", project_id)
        .eq("status", "in_review")
        .execute()
    )
    tasks = tasks_res.data or []

    # For each task, attach its latest pending completion
    result = []
    for task in tasks:
        completion = await _get_latest_pending_completion(task["id"], db)
        if not completion:
            continue
        # Exclude self-submissions from reviewer's own queue
        if completion.get("submitted_by") == current_user["user_id"]:
            continue

        # Attach submitter info
        submitter_res = (
            await db.table("users")
            .select("id, name, avatar_url")
            .eq("id", completion["submitted_by"])
            .maybe_single()
            .execute()
        )
        submitter = submitter_res.data or {}

        # Attach assignee info
        assignee_res = (
            await db.table("users")
            .select("id, name, avatar_url")
            .eq("id", task["assigned_to"])
            .maybe_single()
            .execute()
        )
        assignee = assignee_res.data or {}

        result.append({
            **task,
            "completion": {
                **completion,
                "submitter": submitter,
            },
            "assignee": assignee,
        })

    return result


@router.post("/{task_id}/approve")
async def approve_task(
    task_id: str,
    body: ApprovalRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Approve a task completion submission. Task moves from in_review to done."""
    task, project = await _get_task_with_project(task_id, db)
    current_user_id = current_user["user_id"]

    # Only project leader or reviewers with can_review=true can approve
    if project.get("leader_id") != current_user_id:
        member_row = (
            await db.table("project_members")
            .select("can_review")
            .eq("project_id", task["project_id"])
            .eq("user_id", current_user_id)
            .maybe_single()
            .execute()
        )
        if not member_row.data or not member_row.data[0].get("can_review"):
            raise HTTPException(status_code=403, detail="You do not have permission to approve this task")

    if task.get("status") != "in_review":
        raise HTTPException(status_code=400, detail=f"Task must be 'in_review' to approve. Current status: {task.get('status')}")

    # Update task status to done
    await db.table("tasks").update({
        "status": "done",
        "last_reviewed_by": current_user_id,
        "last_reviewed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", task_id).execute()

    # Update completion report status
    await db.table("task_completions").update({
        "status": "approved",
        "approved_by": current_user_id,
        "approved_at": datetime.now(timezone.utc).isoformat(),
    }).eq("task_id", task_id).execute()

    # Notify assignee
    asyncio.create_task(send_notification(
        user_id=task["assigned_to"],
        type="task_approved",
        title=f"Task approved: {task.get('title')}",
        message=f"Your work on '{task.get('title')}' has been approved.",
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/team/tasks",
    ))

    return {"success": True, "task_status": "done"}


@router.post("/{task_id}/reject")
async def reject_task(
    task_id: str,
    body: RejectionRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Reject a task completion submission and set correction deadline."""
    task, project = await _get_task_with_project(task_id, db)
    current_user_id = current_user["user_id"]

    # Only project leader or reviewers with can_review=true can reject
    if project.get("leader_id") != current_user_id:
        member_row = (
            await db.table("project_members")
            .select("can_review")
            .eq("project_id", task["project_id"])
            .eq("user_id", current_user_id)
            .maybe_single()
            .execute()
        )
        if not member_row.data or not member_row.data[0].get("can_review"):
            raise HTTPException(status_code=403, detail="You do not have permission to reject this task")

    if task.get("status") != "in_review":
        raise HTTPException(status_code=400, detail=f"Task must be 'in_review' to reject. Current status: {task.get('status')}")

    # Update task status back to in_progress
    await db.table("tasks").update({
        "status": "in_progress",
        "last_rejection_reason": body.comment,
        "correction_deadline": body.correction_deadline,
        "last_reviewed_by": current_user_id,
        "last_reviewed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", task_id).execute()

    # Update completion report status
    await db.table("task_completions").update({
        "status": "rejected",
        "rejected_by": current_user_id,
        "rejected_at": datetime.now(timezone.utc).isoformat(),
    }).eq("task_id", task_id).execute()

    # Notify assignee
    asyncio.create_task(send_notification(
        user_id=task["assigned_to"],
        type="task_rejected",
        title=f"Task requires revision: {task.get('title')}",
        message=f"Your work on '{task.get('title')}' was rejected. Please review the comments.",
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/team/tasks",
    ))

    return {"success": True, "task_status": "in_progress"}


@router.post("/{task_id}/reSubmit")
async def re_submit_for_review(
    task_id: str,
    body: ApprovalRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Re-submit a task after corrections. Moves back to in_review."""
    task, project = await _get_task_with_project(task_id, db)

    if task.get("assigned_to") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the assigned user can re-submit this task.")

    if task.get("status") != "in_progress":
        raise HTTPException(
            status_code=400,
            detail=f"Task must be 'in_progress' to re-submit for review. Current status: {task.get('status')}"
        )

    # Update task status to in_review
    await db.table("tasks").update({
        "status": "in_review",
        "last_rejection_reason": None,
        "correction_deadline": None,
    }).eq("id", task_id).execute()

    # Trigger triage again
    try:
        from app.agents.review_agent import run_triage_async
        asyncio.create_task(run_triage_async(None, task_id, task["project_id"]))
    except ImportError:
        pass  # review_agent not yet implemented — safe to skip

    return {"success": True, "task_status": "in_review"}


@router.post("/{task_id}/clarify")
@limiter.limit("20/minute")
async def open_clarification(
    request: Request,
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Open a clarification chat on a pending completion. Task stays in_review."""
    task, project = await _get_task_with_project(task_id, db)

    if not await _can_review(current_user["user_id"], task["project_id"], project["leader_id"], db):
        raise HTTPException(status_code=403, detail="You do not have review permissions.")

    completion = await _get_latest_pending_completion(task_id, db)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")

    # Notify the assignee that clarification was requested
    asyncio.create_task(send_notification(
        user_id=task["assigned_to"],
        type="task_review_clarification",
        title=f"Clarification needed: {task['title']}",
        message="Your reviewer has a question about your submission.",
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/team/tasks",
    ))

    return {"completion_id": completion["id"], "status": "clarification_open"}


@router.get("/{task_id}/messages")
@limiter.limit("60/minute")
async def get_review_messages(
    request: Request,
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Get clarification chat messages for the latest completion of a task."""
    task, project = await _get_task_with_project(task_id, db)

    is_rev = await _can_review(current_user["user_id"], task["project_id"], project["leader_id"], db)
    is_assignee = task.get("assigned_to") == current_user["user_id"]
    if not is_rev and not is_assignee:
        raise HTTPException(status_code=403, detail="Access denied.")

    completion = await _get_latest_pending_completion(task_id, db)
    if not completion:
        return []

    msgs_res = (
        await db.table("review_messages")
        .select("id, sender_id, is_ai, content, created_at")
        .eq("task_completion_id", completion["id"])
        .order("created_at")
        .execute()
    )
    msgs = msgs_res.data or []

    # Attach sender info
    sender_ids = list({m["sender_id"] for m in msgs if m.get("sender_id")})
    senders = {}
    if sender_ids:
        sres = await db.table("users").select("id, name, avatar_url").in_("id", sender_ids).execute()
        senders = {u["id"]: u for u in (sres.data or [])}

    return [{**m, "sender": senders.get(m["sender_id"])} for m in msgs]


@router.post("/{task_id}/messages")
@limiter.limit("30/minute")
async def send_review_message(
    request: Request,
    task_id: str,
    body: ReviewMessageRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Send a message in the clarification chat for a task's completion."""
    task, project = await _get_task_with_project(task_id, db)

    is_rev = await _can_review(current_user["user_id"], task["project_id"], project["leader_id"], db)
    is_assignee = task.get("assigned_to") == current_user["user_id"]
    if not is_rev and not is_assignee:
        raise HTTPException(status_code=403, detail="Access denied.")

    completion = await _get_latest_pending_completion(task_id, db)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")

    res = await db.table("review_messages").insert({
        "task_completion_id": completion["id"],
        "sender_id": current_user["user_id"],
        "is_ai": False,
        "content": body.content,
    }).execute()

    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to save message.")

    # Notify the other party
    other_user_id = task["assigned_to"] if is_rev else project["leader_id"]
    asyncio.create_task(send_notification(
        user_id=other_user_id,
        type="task_review_clarification",
        title=f"New message: {task['title']}",
        message=body.content[:80],
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/leader/review",
    ))

    return res.data[0]


@router.post("/grant-review")
@limiter.limit("20/minute")
async def grant_review_permission(
    request: Request,
    project_id: str,
    body: GrantReviewRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Leader grants or revokes review permission for a member."""
    project = await _get_project_for_queue(project_id, db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    if current_user["user_id"] != project["leader_id"]:
        raise HTTPException(status_code=403, detail="Only the project leader can grant review permissions.")

    await db.table("project_members").update({"can_review": body.can_review}).eq("project_id", project_id).eq("user_id", body.user_id).execute()

    return {"user_id": body.user_id, "can_review": body.can_review}


@router.get("/{task_id}/draft-rejection")
@limiter.limit("10/minute")
async def draft_rejection_endpoint(
    request: Request,
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Generate a rejection draft using AI."""
    task, project = await _get_task_with_project(task_id, db)

    if not await _can_review(current_user["user_id"], task["project_id"], project["leader_id"], db):
        raise HTTPException(status_code=403, detail="Reviewers only.")

    completion = await _get_latest_pending_completion(task_id, db)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")
    triage = completion.get("triage_result") or {}

    from app.agents.review_agent import draft_rejection_reason
    reason = await draft_rejection_reason(task, triage)

    return {"draft": reason}


@router.get("/{task_id}/summary")
@limiter.limit("30/minute")
async def get_review_summary(
    request: Request,
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Generate a summary of the submission using AI."""
    task, project = await _get_task_with_project(task_id, db)

    if not await _can_review(current_user["user_id"], task["project_id"], project["leader_id"], db):
        raise HTTPException(status_code=403, detail="Reviewers only.")

    completion = await _get_latest_pending_completion(task_id, db)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")

    from app.agents.review_agent import summarise_submission
    result = await summarise_submission(task, completion, project)

    return result