"""scheduler.py — APScheduler jobs for periodic polling (GitHub, Drive, AI agents)."""

from __future__ import annotations

import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.supabase import db
from app.core.project_utils import normalize_project_connectors

scheduler = AsyncIOScheduler()



async def poll_all_projects() -> None:
    from app.api.routes.github import refresh_project_snapshot as refresh_github_snapshot
    from app.api.routes.drive_routes import refresh_project_snapshot as refresh_drive_snapshot

    try:
        result = db.table("projects").select("id, github_repo_url, drive_folder_url").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        connectors = normalize_project_connectors(project)
        
        # Poll GitHub if configured
        if connectors.get("github"):
            try:
                await asyncio.to_thread(refresh_github_snapshot, project["id"], True)
            except Exception:
                continue
        
        # Poll Drive if configured
        if connectors.get("drive"):
            try:
                await refresh_drive_snapshot(project["id"], force=True)
            except Exception:
                continue


async def drive_poll_all_projects() -> None:
    """Run the Drive snapshot agent for every project that has 'drive' configured in connectors.

    Called every 30 minutes by the scheduler.  A failure on one project never
    stops the loop — it is caught and logged, then we continue to the next.
    """
    from app.agents.drive_agent import run_drive_snapshot_agent

    try:
        result = db.table("projects").select("id, github_repo_url, drive_folder_url").execute()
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


async def poll_project_bottlenecks() -> None:
    """Run the bottleneck agent for every project (scheduled job)."""
    # Import inside function to avoid import-time overhead
    from app.agents.bottleneck import run_bottleneck_agent

    try:
        result = db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await run_bottleneck_agent(project["id"])
        except Exception:
            # Keep going even if one project fails
            continue


async def poll_project_deadlines() -> None:
    """Refresh the timeline agent for every project (scheduled job)."""
    from app.agents.deadline import run_deadline_agent

    try:
        result = db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await run_deadline_agent(project["id"])
        except Exception:
            continue


async def poll_project_summaries() -> None:
    """Run the summary agent for every project (scheduled job)."""
    from app.agents.summary import run_summary_agent

    try:
        result = db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await run_summary_agent(project["id"])
        except Exception:
            continue


async def rebuild_all_project_memories() -> None:
    """Rebuild the realtime context for every project (scheduled job)."""
    from app.core.memory import rebuild_realtime_context

    try:
        result = db.table("projects").select("id").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        try:
            await rebuild_realtime_context(project["id"])
        except Exception:
            continue
