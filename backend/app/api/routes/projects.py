"""
projects.py — FastAPI routes for project creation and team management.

Routes:
    POST   /api/projects/create
    POST   /api/projects/{project_id}/members/add
    PATCH  /api/projects/{project_id}/members/transfer-leader
    DELETE /api/projects/{project_id}/members/{user_id}
"""

import os
import uuid
import httpx
import asyncio
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Depends
from app.core.auth import get_current_user
from pydantic import BaseModel, Field

from app.core.supabase import db
from app.core.memory import update_realtime_event, initialize_project_memory

router = APIRouter()

ENV = os.environ.get("ENV", "development").lower()
VALIDATE_GITHUB_REPOS = os.environ.get(
    "VALIDATE_GITHUB_REPOS",
    "1" if ENV == "production" else "0",
).lower() in ("1", "true", "yes")


def _first_row(result):
    rows = getattr(result, "data", None) or []
    return rows[0] if rows else None


def _parse_date(value: str | None):
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
    except ValueError:
        try:
            return datetime.strptime(str(value), "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            return None


def _deadline_item(title: str, due_date: str, team: str, urgent_threshold_days: int = 7) -> dict:
    parsed = _parse_date(due_date)
    if not parsed:
        return {}
    now = datetime.now(timezone.utc)
    days_remaining = (parsed.date() - now.date()).days
    return {
        "title": title,
        "team": team,
        "due_date": due_date,
        "month": parsed.strftime("%b"),
        "day": parsed.strftime("%d").lstrip("0"),
        "urgent": days_remaining <= urgent_threshold_days,
        "days_remaining": days_remaining,
    }


def _get_latest_github_snapshot(project_id: str) -> dict:
    row = _first_row(
        db.table("ai_outputs")
        .select("content, created_at")
        .eq("project_id", project_id)
        .eq("type", "github_snapshot")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    content = (row or {}).get("content")
    return content if isinstance(content, dict) else {}


def _count_commits_this_week(snapshot: dict) -> int:
    since = datetime.now(timezone.utc) - timedelta(days=7)
    count = 0
    for commit in snapshot.get("commits") or []:
        committed_at = _parse_date(commit.get("committed_at"))
        if committed_at and committed_at >= since:
            count += 1
    return count


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class CreateProjectRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default="", max_length=1000)
    project_type: str = Field(default="software", pattern="^(software|research|business|other)$")
    github_repo_url: Optional[str] = Field(default="", max_length=300)
    drive_folder_url: Optional[str] = Field(default="", max_length=300)
    deadline: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")          # YYYY-MM-DD
    leader_id: str         # UUID of the creating user


class AddMemberRequest(BaseModel):
    user_id: Optional[str] = None
    email: Optional[str] = None


class TransferLeaderRequest(BaseModel):
    new_leader_id: str
    current_leader_id: str


# ── GitHub validation ─────────────────────────────────────────────────────────

async def _validate_github_repo(repo_url: str) -> bool:
    """Return True if the GitHub repo URL resolves to a real public/accessible repo."""
    try:
        parts = repo_url.rstrip("/").split("/")
        if len(parts) < 2:
            return False
        owner, repo = parts[-2], parts[-1]
        
        headers = {"Accept": "application/vnd.github.v3+json"}
        token = os.environ.get("GITHUB_TOKEN")
        if token:
            headers["Authorization"] = f"token {token.strip()}"
            
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}",
                headers=headers,
            )
        return resp.status_code == 200
    except Exception:
        return False


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("")
async def get_user_projects(current_user: dict = Depends(get_current_user)):
    """List all projects that the current user belongs to (either as leader or member)."""
    user_id = current_user["user_id"]
    
    # 1. Fetch project memberships for this user
    memberships_res = (
        db.table("project_members")
        .select("project_id, role")
        .eq("user_id", user_id)
        .execute()
    )
    
    if not memberships_res.data:
        return []
        
    project_ids = [m["project_id"] for m in memberships_res.data]
    
    # 2. Fetch full project data with members
    projects_res = (
        db.table("projects")
        .select("*, project_members(role, users(id, name, avatar_url))")
        .in_("id", project_ids)
        .order("created_at", desc=True)
        .execute()
    )
    
    # 3. Dynamically count task stats to bypass RLS securely
    tasks_res = (
        db.table("tasks")
        .select("project_id, status")
        .in_("project_id", project_ids)
        .execute()
    )
    
    tasks_by_project = {}
    for t in (tasks_res.data or []):
        p_id = t["project_id"]
        tasks_by_project.setdefault(p_id, []).append(t)
        
    enriched_projects = []
    for p in (projects_res.data or []):
        p_tasks = tasks_by_project.get(p["id"], [])
        total = len(p_tasks)
        done = len([t for t in p_tasks if t["status"] in ("done", "completed")])
        enriched_projects.append({
            **p,
            "total_tasks": total,
            "done_tasks": done,
        })
        
    return enriched_projects


