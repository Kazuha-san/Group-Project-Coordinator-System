"""review.py — Routes for the human review workflow."""

import asyncio
import uuid
from datetime import datetime, timezone, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from app.core.auth import get_current_user
from app.core.limiter import limiter
from app.core.notifications import send_notification
from app.core.supabase import db
from app.core.memory import update_realtime_event

router = APIRouter()


# ── Helpers ───────────────────────────────────────────────────────────────────

def _utc_now():
    return datetime.now(timezone.utc).isoformat()

def _get_task(task_id: str) -> dict:
    res = db.table("tasks").select(
        "id, title, status, assigned_to, project_id, due_date, "
        "review_checklist, last_rejection_reason, correction_deadline"
    ).eq("id", task_id).maybe_single().execute()
    return res.data or {}

def _get_project(project_id: str) -> dict:
    res = db.table("projects").select("id, name, leader_id, deadline").eq("id", project_id).maybe_single().execute()
    return res.data or {}

def _is_reviewer(user_id: str, project_id: str, leader_id: str) -> bool:
    """Returns True if user is leader OR has can_review=true in this project."""
    if user_id == leader_id:
        return True
    res = db.table("project_members").select("can_review").eq("project_id", project_id).eq("user_id", user_id).maybe_single().execute()
    return bool((res.data or {}).get("can_review"))

def _get_latest_pending_completion(task_id: str) -> dict:
    res = (
        db.table("task_completions")
        .select("*")
        .eq("task_id", task_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(1)
        .maybe_single()
        .execute()
    )
    return res.data or {}


# ── Pydantic models ───────────────────────────────────────────────────────────

class ApproveRequest(BaseModel):
    pass  # No body needed — approval is a simple action

class RejectRequest(BaseModel):
    rejection_reason: str = Field(min_length=1, max_length=2000)
    correction_deadline: Optional[str] = Field(
        default=None,
        description="ISO date YYYY-MM-DD. If omitted, backend calculates it via AI."
    )

class GrantReviewRequest(BaseModel):
    user_id: str
    can_review: bool

class ReviewMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=2000)

