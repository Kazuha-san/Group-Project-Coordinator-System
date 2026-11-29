"""drive.py — FastAPI routes for the Drive Snapshot monitor.

Endpoints (all under prefix /api/drive):
  GET  /snapshot/{project_id}         — return cached or freshly-fetched snapshot
  POST /refresh/{project_id}          — force-refresh the snapshot (rate limited)
  GET  /status/{project_id}           — lightweight connection check (no Drive API call)
"""

from __future__ import annotations

import asyncio
import os
from datetime import datetime, timezone
from typing import Optional

import logging
from fastapi import APIRouter, Depends, HTTPException, Request

from app.core.auth import get_current_user
from app.core.features import GOOGLE_DRIVE_ENABLED, require_feature
from app.core.limiter import limiter
from app.core.project_utils import normalize_project_connectors
from app.core.database import get_db


router = APIRouter()
logger = logging.getLogger(__name__)

CACHE_WINDOW_MINUTES = 30
DRIVE_REFRESH_TIMEOUT_SECONDS = float(os.environ.get("DRIVE_REFRESH_TIMEOUT_SECONDS", "60"))


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _minutes_since(timestamp: Optional[str]) -> float:
    if not timestamp:
        return float("inf")
    try:
        parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return (datetime.now(timezone.utc) - parsed).total_seconds() / 60
    except ValueError:
        return float("inf")


async def _get_latest_snapshot_row(project_id: str, db) -> Optional[dict]:
    """Return the most-recent ai_outputs row with type='drive_snapshot'."""
    result = (
        await db.table("ai_outputs")
        .select("id, content, created_at")
        .eq("project_id", project_id)
        .eq("type", "drive_snapshot")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    # Guard against a None result or missing .data attribute from the client
    if result is None:
        return None
    rows = getattr(result, "data", None)
    if not rows:
        return None
    return rows[0]


def _extract_content(row: Optional[dict]) -> Optional[dict]:
    if not row:
        return None
    content = row.get("content")
    return content if isinstance(content, dict) else None


def _is_fresh(snapshot: Optional[dict]) -> bool:
    if not snapshot:
        return False
    ts = snapshot.get("last_refreshed") or snapshot.get("polled_at")
    return _minutes_since(ts) <= CACHE_WINDOW_MINUTES


async def refresh_project_snapshot(project_id: str, force: bool = False, db=None) -> dict:
    """Return a Drive snapshot, using cache unless a force refresh is requested."""
    require_feature(GOOGLE_DRIVE_ENABLED, "Google Drive integration")

    if db is None:
        from app.core.supabase import get_supabase_client
        db = get_supabase_client()

    row = await _get_latest_snapshot_row(project_id, db)
    cached_snapshot = _extract_content(row)
    if not force:
        if _is_fresh(cached_snapshot):
            return cached_snapshot

    from app.agents.drive_agent import run_drive_snapshot_agent

    try:
        snapshot = await asyncio.wait_for(
            run_drive_snapshot_agent(project_id),
            timeout=DRIVE_REFRESH_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        raise
    except Exception as exc:
        logger.warning("Drive snapshot agent failed for %s: %s", project_id, exc)
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": "drive_agent_failed",
                "refresh_error_detail": str(exc),
            }
        raise HTTPException(status_code=502, detail=f"Drive snapshot failed: {exc}") from exc

    if "error" in snapshot:
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": snapshot["error"],
                "refresh_error_detail": snapshot.get("detail"),
            }
        detail = snapshot["error"]
        if snapshot.get("detail"):
            detail = f"{detail}: {snapshot['detail']}"
        raise HTTPException(status_code=502, detail=detail)
    return snapshot


async def _ensure_project_member(project_id: str, user_id: str, db) -> None:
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


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/snapshot/{project_id}")
@limiter.limit("30/minute")
async def get_snapshot(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    require_feature(GOOGLE_DRIVE_ENABLED, "Google Drive integration")
    await _ensure_project_member(project_id, current_user["user_id"], db)
    """Return the Drive snapshot for this project.

    Uses the cached version if it's younger than 30 minutes, otherwise
    triggers a fresh run of the agent.
    """
    try:
        return await refresh_project_snapshot(project_id, force=False, db=db)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Drive snapshot timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Drive snapshot failed: {exc}") from exc


@router.post("/refresh/{project_id}")
@limiter.limit("3/minute")
async def refresh_snapshot(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    require_feature(GOOGLE_DRIVE_ENABLED, "Google Drive integration")
    await _ensure_project_member(project_id, current_user["user_id"], db)
    """Force-refresh the Drive snapshot, bypassing the cache."""
    try:
        return await refresh_project_snapshot(project_id, force=True, db=db)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Drive refresh timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Drive refresh failed: {exc}") from exc


@router.get("/status/{project_id}")
@limiter.limit("60/minute")
async def get_status(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    require_feature(GOOGLE_DRIVE_ENABLED, "Google Drive integration")
    await _ensure_project_member(project_id, current_user["user_id"], db)
    """Lightweight status check — reads project row + latest snapshot row only.

    Returns:
        connected       : bool — True if drive is configured in connectors
        folder_url      : str | null
        last_snapshot   : ISO timestamp | null
        total_files     : int | null
    """
    logger.info("get_status called for project_id=%s", project_id)
    # Fetch project metadata
    try:
        proj_res = (
            await db.table("projects")
            .select("id, github_repo_url, drive_folder_url, connectors")
            .eq("id", project_id)
            .maybe_single()
            .execute()
        )
        # Some Supabase clients may return None on failure; guard against that
        if proj_res is None:
            project = {}
        else:
            project = getattr(proj_res, "data", {}) or {}
    except Exception:
        # Any failure fetching the project — fallback to empty project
        project = {}

    try:
        connectors = normalize_project_connectors(project)
        folder_url: Optional[str] = connectors.get("drive")

        # Fetch latest snapshot row (no Drive API call)
        row = await _get_latest_snapshot_row(project_id, db)
        snapshot = _extract_content(row)

        return {
            "connected": bool(folder_url),
            "folder_url": folder_url,
            "last_snapshot": (snapshot or {}).get("last_refreshed") or (row or {}).get("created_at"),
            "total_files": (snapshot or {}).get("total_files"),
        }
    except Exception:
        # On any internal error, return a safe disconnected status
        return {
            "connected": False,
            "folder_url": None,
            "last_snapshot": None,
            "total_files": None,
        }