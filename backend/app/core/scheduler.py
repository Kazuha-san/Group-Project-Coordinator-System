"""scheduler.py — APScheduler jobs for periodic GitHub polling."""

from __future__ import annotations

import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.supabase import db

scheduler = AsyncIOScheduler()


async def poll_all_projects() -> None:
    from app.api.routes.github import refresh_project_snapshot

    result = db.table("projects").select("id, github_repo_url").execute()
    projects = result.data or []

    for project in projects:
        if project.get("github_repo_url"):
            await asyncio.to_thread(refresh_project_snapshot, project["id"], True)
