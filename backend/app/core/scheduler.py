"""scheduler.py — APScheduler jobs for periodic GitHub polling."""

from __future__ import annotations

import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.supabase import db

scheduler = AsyncIOScheduler()


async def poll_all_projects() -> None:
    from app.api.routes.github import refresh_project_snapshot

    try:
        result = db.table("projects").select("id, github_repo_url").execute()
        projects = result.data or []
    except Exception:
        return

    for project in projects:
        if project.get("github_repo_url"):
            try:
                await asyncio.to_thread(refresh_project_snapshot, project["id"], True)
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
