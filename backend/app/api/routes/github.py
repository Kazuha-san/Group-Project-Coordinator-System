"""github.py � FastAPI routes for cached GitHub snapshot polling."""

from __future__ import annotations

import logging
import os
import re
import uuid
from datetime import datetime, timezone
from itertools import islice
from typing import Any
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Request
from app.core.limiter import limiter
from github import Github
from github.GithubException import GithubException

from app.core.auth import get_current_user
from app.core.project_utils import normalize_project_connectors
from app.core.database import get_db


logger = logging.getLogger(__name__)

router = APIRouter()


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

CACHE_WINDOW_MINUTES = 15
GITHUB_REQUEST_TIMEOUT_SECONDS = int(os.environ.get("GITHUB_REQUEST_TIMEOUT_SECONDS", "10"))


def _parse_repo_url(repo_url: str) -> tuple[str, str]:
    parsed = urlparse(repo_url)
    path_parts = [part for part in parsed.path.split("/") if part]
    if len(path_parts) < 2:
        raise HTTPException(status_code=400, detail="Invalid GitHub repository URL")
    return path_parts[0], path_parts[1]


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


def _get_github_client() -> Github:
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        raise HTTPException(status_code=500, detail="GITHUB_TOKEN is not configured")
    return Github(token, timeout=GITHUB_REQUEST_TIMEOUT_SECONDS, per_page=100)


def _serialize_user(user: Any) -> dict:
    if not user:
        return {}
    return {
        "login": getattr(user, "login", None),
        "name": getattr(user, "name", None),
        "avatar_url": getattr(user, "avatar_url", None),
        "html_url": getattr(user, "html_url", None),
    }


def _serialize_commit(commit: Any) -> dict:
    author = getattr(commit, "author", None)
    commit_info = getattr(commit, "commit", None)
    committed_at = getattr(getattr(commit_info, "author", None), "date", None)
    return {
        "sha": getattr(commit, "sha", None),
        "message": getattr(commit_info, "message", None),
        "author": _serialize_user(author),
        "committed_at": committed_at.isoformat() if committed_at is not None else None,
        "url": getattr(commit, "html_url", None),
    }


def _serialize_contributor(contributor: Any) -> dict:
    return {
        "login": getattr(contributor, "login", None),
        "contributions": getattr(contributor, "contributions", 0),
        "avatar_url": getattr(contributor, "avatar_url", None),
        "html_url": getattr(contributor, "html_url", None),
    }


def _serialize_branch(branch: Any) -> dict:
    commit = getattr(branch, "commit", None)
    commit_info = getattr(commit, "commit", None)
    committed_at = getattr(getattr(commit_info, "author", None), "date", None)
    return {
        "name": getattr(branch, "name", None),
        "commit_sha": getattr(commit, "sha", None),
        "commit_url": getattr(commit, "html_url", None),
        "commit_date": committed_at.isoformat() if committed_at is not None else None,
    }


def _serialize_pull_request(pull_request: Any) -> dict:
    user = getattr(pull_request, "user", None)
    return {
        "number": getattr(pull_request, "number", None),
        "title": getattr(pull_request, "title", None),
        "state": getattr(pull_request, "state", None),
        "merged_at": getattr(pull_request, "merged_at", None).isoformat() if getattr(pull_request, "merged_at", None) else None,
        "created_at": getattr(pull_request, "created_at", None).isoformat() if getattr(pull_request, "created_at", None) else None,
        "updated_at": getattr(pull_request, "updated_at", None).isoformat() if getattr(pull_request, "updated_at", None) else None,
        "html_url": getattr(pull_request, "html_url", None),
        "user": _serialize_user(user),
    }


def _serialize_issue(issue: Any) -> dict:
    user = getattr(issue, "user", None)
    labels = getattr(issue, "labels", []) or []
    return {
        "number": getattr(issue, "number", None),
        "title": getattr(issue, "title", None),
        "state": getattr(issue, "state", None),
        "created_at": getattr(issue, "created_at", None).isoformat() if getattr(issue, "created_at", None) else None,
        "closed_at": getattr(issue, "closed_at", None).isoformat() if getattr(issue, "closed_at", None) else None,
        "html_url": getattr(issue, "html_url", None),
        "user": _serialize_user(user),
        "labels": [getattr(label, "name", None) for label in labels if getattr(label, "name", None)],
        "is_pull_request": bool(getattr(issue, "pull_request", None)),
    }


