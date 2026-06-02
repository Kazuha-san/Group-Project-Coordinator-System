"""drive.py — FastAPI routes for cached Google Drive snapshot polling."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from app.core.limiter import limiter
from app.core.auth import get_current_user
from app.core.supabase import db
from app.core.drive import get_drive_snapshot

router = APIRouter()

CACHE_WINDOW_MINUTES = 60


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _minutes_since(timestamp: str | None) -> float:
    if not timestamp:
        return float("inf")

    try:
        parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    except ValueError:
        return float("inf")

    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)

    return (datetime.now(timezone.utc) - parsed).total_seconds() / 60


def _store_snapshot(project_id: str, snapshot: dict) -> dict:
    """Store Drive snapshot in ai_outputs table."""
    result = (
        db.table("ai_outputs")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "type": "drive_snapshot",
                "content": snapshot,
            }
        )
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to store Drive snapshot")

    return snapshot


def _get_latest_snapshot_row(project_id: str) -> dict | None:
    """Fetch the most recent cached Drive snapshot."""
    result = (
        db.table("ai_outputs")
        .select("id, content, created_at")
        .eq("project_id", project_id)
        .eq("type", "drive_snapshot")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return result.data[0] if result.data else None


def _extract_cached_snapshot(row: dict | None) -> dict | None:
    if not row:
        return None
    content = row.get("content")
    if isinstance(content, dict):
        return content
    return None


def _is_snapshot_fresh(snapshot: dict | None) -> bool:
    if not snapshot:
        return False
    last_snapshot = snapshot.get("last_snapshot")
    return _minutes_since(last_snapshot) <= CACHE_WINDOW_MINUTES


async def refresh_project_snapshot(project_id: str, force: bool = False) -> dict:
    """Fetch fresh Drive snapshot, bypassing cache if force=True."""
    project_result = (
        db.table("projects")
        .select("id, drive_folder_url")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    project = project_result.data or {}
    folder_url = project.get("drive_folder_url")
    
    if not folder_url:
        raise HTTPException(
            status_code=404,
            detail="Project does not have a Drive folder configured"
        )

    cached_row = _get_latest_snapshot_row(project_id)
    cached_snapshot = _extract_cached_snapshot(cached_row)
    if not force and _is_snapshot_fresh(cached_snapshot):
        return cached_snapshot

    try:
        snapshot = await get_drive_snapshot(folder_url)
        return _store_snapshot(project_id, snapshot)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to fetch Drive snapshot: {str(exc)}"
        ) from exc


async def _get_snapshot_response(project_id: str) -> dict:
    """Get cached snapshot if fresh, otherwise refresh."""
    cached_row = _get_latest_snapshot_row(project_id)
    cached_snapshot = _extract_cached_snapshot(cached_row)
    if _is_snapshot_fresh(cached_snapshot):
        return cached_snapshot
    return await refresh_project_snapshot(project_id, force=True)


@router.get("/snapshot/{project_id}")
async def get_snapshot(project_id: str, current_user: dict = Depends(get_current_user)):
    """Get the latest Drive folder snapshot (cached if fresh)."""
    return await _get_snapshot_response(project_id)


@router.post("/snapshot/{project_id}/refresh")
@limiter.limit("2/minute")
async def refresh_snapshot(request: Request, project_id: str, current_user: dict = Depends(get_current_user)):
    """Force refresh the Drive snapshot."""
    return await refresh_project_snapshot(project_id, force=True)