@router.get("/{project_id}")
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    """Fetch a single project with all its members."""
    proj_res = (
        db.table("projects")
        .select("*, project_members(role, joined_at, users(id, name, email, avatar_url, github_username))")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )

    project = _first_row(proj_res)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project


@router.get("/{project_id}/dashboard")
async def get_project_dashboard(project_id: str, current_user: dict = Depends(get_current_user)):
    """Aggregate real project dashboard stats from backend data."""
    project = _first_row(
        db.table("projects")
        .select("id, name, deadline, leader_id")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    membership = _first_row(
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    tasks_res = (
        db.table("tasks")
        .select("id, title, status, due_date, assigned_to, users(id, name)")
        .eq("project_id", project_id)
        .execute()
    )
    tasks = tasks_res.data or []

    status_counts = {
        "todo": len([task for task in tasks if task.get("status") == "todo"]),
        "in_progress": len([task for task in tasks if task.get("status") == "in_progress"]),
        "done": len([task for task in tasks if task.get("status") in ("done", "completed")]),
    }
    total_tasks = len(tasks)
    tasks_completed = status_counts["done"]
    overall_progress = round((tasks_completed / total_tasks) * 100) if total_tasks else 0

    active_blockers_res = (
        db.table("conflicts")
        .select("id")
        .eq("project_id", project_id)
        .neq("status", "resolved")
        .execute()
    )

    snapshot = _get_latest_github_snapshot(project_id)
    commits_this_week = _count_commits_this_week(snapshot)

    today = datetime.now(timezone.utc).date()
    task_deadlines = []
    for task in tasks:
        if task.get("status") in ("done", "completed"):
            continue
        due = _parse_date(task.get("due_date"))
        if not due or due.date() < today:
            continue
        assignee = (task.get("users") or {}).get("name") or "Unassigned"
        item = _deadline_item(task.get("title") or "Task due", task.get("due_date"), assignee)
        if item:
            task_deadlines.append(item)

    project_deadline = _deadline_item(
        f"{project.get('name', 'Project')} deadline",
        project.get("deadline"),
        "Project milestone",
        urgent_threshold_days=10,
    )
    upcoming_deadlines = sorted(
        [*task_deadlines, *([project_deadline] if project_deadline else [])],
        key=lambda item: item.get("days_remaining", 10**9),
    )[:6]

    return {
        "project_id": project_id,
        "project_name": project.get("name"),
        "tasksCompleted": tasks_completed,
        "totalTasks": total_tasks,
        "activeBlockers": len(active_blockers_res.data or []),
        "commitsThisWeek": commits_this_week,
        "overallProgress": overall_progress,
        "statusCounts": status_counts,
        "upcomingDeadlines": upcoming_deadlines,
    }


@router.post("/create")
async def create_project(body: CreateProjectRequest, current_user: dict = Depends(get_current_user)):
    """Create a new project, validate the GitHub/Drive repo, and add the creator as leader."""

    leader_id = current_user["user_id"]

    # 1. Validate GitHub repo URL only for software projects when enabled
    if body.project_type == "software":
        if not body.github_repo_url:
            raise HTTPException(
                status_code=400,
                detail="GitHub repository URL is required for Software Development projects",
            )
        if VALIDATE_GITHUB_REPOS and not await _validate_github_repo(body.github_repo_url):
            raise HTTPException(
                status_code=400,
                detail="GitHub repository not found or inaccessible. Please check the URL.",
            )
    else:
        # For non-software projects, Drive folder URL is required
        if not body.drive_folder_url:
            raise HTTPException(
                status_code=400,
                detail="Google Drive folder URL is required for non-Software projects",
            )

    project_id = str(uuid.uuid4())

    # 2. Insert project
    proj_result = db.table("projects").insert({
        "id":             project_id,
        "name":           body.name,
        "description":    body.description,
        "leader_id":      leader_id,
        "project_type":   body.project_type,
        "github_repo_url": body.github_repo_url or None,
        "drive_folder_url": body.drive_folder_url or None,
        "deadline":       body.deadline,
    }).execute()

    if not proj_result.data:
        raise HTTPException(status_code=500, detail="Failed to create project")

    # 3. Add creator as leader in project_members
    db.table("project_members").insert({
        "project_id": project_id,
        "user_id":    leader_id,
        "role":       "leader",
    }).execute()

    asyncio.create_task(initialize_project_memory(project_id))

    return proj_result.data[0]


@router.post("/{project_id}/members/add")
async def add_member(project_id: str, body: AddMemberRequest, current_user: dict = Depends(get_current_user)):
    """Add an existing user to a project as a member."""

    if not body.user_id and not body.email:
        raise HTTPException(status_code=400, detail="Provide a user_id or email")

    if body.user_id and body.email:
        raise HTTPException(status_code=400, detail="Provide only one of user_id or email")

    requester = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )

    requester_row = _first_row(requester)
    if not requester_row or requester_row.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the project leader can add members")

    target_email = body.email.strip().lower() if body.email else None
    target_user_id = body.user_id

    if target_email:
        user_res = (
            db.table("users")
            .select("id, name, email")
            .eq("email", target_email)
            .limit(1)
            .execute()
        )
    else:
        user_res = (
            db.table("users")
            .select("id, name, email")
            .eq("id", target_user_id)
            .limit(1)
            .execute()
        )

    user_row = _first_row(user_res)
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")

    target_user_id = user_row["id"]

    # 2. Check not already a member
    existing = (
        db.table("project_members")
        .select("user_id")
        .eq("project_id", project_id)
        .eq("user_id", target_user_id)
        .limit(1)
        .execute()
    )
    if _first_row(existing):
        raise HTTPException(status_code=400, detail="User is already a member of this project")

    # 3. Insert
    db.table("project_members").insert({
        "project_id": project_id,
        "user_id":    target_user_id,
        "role":       "member",
    }).execute()

    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_joined",
        "data": { "member_id": target_user_id, "name": user_row.get("name") },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    # 4. Return updated member list
    members_res = (
        db.table("project_members")
        .select("role, joined_at, users(id, name, email, avatar_url, github_username)")
        .eq("project_id", project_id)
        .execute()
    )
    return members_res.data or []


@router.patch("/{project_id}/members/transfer-leader")
async def transfer_leader(project_id: str, body: TransferLeaderRequest, current_user: dict = Depends(get_current_user)):
    """Transfer project leadership from one member to another."""

    if body.current_leader_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the current leader can transfer leadership")

    # 1. Verify current_leader_id is actually the leader
    leader_check = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", body.current_leader_id)
        .limit(1)
        .execute()
    )
    leader_row = _first_row(leader_check)
    if not leader_row or leader_row.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the current leader can transfer leadership")

    # 2. Demote old leader → member
    db.table("project_members").update({"role": "member"}).eq(
        "project_id", project_id
    ).eq("user_id", body.current_leader_id).execute()

    # 3. Promote new leader
    db.table("project_members").update({"role": "leader"}).eq(
        "project_id", project_id
    ).eq("user_id", body.new_leader_id).execute()

    # 4. Update projects table
    db.table("projects").update({"leader_id": body.new_leader_id}).eq(
        "id", project_id
    ).execute()

    return {"success": True, "new_leader_id": body.new_leader_id}


