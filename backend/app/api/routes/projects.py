"""
projects.py — FastAPI routes for project creation and team management.

Routes:
    POST   /api/projects/create
    POST   /api/projects/{project_id}/members/add
    PATCH  /api/projects/{project_id}/members/transfer-leader
    PATCH  /api/projects/{project_id}/members/roles-skills
    DELETE /api/projects/{project_id}/members/{user_id}
"""

import os
import uuid
import httpx
import asyncio
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Depends, Request
from app.core.auth import get_current_user
from app.core.limiter import limiter
from app.core.progress import calc_project_progress, _completion_weight
from pydantic import BaseModel, Field

from app.core.project_utils import normalize_project_connectors
from app.core.database import get_db
from app.core.features import (
    GITHUB_CONNECTOR_ENABLED,
    GOOGLE_DRIVE_ENABLED,
)
from app.core.memory import update_realtime_event, initialize_project_memory
from app.core.notifications import send_notification, send_notification_to_leader


router = APIRouter()

ENV = os.environ.get("ENV", "development").lower()
VALIDATE_GITHUB_REPOS = os.environ.get(
    "VALIDATE_GITHUB_REPOS",
    "1" if ENV == "production" else "0",
).lower() in ("1", "true", "yes")


def _first_row(result):
    rows = getattr(result, "data", None)
    if isinstance(rows, list):
        return rows[0] if rows else None
    if isinstance(rows, dict):
        return rows
    return None


async def _count_result(query) -> int:
    result = await query.execute()
    count = getattr(result, "count", None)
    if count is not None:
        return count
    return len(getattr(result, "data", None) or [])


async def _project_task_counts(project_id: str, db) -> dict:
    total = await _count_result(
        db.table("tasks")
        .select("id", count="exact")
        .eq("project_id", project_id)
    )
    done = await _count_result(
        db.table("tasks")
        .select("id", count="exact")
        .eq("project_id", project_id)
        .in_("status", ["done", "completed"])
    )
    return {
        "total_tasks": total,
        "done_tasks": done,
    }


async def _project_member_count(project_id: str, db) -> int:
    return await _count_result(
        db.table("project_members")
        .select("user_id", count="exact")
        .eq("project_id", project_id)
    )


def _without_stored_counts(project: dict) -> dict:
    return {
        key: value
        for key, value in project.items()
        if key not in {"total_tasks", "done_tasks", "member_count"}
    }


async def _with_dynamic_counts(project: dict, db) -> dict:
    project_id = project.get("id")
    if not project_id:
        return _without_stored_counts(project)
    return {
        **_without_stored_counts(project),
        **await _project_task_counts(project_id, db),
        "member_count": await _project_member_count(project_id, db),
    }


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