class ClarifyRequest(BaseModel):
    pass  # Opens clarification chat on an existing completion


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/queue/{project_id}")
@limiter.limit("60/minute")
async def get_review_queue(request: Request, project_id: str, current_user: dict = Depends(get_current_user)):
    """Return all in_review tasks for this project that the current user can review
    and did not submit themselves."""
    project = _get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if not _is_reviewer(current_user["user_id"], project_id, project["leader_id"]):
        raise HTTPException(status_code=403, detail="You do not have review permissions for this project.")

    # Get all in_review tasks (exclude tasks the current user submitted)
    tasks_res = (
        db.table("tasks")
        .select("id, title, status, assigned_to, due_date, priority, tags, review_checklist, last_rejection_reason")
        .eq("project_id", project_id)
        .eq("status", "in_review")
        .execute()
    )
    tasks = tasks_res.data or []

    # For each task, attach its latest pending completion
    result = []
    for task in tasks:
        completion = _get_latest_pending_completion(task["id"])
        if not completion:
            continue
        # Exclude self-submissions from reviewer's own queue
        if completion.get("submitted_by") == current_user["user_id"]:
            continue

        # Attach submitter info
        submitter_res = db.table("users").select("id, name, avatar_url").eq("id", completion["submitted_by"]).maybe_single().execute()
        submitter = submitter_res.data or {}

        # Attach assignee info
        assignee_res = db.table("users").select("id, name, avatar_url").eq("id", task["assigned_to"]).maybe_single().execute()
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
@limiter.limit("30/minute")
async def approve_task(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Approve a task in_review → done."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    if task.get("status") != "in_review":
        raise HTTPException(status_code=400, detail="Task is not in review.")

    project = _get_project(task["project_id"])
    if not _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"]):
        raise HTTPException(status_code=403, detail="You do not have review permissions.")

    completion = _get_latest_pending_completion(task_id)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion report found.")

    # Cannot approve your own submission
    if completion.get("submitted_by") == current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You cannot approve your own submission.")

    now = _utc_now()

    # Update completion row
    db.table("task_completions").update({
        "status": "approved",
        "reviewed_by": current_user["user_id"],
        "reviewed_at": now,
        "review_decision": "approved",
        "updated_at": now,
    }).eq("id", completion["id"]).execute()

    # Move task to done
    db.table("tasks").update({
        "status": "done",
        "last_rejection_reason": None,
        "correction_deadline": None,
    }).eq("id", task_id).execute()

    # Notify the assignee
    reviewer_res = db.table("users").select("name").eq("id", current_user["user_id"]).maybe_single().execute()
    reviewer_name = (reviewer_res.data or {}).get("name", "Your reviewer")

    asyncio.create_task(send_notification(
        user_id=task["assigned_to"],
        type="task_review_approved",
        title=f"✓ Task approved: {task['title']}",
        message=f"Approved by {reviewer_name}. Great work!",
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/team/tasks",
    ))

    asyncio.create_task(update_realtime_event(
        project_id=task["project_id"],
        event={
            "type": "task_approved",
            "data": {"task_id": task_id, "title": task["title"]},
            "triggered_by": current_user.get("email", "User"),
            "timestamp": now,
        }
    ))

    return {"status": "approved", "task_id": task_id}


@router.post("/{task_id}/reject")
@limiter.limit("30/minute")
async def reject_task(request: Request, task_id: str, body: RejectRequest, current_user: dict = Depends(get_current_user)):
    """Reject a task in_review → in_progress with a correction window."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    if task.get("status") != "in_review":
        raise HTTPException(status_code=400, detail="Task is not in review.")

    project = _get_project(task["project_id"])
    if not _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"]):
        raise HTTPException(status_code=403, detail="You do not have review permissions.")

    completion = _get_latest_pending_completion(task_id)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion report found.")

    if completion.get("submitted_by") == current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You cannot reject your own submission.")

    now = _utc_now()
    today = date.today()

    # Calculate correction_deadline
    correction_deadline = body.correction_deadline
    if not correction_deadline:
        # AI calculates it (see review_agent.py Step 7).
        # For now use a safe fallback: min(3 days, days_until_project_deadline/2)
        try:
            from app.agents.review_agent import calculate_correction_window
            correction_days = await calculate_correction_window(task, project)
        except (ImportError, Exception):
            # Fallback formula until review_agent exists
            project_deadline = project.get("deadline")
            if project_deadline:
                try:
                    proj_dead = date.fromisoformat(project_deadline)
                    days_left = (proj_dead - today).days
                    correction_days = max(1, min(3, days_left // 2))
                except Exception:
                    correction_days = 2
            else:
                correction_days = 2

        from datetime import timedelta
        correction_deadline = (today + timedelta(days=correction_days)).isoformat()

    # Update completion row
    db.table("task_completions").update({
        "status": "rejected",
        "reviewed_by": current_user["user_id"],
        "reviewed_at": now,
        "review_decision": "rejected",
        "rejection_reason": body.rejection_reason,
        "updated_at": now,
    }).eq("id", completion["id"]).execute()

    # Move task back to in_progress with rejection info
    db.table("tasks").update({
        "status": "in_progress",
        "last_rejection_reason": body.rejection_reason,
        "correction_deadline": correction_deadline,
    }).eq("id", task_id).execute()

    # Notify the assignee with the correction window
    reviewer_res = db.table("users").select("name").eq("id", current_user["user_id"]).maybe_single().execute()
    reviewer_name = (reviewer_res.data or {}).get("name", "Your reviewer")

    asyncio.create_task(send_notification(
        user_id=task["assigned_to"],
        type="task_review_rejected",
        title=f"✗ Changes needed: {task['title']}",
        message=f"Rejected by {reviewer_name}. Please resubmit by {correction_deadline}. Reason: {body.rejection_reason[:100]}",
        project_id=task["project_id"],
        link=f"/project/{task['project_id']}/team/tasks",
    ))

    asyncio.create_task(update_realtime_event(
        project_id=task["project_id"],
        event={
            "type": "task_rejected",
            "data": {"task_id": task_id, "title": task["title"], "correction_deadline": correction_deadline},
            "triggered_by": current_user.get("email", "User"),
            "timestamp": now,
        }
    ))

    return {
        "status": "rejected",
        "task_id": task_id,
        "correction_deadline": correction_deadline,
        "rejection_reason": body.rejection_reason,
    }


@router.post("/{task_id}/clarify")
@limiter.limit("20/minute")
async def open_clarification(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Open a clarification chat on a pending completion. Task stays in_review."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    project = _get_project(task["project_id"])
    if not _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"]):
        raise HTTPException(status_code=403, detail="You do not have review permissions.")

    completion = _get_latest_pending_completion(task_id)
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
async def get_review_messages(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Get clarification chat messages for the latest completion of a task."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    project = _get_project(task["project_id"])
    is_rev = _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"])
    is_assignee = task.get("assigned_to") == current_user["user_id"]
    if not is_rev and not is_assignee:
        raise HTTPException(status_code=403, detail="Access denied.")

    completion = _get_latest_pending_completion(task_id)
    if not completion:
        return []

    msgs_res = (
        db.table("review_messages")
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
        sres = db.table("users").select("id, name, avatar_url").in_("id", sender_ids).execute()
        senders = {u["id"]: u for u in (sres.data or [])}

    return [{**m, "sender": senders.get(m["sender_id"])} for m in msgs]


@router.post("/{task_id}/messages")
@limiter.limit("30/minute")
async def send_review_message(request: Request, task_id: str, body: ReviewMessageRequest, current_user: dict = Depends(get_current_user)):
    """Send a message in the clarification chat for a task's completion."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    project = _get_project(task["project_id"])
    is_rev = _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"])
    is_assignee = task.get("assigned_to") == current_user["user_id"]
    if not is_rev and not is_assignee:
        raise HTTPException(status_code=403, detail="Access denied.")

    completion = _get_latest_pending_completion(task_id)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")

    res = db.table("review_messages").insert({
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
async def grant_review_permission(request: Request, project_id: str, body: GrantReviewRequest, current_user: dict = Depends(get_current_user)):
    """Leader grants or revokes review permission for a member."""
    project = _get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    if current_user["user_id"] != project["leader_id"]:
        raise HTTPException(status_code=403, detail="Only the project leader can grant review permissions.")

    db.table("project_members").update({"can_review": body.can_review}).eq("project_id", project_id).eq("user_id", body.user_id).execute()

    return {"user_id": body.user_id, "can_review": body.can_review}


@router.get("/{task_id}/draft-rejection")
@limiter.limit("10/minute")
async def draft_rejection_endpoint(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Generate a rejection draft using AI."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    project = _get_project(task["project_id"])
    if not _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"]):
        raise HTTPException(status_code=403, detail="Reviewers only.")

    completion = _get_latest_pending_completion(task_id)
    triage = completion.get("triage_result") or {}
    
    from app.agents.review_agent import draft_rejection_reason
    reason = await draft_rejection_reason(task, triage)
    
    return {"draft": reason}


@router.get("/{task_id}/summary")
@limiter.limit("30/minute")
async def get_review_summary(request: Request, task_id: str, current_user: dict = Depends(get_current_user)):
    """Generate a summary of the submission using AI."""
    task = _get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    project = _get_project(task["project_id"])
    if not _is_reviewer(current_user["user_id"], task["project_id"], project["leader_id"]):
        raise HTTPException(status_code=403, detail="Reviewers only.")

    completion = _get_latest_pending_completion(task_id)
    if not completion:
        raise HTTPException(status_code=404, detail="No pending completion found.")

    from app.agents.review_agent import summarise_submission
    result = await summarise_submission(task, completion, project)
    
    return result
