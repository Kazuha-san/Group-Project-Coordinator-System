"""drive.py — shared Google Drive API helpers for backend Drive snapshot polling."""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone, timedelta
from typing import Optional
from urllib.parse import urlparse, parse_qs

import httpx

logger = logging.getLogger(__name__)


def _required_env(*names: str) -> str:
    for name in names:
        value = os.environ.get(name)
        if value:
            return value
    raise KeyError("Missing required environment variable: " + " or ".join(names))


async def get_drive_access_token() -> str:
    """Exchange the stored OAuth2 refresh token for a short-lived access token."""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "client_id": _required_env("GOOGLE_DRIVE_CLIENT_ID"),
                    "client_secret": _required_env("GOOGLE_DRIVE_CLIENT_SECRET"),
                    "refresh_token": _required_env("GOOGLE_DRIVE_REFRESH_TOKEN"),
                    "grant_type": "refresh_token",
                },
                timeout=10.0,
            )

        if response.status_code != 200:
            logger.warning(f"Drive OAuth token refresh failed: {response.text}")
            raise RuntimeError(f"OAuth token refresh failed: {response.text}")

        return response.json()["access_token"]
    except Exception as exc:
        logger.warning(f"Drive access token error: {exc}")
        raise


def _extract_folder_id(folder_url: str) -> Optional[str]:
    """Extract Google Drive folder ID from a shared URL."""
    try:
        # URL format: https://drive.google.com/drive/folders/{FOLDER_ID}?usp=sharing
        if "/folders/" in folder_url:
            folder_id = folder_url.split("/folders/")[1].split("?")[0].split("#")[0]
            if folder_id:
                return folder_id
        # Alternative format: https://drive.google.com/drive/u/0/folders/{FOLDER_ID}
        if "/u/" in folder_url and "/folders/" in folder_url:
            folder_id = folder_url.split("/folders/")[1].split("?")[0].split("#")[0]
            if folder_id:
                return folder_id
    except Exception as exc:
        logger.warning(f"Failed to extract folder ID from {folder_url}: {exc}")
    return None


async def get_folder_files(folder_url: str, access_token: str) -> list[dict]:
    """Fetch metadata for all files in a Google Drive folder."""
    folder_id = _extract_folder_id(folder_url)
    if not folder_id:
        logger.warning(f"Could not extract folder ID from {folder_url}")
        return []

    try:
        async with httpx.AsyncClient() as client:
            # Query for files directly in this folder (not recursively)
            response = await client.get(
                "https://www.googleapis.com/drive/v3/files",
                headers={"Authorization": f"Bearer {access_token}"},
                params={
                    "q": f"'{folder_id}' in parents and trashed=false",
                    "fields": "id, name, mimeType, modifiedTime, lastModifyingUser, size, owners",
                    "pageSize": 100,
                },
                timeout=10.0,
            )

        if response.status_code != 200:
            logger.warning(f"Drive API files list failed: {response.status_code} {response.text}")
            return []

        data = response.json()
        files = data.get("files", [])
        return files

    except Exception as exc:
        logger.warning(f"Drive get_folder_files error: {exc}")
        return []


async def get_file_content(file_id: str, mime_type: str, access_token: str) -> Optional[str]:
    """Export or download file content based on MIME type."""
    try:
        # Google Docs, Sheets, Slides
        if mime_type == "application/vnd.google-apps.document":
            export_mime = "text/plain"
        elif mime_type == "application/vnd.google-apps.spreadsheet":
            export_mime = "text/csv"
        elif mime_type == "application/vnd.google-apps.presentation":
            export_mime = "text/plain"
        elif mime_type == "application/pdf":
            export_mime = None  # Download as-is
        else:
            # Skip unsupported types
            return None

        async with httpx.AsyncClient() as client:
            if export_mime:
                # Export format
                response = await client.get(
                    f"https://www.googleapis.com/drive/v3/files/{file_id}/export",
                    headers={"Authorization": f"Bearer {access_token}"},
                    params={"mimeType": export_mime},
                    timeout=10.0,
                )
            else:
                # Download as-is for PDFs
                response = await client.get(
                    f"https://www.googleapis.com/drive/v3/files/{file_id}?alt=media",
                    headers={"Authorization": f"Bearer {access_token}"},
                    timeout=10.0,
                )

        if response.status_code != 200:
            logger.warning(f"Drive file export failed: {response.status_code}")
            return None

        content = response.text[:5000] if isinstance(response.content, bytes) else response.text[:5000]
        return content

    except Exception as exc:
        logger.warning(f"Drive get_file_content error for {file_id}: {exc}")
        return None


async def get_drive_snapshot(folder_url: str) -> dict:
    """Main function: fetch Drive folder snapshot with recent changes and contributors."""
    try:
        access_token = await get_drive_access_token()
        files = await get_folder_files(folder_url, access_token)

        if not files:
            return {
                "files": [],
                "recent_changes": [],
                "contributors": [],
                "total_files": 0,
                "last_snapshot": datetime.now(timezone.utc).isoformat(),
            }

        # Filter files modified in the last 24 hours
        now = datetime.now(timezone.utc)
        last_24h = now - timedelta(hours=24)
        recent_changes = []
        contributors_set = set()

        for f in files:
            try:
                modified_str = f.get("modifiedTime")
                if modified_str:
                    modified = datetime.fromisoformat(modified_str.replace("Z", "+00:00"))
                    if modified >= last_24h:
                        recent_changes.append({
                            "id": f.get("id"),
                            "name": f.get("name"),
                            "modified_time": modified_str,
                            "modifier": (f.get("lastModifyingUser") or {}).get("displayName", "Unknown"),
                            "size": f.get("size"),
                        })
            except Exception as exc:
                logger.warning(f"Error processing file {f.get('id')}: {exc}")
                continue

            # Collect contributors
            modifier = (f.get("lastModifyingUser") or {}).get("displayName")
            if modifier:
                contributors_set.add(modifier)

        return {
            "files": files,
            "recent_changes": recent_changes,
            "contributors": sorted(list(contributors_set)),
            "total_files": len(files),
            "last_snapshot": now.isoformat(),
        }

    except Exception as exc:
        logger.warning(f"Drive get_drive_snapshot error: {exc}")
        return {
            "files": [],
            "recent_changes": [],
            "contributors": [],
            "total_files": 0,
            "last_snapshot": datetime.now(timezone.utc).isoformat(),
            "error": str(exc),
        }
