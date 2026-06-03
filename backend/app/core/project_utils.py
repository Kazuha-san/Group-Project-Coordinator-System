from __future__ import annotations

from typing import Any, Dict


def normalize_project_connectors(project: dict[str, Any]) -> dict[str, Any]:
    """Normalize connector configuration for a project row.

    This handles both the newer JSON `connectors` column and the legacy
    `github_repo_url` / `drive_folder_url` fields.
    """
    connectors = dict(project.get("connectors") or {})
    if not connectors.get("github") and project.get("github_repo_url"):
        connectors["github"] = project.get("github_repo_url")
    if not connectors.get("drive") and project.get("drive_folder_url"):
        connectors["drive"] = project.get("drive_folder_url")
    return connectors
