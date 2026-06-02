"""scheduler.py — APScheduler jobs for periodic GitHub polling."""

from __future__ import annotations

import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.supabase import db

scheduler = AsyncIOScheduler()


async def poll_all_projects() -> None:
    from app.api.routes.github import refresh_project_snapshot as refresh_github_snapshot
    from app.api.routes.drive import refresh_project_snapshot as refresh_drive_snapshot

    try:
        result = db.table("projects").select("id, github_repo_url, drive_folder_url, project_type").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        project_type = project.get("project_type", "software")
        
        if project_type == "software":
            # Poll GitHub for software projects
            if project.get("github_repo_url"):
                try:
                    await asyncio.to_thread(refresh_github_snapshot, project["id"], True)
                except Exception:
                    continue
        else:
            # Poll Drive for non-software projects
            if project.get("drive_folder_url"):
                try:
                    await refresh_drive_snapshot(project["id"], force=True)
                except Exception:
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