def _serialize_snapshot(repo: Any) -> dict:
    commits = [
        _serialize_commit(commit)
        for commit in islice(repo.get_commits(), 50)
    ]
    contributors = [
        _serialize_contributor(contributor) 
        for contributor in islice(repo.get_contributors(), 30)
    ]
    pull_requests = [
        _serialize_pull_request(pull_request)
        for pull_request in islice(repo.get_pulls(state="all", sort="updated", direction="desc"), 30)
    ]
    
    # We fetch a bit more for issues because PRs are also returned as issues and filtered out
    issues = [
        _serialize_issue(issue)
        for issue in islice(repo.get_issues(state="all", sort="updated", direction="desc"), 50)
        if not getattr(issue, "pull_request", None)
    ][:30]

    default_branch = getattr(repo, "default_branch", None)
    branches = []
    for branch in islice(repo.get_branches(), 20):
        branch_data = _serialize_branch(branch)
        branch_data["default"] = branch_data["name"] == default_branch
        branch_data["ahead_by"] = 0
        branch_data["behind_by"] = 0
        branch_data["status"] = "default" if branch_data["default"] else "unknown"
        if default_branch and branch_data["name"] and branch_data["name"] != default_branch:
            try:
                compare = repo.compare(default_branch, branch_data["name"])
                branch_data["ahead_by"] = getattr(compare, "ahead_by", 0) or 0
                branch_data["behind_by"] = getattr(compare, "behind_by", 0) or 0
                branch_data["status"] = getattr(compare, "status", "unknown") or "unknown"
            except GithubException:
                branch_data["status"] = "unavailable"
        branches.append(branch_data)

    try:
        repo.get_readme()
        readme_exists = True
    except GithubException:
        readme_exists = False

    return {
        "commits": commits,
        "contributors": contributors,
        "pull_requests": pull_requests,
        "issues": issues,
        "branches": branches,
        "default_branch": default_branch,
        "readme_exists": readme_exists,
        "polled_at": _utc_now_iso(),
    }


async def _store_snapshot(project_id: str, snapshot: dict, db) -> dict:
    result = (
        await db.table("ai_outputs")
        .insert(
            {
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "type": "github_snapshot",
                "content": snapshot,
            }
        )
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to store GitHub snapshot")

    return snapshot


async def _get_latest_snapshot_row(project_id: str, db) -> dict | None:
    try:
        result = (
            await db.table("ai_outputs")
            .select("id, content, created_at")
            .eq("project_id", project_id)
            .eq("type", "github_snapshot")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
    except Exception as exc:
        logger.warning("Failed to fetch latest GitHub snapshot row for %s: %s", project_id, exc)
        return None

    return result.data[0] if getattr(result, "data", None) else None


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
    return _minutes_since(snapshot.get("polled_at")) <= CACHE_WINDOW_MINUTES


async def refresh_project_snapshot(project_id: str, force: bool = False, db=None) -> dict:
    if db is None:
        from app.core.database import get_db
        from fastapi import Depends
        db = await get_db()

    project_result = (
        await db.table("projects")
        .select("id, github_repo_url, drive_folder_url")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    project = project_result.data or {}
    connectors = normalize_project_connectors(project)
    repo_url = connectors.get("github")
    if not repo_url:
        raise HTTPException(status_code=404, detail="Project does not have a GitHub repository configured")

    cached_row = await _get_latest_snapshot_row(project_id, db)
    cached_snapshot = _extract_cached_snapshot(cached_row)
    if not force and _is_snapshot_fresh(cached_snapshot):
        return cached_snapshot

    owner, repo_name = _parse_repo_url(repo_url)
    github_client = _get_github_client()

    try:
        repo = github_client.get_repo(f"{owner}/{repo_name}")
    except GithubException as exc:
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": "github_repository_access_failed",
                "refresh_error_detail": exc.data.get('message') if getattr(exc, 'data', None) else str(exc),
            }
        raise HTTPException(status_code=502, detail=f"Failed to access GitHub repository: {exc.data.get('message') if getattr(exc, 'data', None) else exc}") from exc
    except Exception as exc:
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": "github_fetch_failed",
                "refresh_error_detail": str(exc),
            }
        raise HTTPException(status_code=502, detail=f"GitHub snapshot failed: {exc}") from exc

    try:
        snapshot = _serialize_snapshot(repo)
    except GithubException as exc:
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": "github_snapshot_serialization_failed",
                "refresh_error_detail": exc.data.get('message') if getattr(exc, 'data', None) else str(exc),
            }
        raise HTTPException(status_code=502, detail=f"Failed to serialize GitHub snapshot: {exc}") from exc
    except Exception as exc:
        if cached_snapshot and not force:
            return {
                **cached_snapshot,
                "stale": True,
                "refresh_error": "github_snapshot_failed",
                "refresh_error_detail": str(exc),
            }
        raise HTTPException(status_code=502, detail=f"GitHub snapshot failed: {exc}") from exc

    return await _store_snapshot(project_id, snapshot, db)


async def _get_snapshot_response(project_id: str, db) -> dict:
    cached_row = await _get_latest_snapshot_row(project_id, db)
    cached_snapshot = _extract_cached_snapshot(cached_row)
    if _is_snapshot_fresh(cached_snapshot):
        return cached_snapshot
    return await refresh_project_snapshot(project_id, force=True, db=db)


@router.get("/snapshot/{project_id}")
@limiter.limit("30/minute")
async def get_snapshot(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    try:
        return await _get_snapshot_response(project_id, db)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unexpected error fetching GitHub snapshot for %s", project_id)
        raise HTTPException(status_code=502, detail=f"GitHub snapshot failed: {exc}") from exc


@router.post("/poll/{project_id}")
@limiter.limit("3/minute")
async def poll_snapshot(request: Request, project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    try:
        return await refresh_project_snapshot(project_id, force=True, db=db)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unexpected error polling GitHub snapshot for %s", project_id)
        raise HTTPException(status_code=502, detail=f"GitHub refresh failed: {exc}") from exc





