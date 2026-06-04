from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


DAY_SECONDS = 24 * 60 * 60


def _clamp(value: float, minimum: float, maximum: float) -> float:
    return max(minimum, min(maximum, value))


def _as_list(value: Any) -> list:
    return value if isinstance(value, list) else []


def _is_completed_task(task: dict) -> bool:
    return task.get("status") in {"done", "completed"}


def _unwrap_snapshot(github_snapshot: dict | None) -> dict:
    if not github_snapshot:
        return {}
    if isinstance(github_snapshot, dict) and isinstance(github_snapshot.get("content"), dict):
        return github_snapshot["content"]
    return github_snapshot


def _parse_deadline(deadline: str | None) -> datetime | None:
    if not deadline:
        return None

    try:
        parsed = datetime.fromisoformat(deadline.replace("Z", "+00:00"))
    except ValueError:
        return None

    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)

    return parsed


def _matches_github_user(record: dict, github_username: str) -> bool:
    if not github_username:
        return False

    login = record.get("author", {}).get("login") or record.get("user", {}).get("login") or record.get("login")
    name = record.get("author", {}).get("name") or record.get("user", {}).get("name") or record.get("name")
    candidate = f"{login or ''} {name or ''}".lower()
    return github_username.lower() in candidate


def calc_project_progress(tasks: list) -> float:
    """Overall project completion 0-100.

    Currently this is the simple ratio of completed tasks to total tasks, using only the
    task status field. Later it can incorporate AI agent scores, bottleneck penalties,
    and deadline proximity weighting without changing callers.
    """
    task_list = _as_list(tasks)
    if not task_list:
        return 0.0

    completed = sum(1 for task in task_list if _is_completed_task(task))
    return round((completed / len(task_list)) * 100, 2)


def _completion_weight(task: dict) -> float:
    if not _is_completed_task(task):
        return 0.0

    status = (task.get("verification_status") or "").lower()
    if status == "verified":
        return 1.0
    if status == "pending":
        return 0.8
    if status == "failed":
        return 0.6
    return 0.7


def calc_member_task_progress(tasks: list, user_id: str) -> dict:
    """Per-member task stats.

    Currently this counts how many tasks are assigned to the member and how many of
    those are complete. Later it can weight task complexity, blocker severity, and
    deadline urgency.
    """
    task_list = [task for task in _as_list(tasks) if task.get("assigned_to") == user_id]
    completed = sum(1 for task in task_list if _is_completed_task(task))
    total = len(task_list)
    weighted_completed = sum(_completion_weight(task) for task in task_list)
    percentage = round((weighted_completed / total) * 100, 2) if total else 0.0

    return {"completed": completed, "total": total, "percentage": percentage}


def calc_member_github_score(github_snapshot: dict, github_username: str) -> dict:
    """GitHub contribution score.

    Currently this uses commit count as the main signal, with merged PRs returned as
    supporting metadata. Later it can include PR weight, issue closures, and code review
    activity while keeping the same interface for agents and UI code.
    """
    snapshot = _unwrap_snapshot(github_snapshot)
    commits = _as_list(snapshot.get("commits"))
    pull_requests = _as_list(snapshot.get("pull_requests"))
    contributors = _as_list(snapshot.get("contributors"))

    contributor_match = next(
        (
            contributor
            for contributor in contributors
            if str(contributor.get("login") or contributor.get("name") or contributor.get("author", {}).get("login") or "").lower() == github_username.lower()
        ),
        None,
    )

    if contributor_match:
        member_commits = int(contributor_match.get("contributions") or contributor_match.get("commits") or 0)
    else:
        member_commits = sum(1 for commit in commits if _matches_github_user(commit, github_username))

    if contributors:
        total_commits = sum(int(contributor.get("contributions") or contributor.get("commits") or 0) for contributor in contributors)
    else:
        total_commits = len(commits)

    prs_merged = sum(
        1
        for pull_request in pull_requests
        if pull_request.get("merged_at") and _matches_github_user(pull_request, github_username)
    )

    score = round((member_commits / total_commits) * 100, 2) if total_commits else 0.0

    return {"commits": member_commits, "prs_merged": prs_merged, "score": _clamp(score, 0, 100)}


def calc_member_combined_score(task_progress: dict, github_score: dict) -> float:
    """Combined score 0-100.

    Currently this is a weighted score using 70% task completion and 30%
    GitHub contribution score. Later it can absorb AI output scores, bottleneck
    penalties, and deadline proximity weighting.
    """
    task_percentage = float(task_progress.get("percentage") or 0)
    github_percentage = float(github_score.get("score") or 0)
    return round((task_percentage * 0.7) + (github_percentage * 0.3), 2)


def calc_deadline_health(deadline: str, project_progress: float) -> dict:
    """Returns deadline health details.

    Currently this compares remaining days against a simple linear expected-progress ramp
    toward the deadline. Later it can incorporate project scope, AI estimates, blockers,
    and non-linear deadline pressure.
    """
    deadline_dt = _parse_deadline(deadline)
    if deadline_dt is None:
        return {"days_remaining": 0, "is_at_risk": False, "expected_progress": 0}

    now = datetime.now(timezone.utc)
    days_remaining = int((deadline_dt - now).total_seconds() // DAY_SECONDS)
    expected_progress = 100 if days_remaining < 0 else _clamp(round(((30 - days_remaining) / 30) * 100, 2), 0, 100)
    is_at_risk = days_remaining < 0 or (days_remaining <= 7 and float(project_progress or 0) < expected_progress)

    return {
        "days_remaining": days_remaining,
        "is_at_risk": is_at_risk,
        "expected_progress": expected_progress,
    }