@router.delete("/{project_id}/members/{user_id}")
async def remove_member(
    project_id: str,
    user_id: str,
    requester_id: str | None = Query(default=None, description="Deprecated; requester is read from the auth token"),
    current_user: dict = Depends(get_current_user),
):
    """Remove a member from the project. Only the leader can do this."""

    requester_id = current_user["user_id"]

    # 1. Verify requester is the leader
    requester = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", requester_id)
        .limit(1)
        .execute()
    )
    requester_row = _first_row(requester)
    if not requester_row or requester_row.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the project leader can remove members")

    # 2. Cannot remove yourself (the leader)
    if user_id == requester_id:
        raise HTTPException(status_code=400, detail="You cannot remove yourself as leader. Transfer leadership first.")

    # 3. Cannot remove another leader (safety check)
    target = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    target_row = _first_row(target)
    if target_row and target_row.get("role") == "leader":
        raise HTTPException(status_code=400, detail="Cannot remove the project leader")

    # 4. Delete
    db.table("project_members").delete().eq("project_id", project_id).eq(
        "user_id", user_id
    ).execute()

    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_left",
        "data": { "member_id": user_id },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    return {"success": True}


@router.delete("/{project_id}/leave")
async def leave_project(
    project_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Allow a non-leader member to leave a project."""

    user_id = current_user["user_id"]

    membership = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    membership_row = _first_row(membership)

    if not membership_row:
        raise HTTPException(status_code=404, detail="You are not a member of this project")

    if membership_row.get("role") == "leader":
        raise HTTPException(status_code=400, detail="Leaders must transfer ownership before leaving")

    db.table("project_members").delete().eq("project_id", project_id).eq(
        "user_id", user_id
    ).execute()

    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_left",
        "data": { "member_id": user_id },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    return {"success": True}
