
"""
Drive core helpers – OAuth, service builder, file listing, export, and folder ID extraction.
"""
import os
import logging
from typing import List, Dict, Optional
from datetime import datetime, timezone

from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request as GoogleRequest
from google.auth.exceptions import RefreshError
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# OAuth helpers
# ---------------------------------------------------------------------------

def get_google_credentials() -> Credentials:
    """Return a refreshed Google OAuth Credentials object.
    Expected environment variables:
      - GOOGLE_CLIENT_ID
      - GOOGLE_CLIENT_SECRET
      - GOOGLE_REFRESH_TOKEN
    The function creates a Credentials instance and refreshes the access token
    if needed. Raises ValueError if any required variable is missing.
    """
    client_id = os.getenv("GOOGLE_DRIVE_CLIENT_ID") or os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_DRIVE_CLIENT_SECRET") or os.getenv("GOOGLE_CLIENT_SECRET")
    refresh_token = os.getenv("GOOGLE_DRIVE_REFRESH_TOKEN") or os.getenv("GOOGLE_REFRESH_TOKEN")
    if not (client_id and client_secret and refresh_token):
        raise ValueError("Google OAuth env vars missing (CLIENT_ID, CLIENT_SECRET, REFRESH_TOKEN)")

    creds = Credentials(
        None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=[
            "https://www.googleapis.com/auth/drive.readonly",
        ],
    )
    # Refresh if the token is expired or missing
    if not creds.valid or creds.expired:
        try:
            creds.refresh(GoogleRequest())
        except RefreshError as exc:
            logger.warning("Google Drive refresh token is invalid, expired, or revoked")
            raise RuntimeError(
                "Google Drive refresh token is invalid, expired, or revoked. "
                "Reconnect Google Drive and update GOOGLE_DRIVE_REFRESH_TOKEN or GOOGLE_REFRESH_TOKEN."
            ) from exc
        except Exception as exc:
            logger.warning("Failed to refresh Google Drive credentials: %s", exc)
            raise RuntimeError(f"Failed to refresh Google Drive credentials: {exc}") from exc
    return creds

# ---------------------------------------------------------------------------
# Service builder — never cache at module level; credentials expire
# ---------------------------------------------------------------------------

def build_drive_service() -> any:
    """Return a fresh Google Drive service client (v3) with valid credentials.

    We intentionally do NOT cache the service at module level because the
    OAuth access token expires (typically after 1 hour).  Rebuilding is
    cheap compared to the Drive API round-trip that follows.
    """
    creds = get_google_credentials()
    return build("drive", "v3", credentials=creds, cache_discovery=False)

# ---------------------------------------------------------------------------
# Helper utilities
# ---------------------------------------------------------------------------

def extract_folder_id(url: str) -> str:
    """Extract the Drive folder ID from common URL patterns.
    Supports:
      - https://drive.google.com/drive/folders/<ID>
      - https://drive.google.com/drive/u/0/my-drive?folder=<ID>
    Returns the raw ID string or raises ValueError if not found.
    """
    if not url:
        raise ValueError("Empty Drive folder URL")
    # First try path based pattern
    parts = url.split('/')
    if "folders" in parts:
        idx = parts.index("folders")
        if idx + 1 < len(parts):
            return parts[idx + 1].split('?')[0]
    # Fallback to query parameter
    if "?" in url:
        query = url.split('?', 1)[1]
        for pair in query.split('&'):
            if pair.startswith('id=') or pair.startswith('folder='):
                return pair.split('=', 1)[1]
    raise ValueError(f"Could not extract folder ID from URL: {url}")


def _is_folder_mime(mime_type: Optional[str]) -> bool:
    return mime_type == "application/vnd.google-apps.folder"


def list_folder_files(folder_id: str, max_files: int = 200) -> List[Dict]:
    """List files in the given Drive folder, recursively, with a file limit.
    
    Args:
        folder_id: The Drive folder ID to list
        max_files: Maximum number of files to return (default 200)
    
    Returns:
        List of file metadata dictionaries (capped at max_files)
    """
    service = build_drive_service()
    results: List[Dict] = []
    folders_to_visit = [(folder_id, "")]
    visited_folder_ids = set()
    fields = (
        "nextPageToken, files(id,name,mimeType,modifiedTime,createdTime,size,"
        "parents,lastModifyingUser/displayName)"
    )

    # Early exit if we've hit the limit
    while folders_to_visit and len(results) < max_files:
        current_folder_id, current_path = folders_to_visit.pop(0)
        if current_folder_id in visited_folder_ids:
            continue
        visited_folder_ids.add(current_folder_id)

        page_token = None
        while True:
            # Check limit before making another API call
            if len(results) >= max_files:
                logger.info("Reached max_files limit (%d), stopping traversal", max_files)
                return results
                
            try:
                response = (
                    service.files()
                    .list(
                        q=f"'{current_folder_id}' in parents and trashed = false",
                        fields=fields,
                        pageToken=page_token,
                        pageSize=min(100, max_files - len(results)),  # Don't over-fetch
                    )
                    .execute()
                )
            except HttpError as exc:
                logger.exception("Drive list_folder_files failed")
                raise

            items = response.get("files", [])
            for f in items:
                if len(results) >= max_files:
                    logger.info("Reached max_files limit (%d), stopping", max_files)
                    return results
                    
                item_id = f.get("id")
                item_name = f.get("name")
                item_mime = f.get("mimeType")
                item_path = f"{current_path}/{item_name}" if current_path else item_name or ""

                if _is_folder_mime(item_mime) and item_id:
                    folders_to_visit.append((item_id, item_path))

                results.append(
                    {
                        "id": item_id,
                        "name": item_name,
                        "mimeType": item_mime,
                        "modifiedTime": f.get("modifiedTime"),
                        "createdTime": f.get("createdTime"),
                        "size": f.get("size"),
                        "lastModifiedBy": f.get("lastModifyingUser", {}).get("displayName"),
                        "parents": f.get("parents"),
                        "path": item_path,
                    }
                )

            page_token = response.get("nextPageToken")
            if not page_token:
                break

    return results


def export_file(file_id: str, mime_type: str) -> Optional[str]:
    """Export a Google native file (Docs, Sheets, Slides) to the requested MIME type.
    Returns the exported content as a UTF‑8 string, or ``None`` if the export fails.
    """
    service = build_drive_service()
    try:
        request = service.files().export(fileId=file_id, mimeType=mime_type)
        response_bytes = request.execute()
        # The API returns bytes; decode assuming utf-8 (most Google export types are text)
        return response_bytes.decode("utf-8")
    except HttpError as exc:
        logger.warning(f"Export failed for file {file_id} as {mime_type}: {exc}")
        return None
    except Exception as exc:
        logger.exception(f"Unexpected error exporting file {file_id}")
        return None

# ---------------------------------------------------------------------------
# End of module
# ---------------------------------------------------------------------------