async def _get_latest_github_snapshot(project_id: str, db) -> dict:
    row = _first_row(
        await db.table("ai_outputs")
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

async def _get_latest_drive_snapshot(project_id: str, db) -> dict:
    row = _first_row(
        await db.table("ai_outputs")
        .select("content, created_at")
        .eq("project_id", project_id)
        .eq("type", "drive_snapshot")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    content = (row or {}).get("content")
    return content if isinstance(content, dict) else {}


def _count_drive_changes_this_week(snapshot: dict) -> int:
    since = datetime.now(timezone.utc) - timedelta(days=7)
    count = 0
    for change in snapshot.get("recent_changes") or []:
        modified_at = _parse_date(change.get("modifiedTime"))
        if modified_at and modified_at >= since:
            count += 1
    return count


def _estimate_external_progress(snapshot: dict, source: str) -> int:
    if not isinstance(snapshot, dict):
        return 0

    if source == "github":
        commits = snapshot.get("commits") or []
        contributors = snapshot.get("contributors") or []
        pull_requests = snapshot.get("pull_requests") or []
        merged_prs = sum(1 for pr in pull_requests if pr.get("merged_at"))

        score = min(
            100,
            len(commits) * 4 + len(contributors) * 6 + merged_prs * 8,
        )
        return round(score)

    if source == "drive":
        recent_changes = snapshot.get("recent_changes") or []
        contributors = snapshot.get("contributors") or []

        progress_notes = 0
        tasks_mentioned = 0
        blockers = 0
        decisions = 0
        for change in recent_changes:
            extracted = change.get("extracted") or {}
            progress_notes += len(extracted.get("progress_notes") or [])
            tasks_mentioned += len(extracted.get("tasks_mentioned") or [])
            blockers += len(extracted.get("blockers") or [])
            decisions += len(extracted.get("decisions") or [])

        score = min(
            100,
            len(recent_changes) * 18 +
            len(contributors) * 8 +
            min(30, progress_notes * 12) +
            min(20, tasks_mentioned * 8) +
            min(12, blockers * 4) +
            min(12, decisions * 4)
        )

        if not recent_changes and snapshot.get("total_files", 0) > 0:
            score = max(score, 10)
        return round(score)

    return 0


def _merge_external_progress(github_progress: int, drive_progress: int) -> int:
    values = [v for v in (github_progress, drive_progress) if isinstance(v, (int, float)) and v >= 0]
    if not values:
        return 0
    return round(sum(values) / len(values))

# ── Pydantic schemas ──────────────────────────────────────────────────────────

class CreateProjectRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default="", max_length=1000)
    project_type: str = Field(default="software")
    connectors: dict = Field(default_factory=dict)
    deadline: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")          # YYYY-MM-DD
    leader_id: str         # UUID of the creating user
    ai_context: dict = Field(default_factory=dict)


class AddMemberRequest(BaseModel):
    user_id: Optional[str] = None
    email: Optional[str] = None


class TransferLeaderRequest(BaseModel):
    new_leader_id: str
    current_leader_id: str


class MemberRoleProfileUpdate(BaseModel):
    user_id: str
    role: str = "member"          # NEW — "member" or "admin"
    role_badge: str = ""
    skill_description: str = ""
    can_review: bool | None = None


_JOB_TITLE_SEP = " - "
_DB_ROLE_BADGES = frozenset({"Member", "Leader", "Admin"})


class UpdateMemberRolesRequest(BaseModel):
    members: list[MemberRoleProfileUpdate]


class UpdateConnectorsRequest(BaseModel):
    connectors: dict = Field(default_factory=dict)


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
@limiter.limit("60/minute")
async def get_user_projects(request: Request, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """List all projects that the current user belongs to (either as leader or member)."""
    user_id = current_user["user_id"]
    
    # 1. Fetch project memberships for this user
    memberships_res = (
        await db.table("project_members")
        .select("project_id, role")
        .eq("user_id", user_id)
        .execute()
    )
    
    if not memberships_res.data:
        return []
        
    project_ids = [m["project_id"] for m in memberships_res.data]
    
    # 2. Fetch full project data with members
    projects_res = (
        await db.table("projects")
        .select("*, project_members(role, can_review, users(id, name, avatar_url))")
        .in_("id", project_ids)
        .order("created_at", desc=True)
        .execute()
    )
    
    enriched_projects = []
    for p in (projects_res.data or []):
        enriched_projects.append(await _with_dynamic_counts(p, db))
        
    return enriched_projects


@router.get("/{project_id}")
@limiter.limit("60/minute")
async def get_project(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """Fetch a single project with all its members."""
    # Verify user is a member of the project
    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    proj_res = (
        await db.table("projects")
        .select("*, project_members(role, can_review, role_badge, skill_description, joined_at, users(id, name, email, avatar_url, github_username))")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )

    project = _first_row(proj_res)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return await _with_dynamic_counts(project, db)


@router.get("/{project_id}/dashboard")
@limiter.limit("60/minute")
async def get_project_dashboard(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """Aggregate real project dashboard stats from backend data."""
    project = _first_row(
        await db.table("projects")
        .select("id, name, deadline, leader_id, connectors, github_repo_url, drive_folder_url, project_type")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    tasks_res = (
        await db.table("tasks")
        .select("id, title, status, due_date, assigned_to, tags, users(id, name)")
        .eq("project_id", project_id)
        .execute()
    )
    tasks = tasks_res.data or []

    status_counts = {
        "todo": await _count_result(
            db.table("tasks")
            .select("id", count="exact")
            .eq("project_id", project_id)
            .eq("status", "todo")
        ),
        "in_progress": await _count_result(
            db.table("tasks")
            .select("id", count="exact")
            .eq("project_id", project_id)
            .eq("status", "in_progress")
        ),
        "done": await _count_result(
            db.table("tasks")
            .select("id", count="exact")
            .eq("project_id", project_id)
            .in_("status", ["done", "completed"])
        ),
    }
    total_tasks = await _count_result(
        db.table("tasks")
        .select("id", count="exact")
        .eq("project_id", project_id)
    )
    tasks_completed = status_counts["done"]
    
    # Use weighted progress calculation (tag + priority, verification, deadline)
    weighted_progress = round(calc_project_progress(tasks, project.get("project_type") or "software"), 2) if tasks else 0.0

    active_blockers_res = (
        await db.table("conflicts")
        .select("id")
        .eq("project_id", project_id)
        .neq("status", "resolved")
        .execute()
    )

    connectors = normalize_project_connectors(project)
    github_snapshot = {}
    drive_snapshot = {}
    commits_this_week = 0
    github_progress = 0
    drive_progress = 0

    if connectors.get("github"):
        github_snapshot = await _get_latest_github_snapshot(project_id, db)
        commits_this_week += _count_commits_this_week(github_snapshot)
        github_progress = _estimate_external_progress(github_snapshot, "github")

    if connectors.get("drive"):
        drive_snapshot = await _get_latest_drive_snapshot(project_id, db)
        commits_this_week += _count_drive_changes_this_week(drive_snapshot)
        drive_progress = _estimate_external_progress(drive_snapshot, "drive")

    external_progress = _merge_external_progress(github_progress, drive_progress)
    overall_progress = round(weighted_progress) if total_tasks else 0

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
        "externalProgress": external_progress,
        "githubProgress": github_progress,
        "driveProgress": drive_progress,
        "statusCounts": status_counts,
        "upcomingDeadlines": upcoming_deadlines,
    }


@router.post("/create")
@limiter.limit("10/minute")
async def create_project(request: Request, body: CreateProjectRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """Create a new project, validate connectors, and add the creator as leader."""

    leader_id = current_user["user_id"]
    if body.connectors.get("github") and not GITHUB_CONNECTOR_ENABLED:
        raise HTTPException(
            status_code=503,
            detail="GitHub integration is currently unavailable for this demo.",
        )
    if body.connectors.get("drive") and not GOOGLE_DRIVE_ENABLED:
        raise HTTPException(
            status_code=503,
            detail="Google Drive integration is currently unavailable for this demo.",
        )
    
    if ENV == "production":
        existing_led = await db.table("projects").select("id", count="exact").eq("leader_id", leader_id).execute()
        led_count = getattr(existing_led, "count", None) or len(existing_led.data or [])
        # Allow up to 2 projects per leader in production
        if led_count >= 2:
            raise HTTPException(
                status_code=403,
                detail="You can only lead two projects at a time. Delete an existing project to create a new one."
            )

    # 1. Validate GitHub repo URL if provided
    if body.connectors.get("github"):
        if VALIDATE_GITHUB_REPOS and not await _validate_github_repo(body.connectors["github"]):
            raise HTTPException(
                status_code=400,
                detail="GitHub repository not found or inaccessible. Please check the URL.",
            )

    project_id = str(uuid.uuid4())

    # 2. Insert project with flexible connectors storage
    insert_data = {
        "id":             project_id,
        "name":           body.name,
        "description":    body.description,
        "leader_id":      leader_id,
        "project_type":   body.project_type,
        "deadline":       body.deadline,
        "connectors":     body.connectors or {},
    }
    if body.connectors.get("github"):
        insert_data["github_repo_url"] = body.connectors["github"]
    if body.connectors.get("drive"):
        insert_data["drive_folder_url"] = body.connectors["drive"]

    proj_result = await db.table("projects").insert(insert_data).execute()
    if not proj_result.data:
        # Fallback for legacy schemas where the `connectors` JSON column is missing.
        insert_data.pop("connectors", None)
        proj_result = await db.table("projects").insert(insert_data).execute()

    if not proj_result.data:
        raise HTTPException(status_code=500, detail="Failed to create project")

    # 3. Add creator as leader in project_members
    await db.table("project_members").insert({
        "project_id": project_id,
        "user_id":    leader_id,
        "role":       "leader",
    }).execute()

    # 4. Propagate AI-derived context into the auto-created workspace row
    ai_context = body.ai_context or {}
    workspace_update = {}
    if ai_context.get("whatNeedsToBeBuilt"):
        workspace_update["deliverables"] = ai_context["whatNeedsToBeBuilt"]
    if workspace_update:
        await db.table("project_workspaces").update(workspace_update).eq("project_id", project_id).execute()

    asyncio.create_task(initialize_project_memory(project_id))

    return await _with_dynamic_counts(proj_result.data[0], db)


@router.post("/{project_id}/members/add")
@limiter.limit("20/minute")
async def add_member(request: Request, project_id: str, body: AddMemberRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """Add an existing user to a project as a member."""

    if not body.user_id and not body.email:
        raise HTTPException(status_code=400, detail="Provide a user_id or email")

    if body.user_id and body.email:
        raise HTTPException(status_code=400, detail="Provide only one of user_id or email")

    requester = (
        await db.table("project_members")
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
            await db.table("users")
            .select("id, name, email")
            .eq("email", target_email)
            .limit(1)
            .execute()
        )
    else:
        user_res = (
            await db.table("users")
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
        await db.table("project_members")
        .select("user_id")
        .eq("project_id", project_id)
        .eq("user_id", target_user_id)
        .limit(1)
        .execute()
    )
    if _first_row(existing):
        raise HTTPException(status_code=400, detail="User is already a member of this project")

    # 3. Insert
    await db.table("project_members").insert({
        "project_id": project_id,
        "user_id":    target_user_id,
        "role":       "member",
    }).execute()

    project_row = _first_row(
        await db.table("projects")
        .select("name")
        .eq("id", project_id)
        .limit(1)
        .execute()
    ) or {}
    leader_row = _first_row(
        await db.table("users")
        .select("name, email")
        .eq("id", current_user["user_id"])
        .limit(1)
        .execute()
    ) or {}
    project_name = project_row.get('name') or 'a project'
    adder_name = leader_row.get('name') or leader_row.get('email') or 'your project leader'

    asyncio.create_task(send_notification(
        user_id=target_user_id,
        type="member_joined",
        title=f"You have been added to {project_name}",
        message=f"Added by {adder_name}",
        project_id=project_id,
        link=f"/project/{project_id}/team/overview",
    ))

    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_joined",
        "data": { "member_id": target_user_id, "name": user_row.get("name") },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    # 4. Return updated project with members
    proj_res = (
        await db.table("projects")
        .select("*, project_members(role, can_review, role_badge, skill_description, joined_at, users(id, name, email, avatar_url, github_username))")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    project = _first_row(proj_res)
    return await _with_dynamic_counts(project, db)


@router.patch("/{project_id}/members/transfer-leader")
@limiter.limit("10/minute")
async def transfer_leader(request: Request, project_id: str, body: TransferLeaderRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    """Transfer project leadership from one member to another."""

    if body.current_leader_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the current leader can transfer leadership")

    # 1. Verify current_leader_id is actually the leader
    leader_check = (
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", body.current_leader_id)
        .limit(1)
        .execute()
    )
    leader_row = _first_row(leader_check)
    if not leader_row or leader_row.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the current leader can transfer leadership")

    # 2. Verify new_leader_id is an existing project member
    new_leader_check = (
        await db.table("project_members")
        .select("user_id")
        .eq("project_id", project_id)
        .eq("user_id", body.new_leader_id)
        .limit(1)
        .execute()
    )
    if not _first_row(new_leader_check):
        raise HTTPException(status_code=404, detail="New leader must be an existing project member")

    # 3. Demote old leader → member
    await db.table("project_members").update({"role": "member"}).eq(
        "project_id", project_id
    ).eq("user_id", body.current_leader_id).execute()

    # 4. Promote new leader
    await db.table("project_members").update({"role": "leader"}).eq(
        "project_id", project_id
    ).eq("user_id", body.new_leader_id).execute()

    # 5. Update projects table
    await db.table("projects").update({"leader_id": body.new_leader_id}).eq(
        "id", project_id
    ).execute()

    return {"success": True, "new_leader_id": body.new_leader_id}


@router.patch("/{project_id}/members/roles-skills")
@limiter.limit("20/minute")
async def update_member_roles_skills(
    request: Request,
    project_id: str,
    body: UpdateMemberRolesRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Update role badges and skill descriptions for project members. Leader only."""

    requester = (
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    requester_row = _first_row(requester)
    if not requester_row or requester_row.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the project leader can update member roles and skills")

    for member in body.members:
        membership = (
            await db.table("project_members")
            .select("role")
            .eq("project_id", project_id)
            .eq("user_id", member.user_id)
            .limit(1)
            .execute()
        )
        membership_row = _first_row(membership)
        if not membership_row:
            continue

        project_role = membership_row.get("role") or "member"

        # Don't allow changing the leader's role
        if project_role == "leader":
            continue

        # Determine the new DB role — only "member" or "admin" are settable
        requested_role = member.role.lower().strip()
        new_db_role = "admin" if requested_role == "admin" else "member"

        # Auto-derive can_review from role if not explicitly set
        new_can_review = member.can_review if member.can_review is not None else (new_db_role == "admin")

        db_role_badge = "Admin" if new_db_role == "admin" else "Member"

        submitted_badge = member.role_badge.strip()
        skill = member.skill_description.strip()
        if submitted_badge and submitted_badge not in _DB_ROLE_BADGES:
            skill = f"{submitted_badge}{_JOB_TITLE_SEP}{skill}" if skill else submitted_badge

        update_payload = {
            "role": new_db_role,
            "role_badge": db_role_badge,
            "skill_description": skill,
            "can_review": new_can_review,
        }

        await db.table("project_members").update(update_payload).eq(
            "project_id", project_id
        ).eq("user_id", member.user_id).execute()

    return {"success": True, "updated": len(body.members)}


@router.delete("/{project_id}/members/{user_id}")
@limiter.limit("20/minute")
async def remove_member(
    request: Request,
    project_id: str,
    user_id: str,
    requester_id: str | None = Query(default=None, description="Deprecated; requester is read from the auth token"),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Remove a member from the project. Only the leader can do this."""

    requester_id = current_user["user_id"]

    # 1. Verify requester is the leader
    requester = (
        await db.table("project_members")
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
        await db.table("project_members")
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
    await db.table("project_members").delete().eq("project_id", project_id).eq(
        "user_id", user_id
    ).execute()

    asyncio.create_task(send_notification(
        user_id=user_id,
        type="member_removed",
        title="You have been removed from a project",
        message="Your project leader has removed you from this project.",
        project_id=project_id,
        link=f"/inbox",
    ))
    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_left",
        "data": { "member_id": user_id },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    return {"success": True}


@router.delete("/{project_id}/leave")
@limiter.limit("10/minute")
async def leave_project(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Allow a non-leader member to leave a project."""

    user_id = current_user["user_id"]

    membership = (
        await db.table("project_members")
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

    await db.table("project_members").delete().eq("project_id", project_id).eq(
        "user_id", user_id
    ).execute()

    asyncio.create_task(send_notification_to_leader(
        project_id=project_id,
        type="member_left",
        title="A team member left the project",
        message=current_user.get("email"),
        link=f"/project/{project_id}/leader/team",
    ))

    asyncio.create_task(update_realtime_event(project_id, {
        "type": "member_left",
        "data": { "member_id": user_id },
        "triggered_by": current_user.get('email', 'User'),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }))

    return {"success": True}


@router.patch("/{project_id}/connectors")
@limiter.limit("10/minute")
async def update_project_connectors(
    request: Request,
    project_id: str,
    body: UpdateConnectorsRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Update project's connectors (leader-only).

    Validates GitHub repo when provided and writes connectors + canonical urls.
    """
    project = _first_row(
        await db.table("projects")
        .select("id, leader_id, connectors")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user["user_id"] != project.get("leader_id"):
        raise HTTPException(status_code=403, detail="Only the project leader can update connectors")

    connectors = body.connectors or {}

    if connectors.get("github") and not GITHUB_CONNECTOR_ENABLED:
        raise HTTPException(
            status_code=503,
            detail="GitHub integration is currently unavailable for this demo.",
        )
    if connectors.get("drive") and not GOOGLE_DRIVE_ENABLED:
        raise HTTPException(
            status_code=503,
            detail="Google Drive integration is currently unavailable for this demo.",
        )

    # Validate GitHub repo if present and non-empty
    if connectors.get("github"):
        if VALIDATE_GITHUB_REPOS and not await _validate_github_repo(connectors["github"]):
            raise HTTPException(status_code=400, detail="GitHub repository not found or inaccessible. Please check the URL.")

    update_data = {
        "connectors": connectors,
        "github_repo_url": connectors.get("github") or None,
        "drive_folder_url": connectors.get("drive") or None,
    }

    res = await db.table("projects").update(update_data).eq("id", project_id).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to update connectors")

    updated = _first_row(res)
    return {
        "connectors": updated.get("connectors") or {},
        "github_repo_url": updated.get("github_repo_url"),
        "drive_folder_url": updated.get("drive_folder_url"),
    }