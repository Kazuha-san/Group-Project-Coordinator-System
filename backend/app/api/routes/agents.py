"""agents.py — FastAPI routes for AI agent insights and project intelligence."""

from __future__ import annotations

import asyncio
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Query, Header
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel

from app.core.auth import get_current_user
from app.core.limiter import limiter
from app.core.notifications import send_notification_to_leader
from app.core.database import get_db
from app.core.groq_client import GroqBudgetExceeded

from app.agents.bottleneck import run_bottleneck_agent
from app.agents.deadline import run_deadline_agent
from app.agents.health_agent import run_health_agent
from app.agents.summary import run_summary_agent
from app.agents.leader_next_step import run_leader_next_step_agent
from app.agents.step_generator import stream_steps_for_member, generate_steps_for_member
from app.core.scheduler import (
    poll_project_deadlines,
    poll_all_projects,
)
from app.core.insights_bundle import get_or_build_bundle

router = APIRouter()
AI_REQUEST_TIMEOUT_SECONDS = float(os.environ.get("AI_REQUEST_TIMEOUT_SECONDS", "60"))
AI_STREAM_TIMEOUT_SECONDS = float(os.environ.get("AI_STREAM_TIMEOUT_SECONDS", "60"))


class StepsRequest(BaseModel):
    """Request body for /steps/{project_id} endpoint."""
    user_id: str


class NextStepRequest(BaseModel):
    """Request body for /steps/{project_id}/next endpoint."""
    user_id: str


