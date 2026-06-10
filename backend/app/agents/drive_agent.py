"""
drive.py — Drive Snapshot Agent
Mirrors the pattern of app/agents/bottleneck.py but for Google Drive folders.
Fetches file metadata, exports readable native files, asks Gemini to extract
project intelligence, aggregates into a snapshot dict, and persists to ai_outputs.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from app.core.gemini import client, flash_config, FLASH_MODEL
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import db
from app.core.drive import extract_folder_id, list_folder_files, export_file

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

RECENT_HOURS = 24          # files modified within this window count as "recent"
MAX_EXPORT_CHARS = 5_000   # cap content sent to Gemini per file
MAX_RECENT_FILES_TO_ANALYZE = 8
MAX_FILES_IN_RESPONSE = 200

# MIME types we can export from Google Drive
_EXPORTABLE = {
    "application/vnd.google-apps.document":     "text/plain",
    "application/vnd.google-apps.spreadsheet":  "text/csv",
    "application/vnd.google-apps.presentation": "text/plain",
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _is_recent(modified_time_str: Optional[str]) -> bool:
    """Return True if the modifiedTime is within the last RECENT_HOURS."""
    if not modified_time_str:
        return False
    try:
        # Drive timestamps: "2024-01-15T10:30:00.000Z"
        ts = datetime.fromisoformat(modified_time_str.replace("Z", "+00:00"))
        return ts >= _utc_now() - timedelta(hours=RECENT_HOURS)
    except Exception:
        return False


def _strip_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.rsplit("```", 1)[0].strip()
    return cleaned


def _get_file_icon(mime: str) -> str:
    """Map MIME type to a Material Symbol icon name."""
    icons = {
        "application/vnd.google-apps.document":     "description",
        "application/vnd.google-apps.spreadsheet":  "table_chart",
        "application/vnd.google-apps.presentation": "slideshow",
        "application/pdf":                           "picture_as_pdf",
    }
    return icons.get(mime, "insert_drive_file")


def _relative_time(iso_str: Optional[str]) -> str:
    if not iso_str:
        return "Unknown"
    try:
        ts = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        diff_mins = int((_utc_now() - ts).total_seconds() / 60)
        if diff_mins < 1:
            return "Just now"
        if diff_mins < 60:
            return f"{diff_mins}m ago"
        if diff_mins < 1440:
            return f"{diff_mins // 60}h ago"
        return f"{diff_mins // 1440}d ago"
    except Exception:
        return iso_str


# ---------------------------------------------------------------------------
# Gemini extraction
# ---------------------------------------------------------------------------

async def _extract_insights(file_name: str, content: str) -> Dict[str, List[str]]:
    """Ask Gemini Flash to extract structured intelligence from a file's content.

    Returns a dict with keys:
        tasks_mentioned, decisions, blockers, progress_notes, dates_mentioned
    """
    # Truncate to avoid token overrun
    truncated = content[:MAX_EXPORT_CHARS]
    prompt = (
        "This is a file from a student project team's shared Google Drive folder.\n"
        f"File name: {file_name}\n"
        f"Content:\n{truncated}\n\n"
        "Extract any of the following if present:\n"
        "  - tasks mentioned\n"
        "  - decisions made\n"
        "  - blockers or issues raised\n"
        "  - progress updates\n"
        "  - deadlines or dates\n\n"
        "Return ONLY a JSON object with these exact keys (arrays of short phrases, no full sentences):\n"
        '{"tasks_mentioned": [], "decisions": [], "blockers": [], "progress_notes": [], "dates_mentioned": []}'
    )

    empty: Dict[str, List[str]] = {
        "tasks_mentioned": [],
        "decisions": [],
        "blockers": [],
        "progress_notes": [],
        "dates_mentioned": [],
    }

    try:
        response = await client.aio.models.generate_content(
            model=FLASH_MODEL,
            contents=prompt,
            config=flash_config,
        )
        raw = getattr(response, "text", "") or ""
        cleaned = _strip_fences(raw)

        # Try direct JSON parse
        try:
            data = json.loads(cleaned)
            if isinstance(data, dict):
                return {k: data.get(k, []) for k in empty}
        except json.JSONDecodeError:
            pass

        # Fallback: extract first {...} block
        m = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if m:
            try:
                data = json.loads(m.group(0))
                if isinstance(data, dict):
                    return {k: data.get(k, []) for k in empty}
            except Exception:
                pass

        logger.warning("Could not parse Gemini JSON for file '%s'", file_name)
        return empty

    except Exception as exc:
        logger.warning("Gemini extraction failed for '%s': %s", file_name, exc)
        return empty


# ---------------------------------------------------------------------------
# Main agent
# ---------------------------------------------------------------------------

async def run_drive_snapshot_agent(project_id: str) -> Dict[str, Any]:
    """Generate a full Drive snapshot for *project_id*.

    Steps:
    1. Fetch project → connectors.drive, name.
    2. Return minimal empty snapshot if no folder URL.
    3. Extract folder ID from URL.
    4. List ALL files (metadata).
    5. Identify files modified in the last 24 h.
    6. Export + Gemini-extract readable native files.
    7. Aggregate: contributors map, recent_changes list.
    8. Persist to ai_outputs (type='drive_snapshot').
    9. Return snapshot dict.
    """

    # ── 1. Fetch project ───────────────────────────────────────────────────
    try:
        proj_res = (
            db.table("projects")
            .select("id, name, github_repo_url, drive_folder_url, connectors")
            .eq("id", project_id)
            .maybe_single()
            .execute()
        )
        project = proj_res.data or {}
    except Exception as exc:
        logger.exception("Failed to fetch project %s", project_id)
        return {"error": "project_fetch_failed", "detail": str(exc), "project_id": project_id}

    connectors = normalize_project_connectors(project)
    folder_url: Optional[str] = connectors.get("drive")
    project_name: str = project.get("name", "Unnamed Project")

    # ── 2. No folder URL — return empty snapshot ───────────────────────────
    if not folder_url:
        snapshot: Dict[str, Any] = {
            "project_id": project_id,
            "project_name": project_name,
            "folder_url": None,
            "total_files": 0,
            "files": [],
            "recent_changes": [],
            "contributors": [],
            "last_refreshed": _utc_now().isoformat(),
            "message": "No Google Drive folder linked to this project.",
        }
        _persist_snapshot(project_id, snapshot)
        return snapshot

    # ── 3. Extract folder ID ───────────────────────────────────────────────
    try:
        folder_id = extract_folder_id(folder_url)
    except Exception as exc:
        logger.exception("Invalid Drive folder URL for project %s: %s", project_id, folder_url)
        return {"error": "invalid_folder_url", "detail": str(exc), "project_id": project_id}

    # ── 4. List all files ──────────────────────────────────────────────────
    try:
        all_files: List[Dict[str, Any]] = await asyncio.wait_for(
            asyncio.to_thread(list_folder_files, folder_id),
            timeout=45.0
        )
    except asyncio.TimeoutError:
        logger.error("Timeout listing Drive files for project %s (>45s)", project_id)
        return {"error": "list_files_timeout", "detail": "Google Drive API request timed out", "project_id": project_id}
    except Exception as exc:
        logger.exception("Failed to list Drive files for project %s", project_id)
        return {"error": "list_files_failed", "detail": str(exc), "project_id": project_id}

    # ── 5. Identify recent files ───────────────────────────────────────────
    recent_files = [f for f in all_files if _is_recent(f.get("modifiedTime"))]
    recent_files.sort(key=lambda f: f.get("modifiedTime") or "", reverse=True)
    recent_files = recent_files[:MAX_RECENT_FILES_TO_ANALYZE]

    # ── 6. Export + extract insights for recent, exportable files ──────────
    recent_changes: List[Dict[str, Any]] = []
    for file_meta in recent_files:
        file_id = file_meta.get("id", "")
        name = file_meta.get("name", "")
        mime = file_meta.get("mimeType", "")
        extracted: Dict[str, List[str]] = {
            "tasks_mentioned": [],
            "decisions": [],
            "blockers": [],
            "progress_notes": [],
            "dates_mentioned": [],
        }

        export_mime = _EXPORTABLE.get(mime)
        if export_mime and file_id:
            try:
                content = await asyncio.wait_for(
                    asyncio.to_thread(export_file, file_id, export_mime),
                    timeout=10.0
                )
                if content:
                    extracted = await _extract_insights(name, content)
                else:
                    logger.warning("Empty export for file '%s' (%s)", name, mime)
            except asyncio.TimeoutError:
                logger.warning("Export timeout for file '%s' — skipping", name)
            except Exception as exc:
                logger.warning("Export failed for file '%s': %s — skipping", name, exc)
        # PDF / other binary: skip content, log metadata only
        elif mime == "application/pdf":
            logger.debug("Skipping PDF content for '%s' (metadata only)", name)

        recent_changes.append({
            "name": name,
            "path": file_meta.get("path"),
            "mimeType": mime,
            "icon": _get_file_icon(mime),
            "modifiedTime": file_meta.get("modifiedTime"),
            "lastModifiedBy": file_meta.get("lastModifiedBy"),
            "extracted": extracted,
        })

    # ── 7. Build contributors map ──────────────────────────────────────────
    contrib_counts: Dict[str, int] = defaultdict(int)
    for f in all_files:
        who = f.get("lastModifiedBy")
        if who:
            contrib_counts[who] += 1

    contributors = [
        {"name": name, "file_count": count}
        for name, count in sorted(contrib_counts.items(), key=lambda x: -x[1])
    ]

    # Build the lightweight file list (metadata only, sorted newest first)
    sorted_files = sorted(
        all_files,
        key=lambda f: f.get("modifiedTime") or "",
        reverse=True,
    )
    files_meta = [
        {
            "id": f.get("id"),
            "name": f.get("name"),
            "path": f.get("path"),
            "mimeType": f.get("mimeType"),
            "parents": f.get("parents") or [],
            "icon": _get_file_icon(f.get("mimeType", "")),
            "modifiedTime": f.get("modifiedTime"),
            "lastModifiedBy": f.get("lastModifiedBy"),
            "size": f.get("size"),
        }
        for f in sorted_files[:MAX_FILES_IN_RESPONSE]
    ]

    snapshot = {
        "project_id": project_id,
        "project_name": project_name,
        "folder_url": folder_url,
        "total_files": len(all_files),
        "files": files_meta,
        "recent_changes": recent_changes,
        "contributors": contributors,
        "last_refreshed": _utc_now().isoformat(),
    }

    # ── 8. Persist ─────────────────────────────────────────────────────────
    _persist_snapshot(project_id, snapshot)

    logger.info(
        "Drive snapshot for project %s: %d files, %d recent changes",
        project_id, len(all_files), len(recent_changes),
    )
    return snapshot


def _persist_snapshot(project_id: str, snapshot: Dict[str, Any]) -> None:
    """Insert a row into ai_outputs with type='drive_snapshot'."""
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "drive_snapshot",
            "content": snapshot,
            "created_at": datetime.utcnow().isoformat(),
        }).execute()
    except Exception as exc:
        logger.warning("Failed to persist drive_snapshot for project %s: %s", project_id, exc)


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import sys

    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.drive <project_id>")
        sys.exit(2)
    result = asyncio.run(run_drive_snapshot_agent(sys.argv[1]))
    print(json.dumps(result, indent=2, default=str))
