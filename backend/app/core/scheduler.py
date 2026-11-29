"""scheduler.py — APScheduler jobs for periodic polling (GitHub, Drive, AI agents)."""

from __future__ import annotations

import asyncio
import logging
import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Awaitable, Callable

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.project_utils import normalize_project_connectors
from app.core.db_utils import maybe_single_data
from app.core.features import (
    GITHUB_CONNECTOR_ENABLED,
    GOOGLE_DRIVE_ENABLED,
)

scheduler = AsyncIOScheduler()


async def _get_db():
    """Return the app-lifecycle Supabase client."""
    from app.core.supabase import get_supabase_client
    return get_supabase_client()


async def cleanup_expired_ai_outputs() -> None:
    """Remove generated AI history older than the configured 90-day retention."""
    db = await _get_db()
    result = await db.rpc("cleanup_expired_ai_outputs").execute()
    deleted_count = result.data or 0
    logging.getLogger(__name__).info(
        "Removed %s expired AI output rows", deleted_count
    )


async def run_scheduled_job(
    job_name: str,
    job: Callable[[], Awaitable[None]],
) -> None:
    """Run a scheduled callback only while this instance owns its DB lease."""
    db = await _get_db()
    owner_token = str(uuid.uuid4())
    lease_seconds = 900
    lock_args = {
        "p_job_name": job_name,
        "p_owner_token": owner_token,
        "p_lease_seconds": lease_seconds,
    }
    acquired = await db.rpc("acquire_scheduler_lock", lock_args).execute()
    if not acquired.data:
        logging.getLogger(__name__).info(
            "Skipping scheduled job %s; another instance holds its lock",
            job_name,
        )
        return

    async def renew_lock() -> None:
        while True:
            await asyncio.sleep(300)
            result = await db.rpc("acquire_scheduler_lock", lock_args).execute()
            if not result.data:
                raise RuntimeError(f"Lost distributed scheduler lock for {job_name}")

    job_task = asyncio.create_task(job())
    renewal_task = asyncio.create_task(renew_lock())
    try:
        done, _ = await asyncio.wait(
            {job_task, renewal_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
        if job_task in done:
            await job_task
        else:
            job_task.cancel()
            await asyncio.gather(job_task, return_exceptions=True)
            renewal_task.result()
            raise RuntimeError(f"Lost distributed scheduler lock for {job_name}")
    finally:
        renewal_task.cancel()
        await asyncio.gather(renewal_task, return_exceptions=True)
        await db.rpc(
            "release_scheduler_lock",
            {"p_job_name": job_name, "p_owner_token": owner_token},
        ).execute()


async def poll_all_projects() -> None:
    if not GITHUB_CONNECTOR_ENABLED and not GOOGLE_DRIVE_ENABLED:
        return

    from app.api.routes.github import refresh_project_snapshot as refresh_github_snapshot
    from app.api.routes.drive_routes import refresh_project_snapshot as refresh_drive_snapshot

    db = await _get_db()

    try:
        result = await db.table("projects").select("id, github_repo_url, drive_folder_url, connectors").execute()
        projects = result.data or []
    except Exception:
        logging.getLogger(__name__).exception("poll_all_projects: failed to fetch projects")
        return

    for project in projects:
        connectors = normalize_project_connectors(project)
        
        # Poll GitHub if configured
        if GITHUB_CONNECTOR_ENABLED and connectors.get("github"):
            try:
                await refresh_github_snapshot(project["id"], True, db=db)
            except Exception:
                logging.getLogger(__name__).exception(
                    "poll_all_projects: GitHub refresh failed for project %s",
                    project.get("id"),
                )
                continue
        
        # Poll Drive if configured
        if GOOGLE_DRIVE_ENABLED and connectors.get("drive"):
            try:
                await refresh_drive_snapshot(project["id"], force=True, db=db)
            except Exception:
                logging.getLogger(__name__).exception(
                    "poll_all_projects: Drive refresh failed for project %s",
                    project.get("id"),
                )
                continue


async def drive_poll_all_projects() -> None:
    """Run the Drive snapshot agent for every project that has 'drive' configured in connectors.

    Called every 30 minutes by the scheduler.  A failure on one project never
    stops the loop — it is caught and logged, then we continue to the next.
    """
    if not GOOGLE_DRIVE_ENABLED:
        return

    from app.agents.drive_agent import run_drive_snapshot_agent

    db = await _get_db()

    try:
        result = await db.table("projects").select("id, github_repo_url, drive_folder_url, connectors").execute()
        projects = result.data or []
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning("drive_poll_all_projects: failed to fetch projects: %s", exc)
        return

    import logging
    log = logging.getLogger(__name__)
    for project in projects:
        connectors = normalize_project_connectors(project)
        # Only run if drive is configured
        if not connectors.get("drive"):
            continue
        
        project_id = project["id"]
        try:
            await run_drive_snapshot_agent(project_id)
            log.info("drive_poll_all_projects: refreshed project %s", project_id)
        except Exception as exc:
            log.warning("drive_poll_all_projects: failed for project %s: %s", project_id, exc)
            continue


async def poll_project_deadlines() -> None:
    """Refresh the timeline agent for every project (scheduled job)."""
    from app.agents.deadline import run_deadline_agent

    db = await _get_db()

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await run_deadline_agent(project["id"])
        except Exception:
            continue


async def poll_project_health() -> None:
    """Run the health agent for every project (scheduled job)."""
    from app.agents.health_agent import run_health_agent

    db = await _get_db()

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await run_health_agent(project["id"])
        except Exception:
            continue

    import logging
    log = logging.getLogger(__name__)
    log.info("Health agent completed for %d projects", len(projects))


async def rebuild_all_project_memories() -> None:
    """Rebuild the realtime context for every project (scheduled job)."""
    from app.core.memory import rebuild_realtime_context

    db = await _get_db()

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await rebuild_realtime_context(project["id"])
        except Exception:
            continue


async def verify_pending_completions() -> None:
    """Verify pending task completion reports against GitHub and Drive snapshots."""
    from app.api.routes.drive_routes import refresh_project_snapshot as refresh_drive_snapshot
    from app.core.notifications import send_notification, send_notification_to_leader
    from app.core.gmail import _send_email

    logger = logging.getLogger(__name__)

    db = await _get_db()

    try:
        result = await db.table("task_completions").select("*").eq("verification_status", "pending").execute()
        pending_reports = result.data or []
    except Exception as exc:
        logger.warning("verify_pending_completions: failed to fetch pending reports: %s", exc)
        return

    if not pending_reports:
        return

    for report in pending_reports:
        try:
            task_id = report.get("task_id")
            if not task_id:
                continue

            task_result = await db.table("tasks").select("id, title, project_id, assigned_to, status").eq("id", task_id).maybe_single().execute()
            task = maybe_single_data(task_result) or {}
            if not task:
                continue

            user_result = await db.table("users").select("id, name, email, github_username").eq("id", task.get("assigned_to")).maybe_single().execute()
            user = maybe_single_data(user_result) or {}

            project_result = await db.table("projects").select("id, name, leader_id, github_repo_url, drive_folder_url").eq("id", task.get("project_id")).maybe_single().execute()
            project = maybe_single_data(project_result) or {}
            project_id = project.get("id")
            if not project_id:
                continue

            github_username = (user.get("github_username") or "").strip()
            github_repo_url = project.get("github_repo_url") or ""
            file_paths = report.get("file_paths") or []
            if not isinstance(file_paths, list):
                file_paths = []

            github_attempted = False
            github_user_commits = []
            if GITHUB_CONNECTOR_ENABLED and github_username and github_repo_url:
                snapshot_row = (
                    await db.table("ai_outputs")
                    .select("content")
                    .eq("project_id", project_id)
                    .eq("type", "github_snapshot")
                    .order("created_at", desc=True)
                    .limit(1)
                    .maybe_single()
                    .execute()
                )
                snapshot_content = (snapshot_row.data or {}).get("content") if snapshot_row.data else {}
                if isinstance(snapshot_content, dict):
                    commits = snapshot_content.get("commits") or []
                    if isinstance(commits, list):
                        github_user_commits = [
                            commit
                            for commit in commits
                            if isinstance(commit, dict)
                            and isinstance(commit.get("author"), dict)
                            and str(commit.get("author", {}).get("login") or "").strip().lower() == github_username.lower()
                        ]
                        if github_user_commits:
                            github_attempted = True

            drive_attempted = False
            drive_files = []
            has_drive_credentials = bool(
                (os.environ.get("GOOGLE_CLIENT_ID") or os.environ.get("GOOGLE_DRIVE_CLIENT_ID"))
                and (os.environ.get("GOOGLE_CLIENT_SECRET") or os.environ.get("GOOGLE_DRIVE_CLIENT_SECRET"))
                and (os.environ.get("GOOGLE_REFRESH_TOKEN") or os.environ.get("GOOGLE_DRIVE_REFRESH_TOKEN"))
            )
            if GOOGLE_DRIVE_ENABLED and has_drive_credentials and project.get("drive_folder_url"):
                try:
                    drive_snapshot = await refresh_drive_snapshot(project_id, force=False)
                    if isinstance(drive_snapshot, dict):
                        drive_files = drive_snapshot.get("files") or []
                        if isinstance(drive_files, list):
                            drive_attempted = True
                except Exception as exc:
                    logger.warning("verify_pending_completions: drive check skipped for project %s: %s", project_id, exc)

            failed_paths = []
            for raw_path in file_paths:
                path_value = str(raw_path or "").strip()
                if not path_value:
                    continue

                matches_github = False
                matches_drive = False

                if github_attempted and github_user_commits:
                    for commit in github_user_commits:
                        message = str(commit.get("message") or "").lower()
                        if path_value.lower() in message:
                            matches_github = True
                            break

                if drive_attempted and isinstance(drive_files, list):
                    for file_meta in drive_files:
                        file_name = str(file_meta.get("name") or "").lower()
                        if not file_name:
                            continue
                        if path_value.lower() in file_name or file_name in path_value.lower() or path_value.lower().endswith(file_name):
                            matches_drive = True
                            break

                if not (matches_github or matches_drive) and (github_attempted or drive_attempted):
                    failed_paths.append(path_value)

            if not file_paths:
                continue

            attempted_checks = github_attempted or drive_attempted
            if not attempted_checks:
                continue

            if failed_paths:
                update_result = (
                    await db.table("task_completions")
                    .update({
                        "verification_status": "failed",
                        "failed_paths": failed_paths,
                        "updated_at": datetime.now(timezone.utc).isoformat(),
                    })
                    .eq("id", report.get("id"))
                    .execute()
                )
                if not update_result.data:
                    logger.warning("verify_pending_completions: failed to update report status for %s", report.get("id"))

                member_name = user.get("name") or user.get("email") or "Team member"
                task_title = task.get("title") or "Unnamed task"
                member_id = user.get("id")
                if member_id:
                    asyncio.create_task(send_notification(
                        user_id=member_id,
                        type="completion_verification_failed",
                        title=f"Could not verify completion report: {task_title}",
                        message=f"We couldn't verify some file paths in your completion report for task '{task_title}'. Please check the paths and resubmit.",
                        project_id=project_id,
                        link=f"/project/{project_id}/team/tasks",
                    ))
                asyncio.create_task(send_notification_to_leader(
                    project_id=project_id,
                    type="completion_verification_failed",
                    title=f"Completion report could not be fully verified: {task_title}",
                    message=f"Completion report for '{task_title}' assigned to {member_name} could not be fully verified.",
                    link=f"/project/{project_id}/leader/tasks",
                ))
            else:
                update_result = (
                    await db.table("task_completions")
                    .update({
                        "verification_status": "verified",
                        "failed_paths": [],
                        "updated_at": datetime.now(timezone.utc).isoformat(),
                    })
                    .eq("id", report.get("id"))
                    .execute()
                )
                if not update_result.data:
                    logger.warning("verify_pending_completions: failed to set verified for %s", report.get("id"))
        except Exception as exc:
            logger.warning("verify_pending_completions: failed to process report %s: %s", report.get("id"), exc)
            continue


async def poll_all_insight_bundles() -> None:
    """Check all projects every 12 hours; rebuilds only on structural changes."""
    from app.core.insights_bundle import get_or_build_bundle

    db = await _get_db()

    try:
        result = await db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception as exc:
        logging.getLogger(__name__).warning("poll_all_insight_bundles: failed to fetch projects: %s", exc)
        return

    import logging
    log = logging.getLogger(__name__)
    for project in projects:
        project_id = project["id"]
        try:
            await get_or_build_bundle(project_id, force=False, notify=True)
            log.debug("poll_all_insight_bundles: refreshed bundle for project %s", project_id)
        except Exception as exc:
            log.warning("poll_all_insight_bundles: failed for project %s: %s", project_id, exc)
            continue