async def _get_project(project_id: str, db) -> dict:
    result = (
        await db.table("projects")
        .select("id, name, leader_id")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return result.data or {}


async def _ensure_project_member(project_id: str, user_id: str, db) -> dict:
    result = (
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    membership = result.data or {}
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")
    return membership


async def _get_latest_github_snapshot(project_id: str, db) -> dict:
    """Get the latest GitHub snapshot for a project."""
    result = (
        await db.table("ai_outputs")
        .select("content, created_at")
        .eq("project_id", project_id)
        .eq("type", "github_snapshot")
        .order("created_at", desc=True)
        .limit(1)
        .maybe_single()
        .execute()
    )
    if result is None:
        return {}
    row = result.data or {}
    content = row.get("content")
    return content if isinstance(content, dict) else {}


def verify_trigger_secret(x_trigger_secret: str):
    expected = os.environ.get("TRIGGER_SECRET")
    if not expected or x_trigger_secret != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")


def _is_ai_service_unavailable(exc: Exception) -> bool:
    """Return whether an AI provider error is likely transient or rate-limited."""
    status_code = getattr(exc, "status_code", None)
    if status_code in (429, 500, 502, 503, 504):
        return True
    msg = str(exc).lower()
    return any(
        marker in msg
        for marker in ("429", "500", "502", "503", "504", "unavailable", "overloaded", "rate limit")
    )


# ==========================================
# TRIGGER ENDPOINTS (server-to-server, used by scheduled jobs / GitHub Actions)
# ==========================================

@router.post("/trigger/bottleneck")
@limiter.limit("1/minute")
async def trigger_bottleneck(request: Request, x_trigger_secret: str = Header(None), db = Depends(get_db)):
    verify_trigger_secret(x_trigger_secret)

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return {"status": "triggered", "agent": "bottleneck", "message": "No projects found"}

    for project in projects:
        try:
            await get_or_build_bundle(project["id"], force=True, notify=True)
        except Exception:
            # Keep going even if one project fails
            continue

    return {"status": "triggered", "agent": "bottleneck", "project_count": len(projects)}


@router.post("/trigger/summary")
@limiter.limit("1/minute")
async def trigger_summary(request: Request, x_trigger_secret: str = Header(None), db = Depends(get_db)):
    verify_trigger_secret(x_trigger_secret)

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return {"status": "triggered", "agent": "summary", "message": "No projects found"}

    for project in projects:
        try:
            await get_or_build_bundle(project["id"], force=True, notify=True)
        except Exception:
            # Keep going even if one project fails
            continue

    return {"status": "triggered", "agent": "summary", "project_count": len(projects)}


@router.post("/trigger/deadline")
@limiter.limit("1/minute")
async def trigger_deadline(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_project_deadlines()
    return {"status": "triggered", "agent": "deadline"}


@router.post("/trigger/github-poll")
@limiter.limit("1/minute")
async def trigger_github_poll(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_all_projects()
    return {"status": "triggered", "agent": "github-poll"}


@router.post("/trigger/health")
@limiter.limit("1/minute")
async def trigger_health(request: Request, x_trigger_secret: str = Header(None), db = Depends(get_db)):
    verify_trigger_secret(x_trigger_secret)

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return {"status": "triggered", "agent": "health", "message": "No projects found"}

    for project in projects:
        try:
            await run_health_agent(project["id"])
        except Exception:
            # Keep going even if one project fails
            continue

    return {"status": "triggered", "agent": "health", "project_count": len(projects)}


# ==========================================
# BOTTLENECK
# ==========================================

@router.get("/bottleneck/{project_id}")
@limiter.limit("3/minute")
async def get_bottleneck(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    try:
        result = await run_bottleneck_agent(project_id)
        return result or {}
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Bottleneck analysis is temporarily unavailable.") from exc


# ==========================================
# DEADLINE
# ==========================================

@router.get("/deadline/{project_id}")
@limiter.limit("3/minute")
async def get_deadline(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    try:
        result = await run_deadline_agent(project_id)
        return result or {}
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Timeline analysis is temporarily unavailable.") from exc


# ==========================================
# HEALTH
# ==========================================

@router.get("/health/{project_id}")
@limiter.limit("3/minute")
async def get_health(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    try:
        result = await run_health_agent(project_id)
        return result or {}
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Health analysis is temporarily unavailable.") from exc


# ==========================================
# SUMMARY
# ==========================================

@router.get("/summary/{project_id}")
@limiter.limit("3/minute")
async def get_summary(
    request: Request,
    project_id: str,
    summary_type: str = Query("leader"),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    if summary_type not in {"leader", "member", "leader_tasks"}:
        raise HTTPException(status_code=400, detail="summary_type must be 'leader', 'member', or 'leader_tasks'")

    if summary_type == "member":
        from app.core.tokens import check_and_increment
        await check_and_increment(current_user["user_id"], "task_summary")

    try:
        result = await run_summary_agent(
            project_id,
            summary_type=summary_type,
            user_id=current_user["user_id"] if summary_type == "member" else None,
        )
        return result or {}
    except HTTPException:
        raise
    except Exception as exc:
        if _is_ai_service_unavailable(exc):
            return JSONResponse(content={
                "summary": "AI is temporarily unavailable. Please try again in a moment.",
                "service_unavailable": True,
            })
        raise HTTPException(status_code=500, detail=str(exc))


# ==========================================
# LEADER NEXT STEP
# ==========================================

@router.get("/steps/{project_id}")
@limiter.limit("3/minute")
async def get_steps(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    try:
        return await run_leader_next_step_agent(project_id)
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Leader guidance is temporarily unavailable.") from exc


@router.post("/steps/{project_id}/next")
@limiter.limit("3/minute")
async def get_next_steps(
    request: Request,
    project_id: str,
    body: StepsRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    if body.user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only request your own steps")

    try:
        return await run_leader_next_step_agent(project_id)
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Leader guidance is temporarily unavailable.") from exc


# ==========================================
# LEADER NEXT STEP (AI insight)
# ==========================================

@router.get("/leader-next-step/{project_id}")
@limiter.limit("3/minute")
async def get_leader_next_step(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Generate AI-powered next step recommendation for the project leader."""
    await _ensure_project_member(project_id, current_user["user_id"], db)
    try:
        task_count_res = await db.table("tasks").select("id", count="exact").eq("project_id", project_id).execute()
        task_count = task_count_res.count or 0
        if task_count == 0:
            return JSONResponse(content={
                "message": "No tasks found. Add tasks to the project before generating leader guidance.",
                "next_step": None,
            })

        result = await asyncio.wait_for(run_leader_next_step_agent(project_id), timeout=AI_REQUEST_TIMEOUT_SECONDS)
        return JSONResponse(content={"next_step": result})
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Leader guidance generation timed out. Please try again in a moment.")
    except GroqBudgetExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    except HTTPException:
        raise
    except Exception as exc:
        if _is_ai_service_unavailable(exc):
            return JSONResponse(content={
                "next_step": None,
                "service_unavailable": True,
                "message": "AI is temporarily unavailable. Please try again in a moment.",
            })
        raise HTTPException(status_code=500, detail=str(exc))


# ==========================================
# MEMBER STEPS (streaming + generate + context-to-todos)
# ==========================================

@router.get("/steps/{project_id}/{user_id}")
@limiter.limit("3/minute")
async def stream_steps(
    request: Request,
    project_id: str,
    user_id: str,
    focus: str | None = Query(None),
    mode: str | None = Query(None),
    task_id: str | None = Query(None),
    task_title: str | None = Query(None),
    task_description: str | None = Query(None),
    task_status: str | None = Query(None),
    task_due_date: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    if user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only stream steps for yourself")

    await _ensure_project_member(project_id, current_user["user_id"], db)

    from app.core.tokens import check_cooldown, check_and_increment, update_cooldown

    request_mode = mode or request.query_params.get("mode", "buddy_checkin")
    if request_mode == "buddy_checkin":
        await check_cooldown(user_id, "buddy_checkin")
        await check_and_increment(user_id, "buddy_checkin")
        await update_cooldown(user_id, "buddy_checkin", project_id)
    elif request_mode == "member_steps":
        await check_and_increment(user_id, "step_generator")

    async def streamer():
        try:
            async with asyncio.timeout(AI_STREAM_TIMEOUT_SECONDS):
                async for chunk in stream_steps_for_member(
                    project_id,
                    user_id,
                    focus,
                    mode,
                    task_id,
                    task_title,
                    task_description,
                    task_status,
                    task_due_date,
                ):
                    yield chunk
        except asyncio.TimeoutError:
            yield "\n[ERROR] AI response timed out. Please try a shorter request."
        except Exception as exc:
            yield f"\n[ERROR] {str(exc)}"

    return StreamingResponse(streamer(), media_type="text/plain; charset=utf-8")


@router.get("/steps/generate/{project_id}/{user_id}")
@limiter.limit("3/minute")
async def generate_steps(
    request: Request,
    project_id: str,
    user_id: str,
    focus: str | None = Query(None),
    mode: str | None = Query(None),
    task_id: str | None = Query(None),
    task_title: str | None = Query(None),
    task_description: str | None = Query(None),
    task_status: str | None = Query(None),
    task_due_date: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    if user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only generate steps for yourself")

    await _ensure_project_member(project_id, current_user["user_id"], db)

    from app.core.tokens import check_cooldown, check_and_increment, update_cooldown

    request_mode = mode or request.query_params.get("mode", "buddy_checkin")
    if request_mode == "buddy_checkin":
        await check_cooldown(user_id, "buddy_checkin")
        await check_and_increment(user_id, "buddy_checkin")
        await update_cooldown(user_id, "buddy_checkin", project_id)
    elif request_mode == "member_steps":
        await check_and_increment(user_id, "step_generator")

    try:
        result = await asyncio.wait_for(
            generate_steps_for_member(
                project_id,
                user_id,
                focus,
                mode,
                task_id,
                task_title,
                task_description,
                task_status,
                task_due_date,
            ),
            timeout=AI_REQUEST_TIMEOUT_SECONDS,
        )
        return JSONResponse(content={"text": result})
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="AI generation timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        if _is_ai_service_unavailable(exc):
            return JSONResponse(content={
                "text": "",
                "service_unavailable": True,
                "message": "AI is temporarily unavailable. Please try again in a moment.",
            })
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/steps/generate/context-to-todos/{project_id}/{user_id}")
@limiter.limit("3/minute")
async def generate_context_to_todos(
    request: Request,
    project_id: str,
    user_id: str,
    task_title: str | None = Query(None),
    task_description: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Generate cleaned todo list from pasted context for a specific task."""
    if user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only generate steps for yourself")

    await _ensure_project_member(project_id, current_user["user_id"], db)

    from app.core.tokens import check_and_increment
    await check_and_increment(user_id, "context_to_checklist")

    try:
        body = await request.json()
        raw_input = body.get("raw_input", "")

        result = await asyncio.wait_for(
            generate_steps_for_member(
                project_id,
                user_id,
                focus=raw_input,
                mode="context_to_todos",
                task_title=task_title,
                task_description=task_description,
            ),
            timeout=AI_REQUEST_TIMEOUT_SECONDS,
        )
        return JSONResponse(content={"text": result})
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="AI generation timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        if _is_ai_service_unavailable(exc):
            return JSONResponse(content={
                "text": "",
                "service_unavailable": True,
                "message": "AI is temporarily unavailable. Please try again in a moment.",
            })
        raise HTTPException(status_code=500, detail=str(exc))


# ==========================================
# MEMBER PROGRESS
# ==========================================

@router.get("/member-progress/{project_id}")
@limiter.limit("6/minute")
async def get_member_progress(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Get per-member task progress with new 4-score breakdown."""
    await _ensure_project_member(project_id, current_user["user_id"], db)
    try:
        # Fetch project members with user details and role info
        members_res = (
            await db.table("project_members")
            .select("user_id, role, role_badge, skill_description, users(id, name, email, github_username)")
            .eq("project_id", project_id)
            .execute()
        )
        members = members_res.data or []

        # Fetch all tasks for the project
        tasks_res = (
            await db.table("tasks")
            .select("id, title, status, due_date, assigned_to, priority, created_at")
            .eq("project_id", project_id)
            .execute()
        )
        tasks = tasks_res.data or []

        # Fetch GitHub snapshot for activity scoring
        github_snapshot = await _get_latest_github_snapshot(project_id, db)

        # Get member roles from project_members
        member_roles = {m["user_id"]: m.get("role", "developer") for m in members}

        # Calculate progress for each member
        member_progress_list = []
        for member in members:
            user_id = member.get("user_id")
            member_role = member_roles.get(user_id, "developer")
            member_tasks = [t for t in tasks if t.get("assigned_to") == user_id]

            # Safely access joined user data; Supabase may return None for missing relations.
            member_user = member.get("users") or {}

            # Get GitHub username for filtering events
            github_username = (member_user.get("github_username") or "").lower()
            member_name = (member_user.get("name") or "").lower()

            # Extract relevant GitHub events for this member
            member_github_events = []
            if member_role != "non_developer":
                commits = github_snapshot.get("commits") or []
                pull_requests = github_snapshot.get("pull_requests") or []

                # Filter commits for this user. GitHub 'PushEvent' is not scored
                # by our activity index, so treat matching commits as lightweight
                # `PullRequestReviewEvent` (action: reviewed) to conservatively
                # register activity (+1) without inflating merged PR scores.
                for commit in commits:
                    author_login = ((commit.get("author") or {}).get("login") or "").lower()
                    author_name = ((commit.get("author") or {}).get("name") or "").lower()
                    if author_login == github_username or (member_name and author_name in member_name):
                        member_github_events.append({
                            "type": "PullRequestReviewEvent",
                            "action": "reviewed",
                        })

                # Filter PRs for this user (PullRequestEvent)
                for pr in pull_requests:
                    pr_user = pr.get("user", {})
                    pr_login = (pr_user.get("login") or "").lower()
                    if pr_login == github_username or (member_name and pr_login in member_name):
                        # Merged PRs get +3
                        member_github_events.append({
                            "type": "PullRequestEvent",
                            "action": "closed",
                            "merged": bool(pr.get("merged_at")),
                        })
                        # PR reviews get +1 (each PR review counts as one review)
                        member_github_events.append({
                            "type": "PullRequestReviewEvent",
                            "action": "reviewed",
                        })

                # Filter issue closures (IssuesEvent)
                issues = github_snapshot.get("issues") or []
                for issue in issues:
                    issue_user = issue.get("user", {})
                    issue_login = (issue_user.get("login") or "").lower()
                    if issue_login == github_username or (member_name and issue_login in member_name):
                        if issue.get("state") == "closed":
                            member_github_events.append({
                                "type": "IssuesEvent",
                                "action": "closed",
                            })

            # Calculate progress using the new formula
            from app.core.progress import calc_member_task_progress
            progress = calc_member_task_progress(
                member_tasks,
                user_id,
                github_events=member_github_events,
                member_role=member_role
            )

            member_progress_list.append({
                "user_id": user_id,
                "name": member_user.get("name"),
                "email": member_user.get("email"),
                "github_username": member_user.get("github_username"),
                "role": member_role,
                "role_badge": member.get("role_badge") or (member_role == "leader" and "Leader") or "Member",
                "skill_description": member.get("skill_description") or "",
                "tasks": member_tasks if member_tasks else [],  # Include member's tasks for display
                **progress,
            })

        return {"project_id": project_id, "members": member_progress_list}
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Member progress calculation timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# ==========================================
# TOKEN BALANCE
# ==========================================

@router.get("/tokens/{project_id}")
async def get_token_balance(
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    from app.core.tokens import get_usage, DAILY_LIMITS
    await _ensure_project_member(project_id, current_user["user_id"], db)
    user_id = current_user["user_id"]
    role_row = (
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    role = (role_row.data or {}).get("role", "member")
    usage = await get_usage(user_id)
    return {
        "role": role,
        "usage": usage,          # { agent_name: { used, limit, remaining } }
        "resets_at": "midnight UTC",
        "limits": DAILY_LIMITS,
    }


# ==========================================
# INSIGHTS BUNDLE
# ==========================================

@router.get("/insights/{project_id}")
@limiter.limit("30/hour")
async def get_insights_bundle(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
    force: bool = False,
):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    # Reuse healthy, recent bundles; rebuild changed, stale, or retryable failed bundles.
    bundle = await get_or_build_bundle(project_id, force=force)
    return bundle


# ==========================================
# ALL AGENTS (BATCH)
# ==========================================

@router.get("/all/{project_id}")
@limiter.limit("1/minute")
async def get_all_agents(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)

    async def fetch_agent(agent_name: str, coro):
        try:
            return {agent_name: await coro}
        except GroqBudgetExceeded as exc:
            return {agent_name: {
                "status": "queued" if exc.retryable else "unavailable",
                "error": str(exc),
                "error_code": exc.code,
                "retry_after_seconds": exc.retry_after,
            }}
        except Exception as exc:
            return {agent_name: {
                "status": "unavailable",
                "error": str(exc),
                "error_code": "feature_error",
            }}

    tasks = [
        ("bottleneck", run_bottleneck_agent(project_id)),
        ("deadline", run_deadline_agent(project_id)),
        ("health", run_health_agent(project_id)),
        ("summary", run_summary_agent(project_id)),
        ("leader_next_step", run_leader_next_step_agent(project_id)),
    ]

    combined = {}
    for agent_name, task in tasks:
        combined.update(await fetch_agent(agent_name, task))
    return combined