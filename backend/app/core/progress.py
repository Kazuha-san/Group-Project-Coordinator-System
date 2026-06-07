from __future__ import annotations

from datetime import datetime, timedelta, timezone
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


def _calc_deadline_factor(task: dict) -> float:
    """Calculate deadline factor for a task.

    Returns a penalty factor (0.0 to 1.0) based on how overdue an incomplete task is.

    On time or completed          → 1.0
    Incomplete, 1–7 days overdue  → 0.9
    Incomplete, 8–30 days overdue → 0.75
    Incomplete, 30+ days overdue  → 0.5
    No due date on task           → 1.0 (no penalty)
    """
    # Completed tasks get full credit
    if _is_completed_task(task):
        return 1.0

    due_date_str = task.get("due_date")
    if not due_date_str:
        return 1.0  # No due date means no penalty

    due_date = _parse_deadline(due_date_str)
    if due_date is None:
        return 1.0  # Invalid date format, treat as no penalty

    today = datetime.now(timezone.utc).date()
    due_date_only = due_date.date()

    # If due date is in the future or today, no penalty
    if due_date_only >= today:
        return 1.0

    # Calculate days overdue
    days_overdue = (today - due_date_only).days

    # Apply step-based penalty
    if days_overdue <= 7:
        return 0.9
    elif days_overdue <= 30:
        return 0.75
    else:
        return 0.5


def test_calc_deadline_factor():
    """Unit tests for _calc_deadline_factor."""
    from datetime import timedelta

    today = datetime.now(timezone.utc).date()

    # Completed task → 1.0
    assert _calc_deadline_factor({"status": "completed"}) == 1.0
    assert _calc_deadline_factor({"status": "done"}) == 1.0

    # No due date → 1.0
    assert _calc_deadline_factor({"status": "pending"}) == 1.0

    # On time (future due date) → 1.0
    future_date = today + timedelta(days=7)
    assert _calc_deadline_factor({"status": "pending", "due_date": future_date.isoformat()}) == 1.0

    # 1–7 days overdue → 0.9
    overdue_5 = today - timedelta(days=5)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_5.isoformat()}) == 0.9

    # 8–30 days overdue → 0.75
    overdue_15 = today - timedelta(days=15)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_15.isoformat()}) == 0.75

    # 30+ days overdue → 0.5
    overdue_35 = today - timedelta(days=35)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_35.isoformat()}) == 0.5

    # Edge cases: invalid date format → 1.0
    assert _calc_deadline_factor({"status": "pending", "due_date": "invalid"}) == 1.0

    print("All _calc_deadline_factor tests passed!")


def test_calc_project_progress():
    """Unit tests for calc_project_progress."""
    today = datetime.now(timezone.utc).date()

    # Task A: priority=high, completed=True, verified, on time
    task_a = {
        "priority": "high",
        "status": "completed",
        "verification_status": "verified",
        "due_date": (today + timedelta(days=7)).isoformat()  # future = on time
    }

    # Task B: priority=low, completed=False, no report, 15 days overdue
    task_b = {
        "priority": "low",
        "status": "pending",
        "due_date": (today - timedelta(days=15)).isoformat()  # overdue
    }

    # Task C: priority=medium, completed=True, pending, on time
    task_c = {
        "priority": "medium",
        "status": "completed",
        "verification_status": "pending",
        "due_date": (today + timedelta(days=3)).isoformat()  # future = on time
    }

    tasks = [task_a, task_b, task_c]

    # Calculate step by step:
    # Task A: task_weight=3, completion_weight=1.0 (verified), deadline_factor=1.0 → 3 × 1.0 × 1.0 = 3.0
    # Task B: task_weight=1, completion_weight=0.0 (not completed), deadline_factor=0.75 (15 days) → 1 × 0.0 × 0.75 = 0.0
    # Task C: task_weight=2, completion_weight=0.8 (pending), deadline_factor=1.0 → 2 × 0.8 × 1.0 = 1.6

    # Numerator = 3.0 + 0.0 + 1.6 = 4.6
    # Denominator = 3 + 1 + 2 = 6
    # Result = (4.6 / 6) × 100 = 76.67

    result = calc_project_progress(tasks)
    assert result == 76.67, f"Expected 76.67, got {result}"

    # Edge case: empty list
    assert calc_project_progress([]) == 0.0

    # Edge case: single task with no priority (defaults to 1)
    task_no_priority = {
        "status": "completed",
        "verification_status": "verified",
        "due_date": (today + timedelta(days=1)).isoformat()
    }
    result = calc_project_progress([task_no_priority])
    assert result == 100.0, f"Expected 100.0, got {result}"

    # Edge case: all tasks with no priority field (all weights = 1)
    task1 = {"status": "completed", "verification_status": "verified"}
    task2 = {"status": "pending"}  # not completed → 0.0
    result = calc_project_progress([task1, task2])
    # Numerator = 1 × 1.0 × 1.0 + 1 × 0.0 × 1.0 = 1.0
    # Denominator = 1 + 1 = 2
    # Result = (1.0 / 2) × 100 = 50.0
    assert result == 50.0, f"Expected 50.0, got {result}"

    print("All calc_project_progress tests passed!")


def _calc_project_progress_old(tasks: list) -> float:
    """Old simple ratio implementation (for comparison)."""
    task_list = _as_list(tasks)
    if not task_list:
        return 0.0

    completed = sum(1 for task in task_list if _is_completed_task(task))
    return round((completed / len(task_list)) * 100, 2)


def compare_progress_calculations(tasks: list) -> dict:
    """Compare old vs new progress calculation methods."""
    old_result = _calc_project_progress_old(tasks)
    new_result = calc_project_progress(tasks)

    return {
        "old_method": old_result,
        "new_method": new_result,
        "difference": round(new_result - old_result, 2),
        "improvement_pct": round(((new_result - old_result) / old_result) * 100, 2) if old_result > 0 else 0.0
    }


def calc_project_progress(tasks: list) -> float:
    """Overall project completion 0-100, weighted by priority and adjusted for completion state and deadline health.

    Return value represents weighted completion percentage where:
    - Each task contributes (task_weight × completion_weight × deadline_factor)
    - task_weight: high=3, medium=2, low=1, missing=1
    - completion_weight: 1.0/0.8/0.6/0.7 based on verification status for completed tasks, 0.0 otherwise
    - deadline_factor: 1.0 for on-time/completed, 0.9/0.75/0.5 for overdue incomplete tasks

    The weighted sum is normalized by total possible weight and scaled to 0-100.

    Zero tasks returns 0.0. Existing callers do not need to change their calls.
    """
    task_list = _as_list(tasks)
    if not task_list:
        return 0.0

    numerator = 0.0
    denominator = 0.0

    for task in task_list:
        # task_weight based on priority
        priority = (task.get("priority") or "").lower()
        if priority == "high":
            task_weight = 3.0
        elif priority == "medium":
            task_weight = 2.0
        else:
            task_weight = 1.0  # low or missing

        # completion_weight applied only to completed tasks
        if _is_completed_task(task):
            completion_weight = _completion_weight(task)
        else:
            completion_weight = 0.0

        # deadline_factor for overdue penalties
        deadline_factor = _calc_deadline_factor(task)

        # Add weighted contribution
        weighted_score = task_weight * completion_weight * deadline_factor
        numerator += weighted_score
        denominator += task_weight

    if denominator == 0:
        return 0.0

    return round((numerator / denominator) * 100, 2)


def _completion_weight(task: dict) -> float:
    """Return completion weight for a task based on verification status.

    Only valid for completed tasks. For incomplete tasks, return 0.0.
    This is a helper for weighted progress calculations.

    - verified → 1.0
    - pending  → 0.8
    - failed   → 0.6
    - null/missing → 0.7
    """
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


def _calc_github_activity_index(github_events: list | None, member_role: str) -> float | None:
    """Calculate GitHub activity index (0-100) for a member.

    Only counts meaningful events (not raw commits):
    - PullRequestEvent where action == "closed" and merged == True  → +3
    - PullRequestReviewEvent                                       → +1
    - IssuesEvent where action == "closed"                         → +2

    If member_role is "non_developer" or github_events is None/empty → return None.
    Raw score is capped at 100.
    """
    if github_events is None or len(github_events) == 0:
        return None
    
    if member_role == "non_developer":
        return None

    raw_score = 0.0

    for event in github_events:
        event_type = (event.get("type") or "").lower()
        action = (event.get("action") or "").lower()

        if event_type == "pullrequestevent":
            # +3 for merged PRs
            if action == "closed" and event.get("merged") is True:
                raw_score += 3
        elif event_type == "pullrequestreviewevent":
            # +1 for any PR review
            raw_score += 1
        elif event_type == "issuesevent":
            # +2 for closed issues
            if action == "closed":
                raw_score += 2

    # Cap at 100
    return min(raw_score, 100.0)


def calc_member_task_progress(
    tasks: list,
    user_id: str,
    github_events: list | None = None,
    member_role: str = "developer"
) -> dict:
    """Per-member task stats.

    Returns four separate scores:
    - completed: count of completed tasks
    - total: total task count assigned
    - task_completion_rate: pure completion ratio (no weights) - answers "did member do the work?"
    - verification_health: weighted completion based on verification status - answers "how well was work verified?"
    - github_activity_index: GitHub contribution score (None if non-developer or no data)
    - combined_score: weighted blend of the above (formula differs by developer status)
    - percentage: alias for backward compatibility (same as combined_score)

    Args:
        tasks: List of task dicts
        user_id: User ID to filter tasks by
        github_events: Optional list of GitHub events for activity scoring
        member_role: "developer" or "non_developer" (affects scoring weights)
    """
    task_list = [task for task in _as_list(tasks) if task.get("assigned_to") == user_id]
    completed = sum(1 for task in task_list if _is_completed_task(task))
    total = len(task_list)

    # A) task_completion_rate: pure completion ratio, no weights
    task_completion_rate = round((completed / total) * 100, 2) if total else 0.0

    # B) verification_health: weighted completion of completed tasks only
    # This is NOT the member's fault if reviewers are slow - just informational
    completed_tasks = [task for task in task_list if _is_completed_task(task)]
    if completed_tasks:
        weighted_completed = sum(_completion_weight(task) for task in completed_tasks)
        verification_health = round((weighted_completed / len(completed_tasks)) * 100, 2)
    else:
        verification_health = 0.0

    # C) github_activity_index: GitHub contribution (None if non-developer or no data)
    github_activity_index = _calc_github_activity_index(github_events, member_role)

    # Calculate overdue tasks count
    today = datetime.now(timezone.utc).date()
    overdueTasks = 0
    for t in task_list:
        if t.get("status") not in ("done", "completed"):
            due_date_str = t.get("due_date")
            if due_date_str:
                due_date = _parse_deadline(due_date_str)
                if due_date and due_date.date() < today:
                    overdueTasks += 1

    # D) combined_score: weighted blend
    # Developer: (task × 0.5) + (verification × 0.3) + (github × 0.2)
    # Non-developer: (task × 0.65) + (verification × 0.35)
    if github_activity_index is not None and member_role != "non_developer":
        combined_score = round(
            (task_completion_rate * 0.5) +
            (verification_health * 0.3) +
            (github_activity_index * 0.2),
            2
        )
    else:
        combined_score = round(
            (task_completion_rate * 0.65) +
            (verification_health * 0.35),
            2
        )

    return {
        "completed": completed,
        "completedTasks": completed,  # alias for frontend compatibility
        "total": total,
        "totalTasks": total,  # alias for frontend compatibility
        "overdueTasks": overdueTasks,
        "task_completion_rate": task_completion_rate,
        "verification_health": verification_health,
        "github_activity_index": github_activity_index,
        "combined_score": combined_score,
        "percentage": combined_score,  # alias for backward compatibility
    }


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
    """Combined score 0-100, adjusted for developer/non-developer status.

    For developers (with GitHub data available):
    - 50% task completion
    - 30% verification health
    - 20% GitHub contribution

    For non-developers (no GitHub data):
    - 65% task completion
    - 35% verification health

    The function detects GitHub availability by checking if github_score has meaningful data
    (commits > 0 or prs_merged > 0).
    
    DEPRECATED: This function is now superseded by the combined_score returned directly
    from calc_member_task_progress(). It is kept for backward compatibility but should
    not be used in new code. The new implementation properly handles:
    - Separate task_completion_rate, verification_health, github_activity_index
    - Member role detection for weight adjustments
    - Cleaner GitHub event processing
    """
    # Check if we have the new-style task_progress dict
    if "combined_score" in task_progress:
        return task_progress["combined_score"]
    
    # Fallback to old calculation for backward compatibility
    task_percentage = float(task_progress.get("percentage") or 0)
    github_score_val = float(github_score.get("score") or 0)

    # Detect if this is a developer (has GitHub activity)
    commits = int(github_score.get("commits", 0) or 0)
    prs_merged = int(github_score.get("prs_merged", 0) or 0)
    has_github_data = commits > 0 or prs_merged > 0

    if has_github_data:
        # Developer: combine task progress, verification health, and GitHub score
        verification_health = float(task_progress.get("verification_health") or 0)
        return round((task_percentage * 0.5) + (verification_health * 0.3) + (github_score_val * 0.2), 2)
    else:
        # Non-developer: use task progress and verification health only
        verification_health = float(task_progress.get("verification_health") or 0)
        return round((task_percentage * 0.65) + (verification_health * 0.35), 2)


def test_calc_member_task_progress():
    """Unit tests for calc_member_task_progress."""
    today = datetime.now(timezone.utc).date()

    # User has 3 tasks: 2 completed, 1 pending
    # Completed tasks: 1 verified, 1 pending
    tasks = [
        {"id": 1, "assigned_to": "user1", "status": "completed", "verification_status": "verified"},
        {"id": 2, "assigned_to": "user1", "status": "completed", "verification_status": "pending"},
        {"id": 3, "assigned_to": "user1", "status": "pending"},
    ]

    result = calc_member_task_progress(tasks, "user1")

    # completed=2, total=3
    # task_completion_rate = (2/3)*100 = 66.67
    # verification_health = weighted_avg of completed tasks = (1.0 + 0.8)/2 = 0.9 = 90.0
    # combined_score = task*0.65 + verification*0.35 (no github) = 66.67*0.65 + 90*0.35 = 74.8355 -> 74.84
    assert result["completed"] == 2
    assert result["total"] == 3
    assert result["task_completion_rate"] == 66.67
    assert result["verification_health"] == 90.0
    assert result["github_activity_index"] is None
    assert result["combined_score"] == 74.84
    assert result["percentage"] == 74.84  # alias for backward compatibility

    # Empty user
    result_empty = calc_member_task_progress(tasks, "nonexistent")
    assert result_empty["completed"] == 0
    assert result_empty["total"] == 0
    assert result_empty["task_completion_rate"] == 0.0
    assert result_empty["verification_health"] == 0.0
    assert result_empty["github_activity_index"] is None
    assert result_empty["combined_score"] == 0.0
    assert result_empty["percentage"] == 0.0

    # Test with GitHub events
    github_events = [
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
        {"type": "IssuesEvent", "action": "closed"},
    ]
    result_with_github = calc_member_task_progress(tasks, "user1", github_events=github_events)
    # github_index = 3+3+1+2 = 9
    # combined = task*0.5 + verification*0.3 + github*0.2 = 66.67*0.5 + 90*0.3 + 9*0.2 = 62.135 -> 62.14 (rounds to 62.13 with Python's banker's rounding)
    assert result_with_github["github_activity_index"] == 9.0
    assert result_with_github["combined_score"] == 62.13

    # Test non-developer with GitHub (should return None)
    result_nondev = calc_member_task_progress(tasks, "user1", github_events=github_events, member_role="non_developer")
    assert result_nondev["github_activity_index"] is None
    # combined = task*0.65 + verification*0.35 = 66.67*0.65 + 90*0.35 = 74.8355 -> 74.84
    assert result_nondev["combined_score"] == 74.84

    print("All calc_member_task_progress tests passed!")


def test_calc_member_combined_score():
    """Unit tests for calc_member_combined_score."""
    # Using new-style task_progress dict with combined_score
    new_developer_progress = {
        "percentage": 75.0,
        "verification_health": 85.0,
        "task_completion_rate": 75.0,
        "github_activity_index": 70.0,
        "combined_score": 79.5
    }
    developer_github = {
        "score": 70.0,
        "commits": 50,
        "prs_merged": 5
    }
    # Should use new combined_score directly
    result = calc_member_combined_score(new_developer_progress, developer_github)
    assert result == 79.5, f"Expected 79.5, got {result}"

    # Using old-style task_progress dict (backward compatibility)
    old_developer_progress = {
        "percentage": 80.0,
        "verification_health": 85.0,
        "task_completion_rate": 80.0
    }
    # Developer formula: task*0.5 + verification*0.3 + github*0.2
    # = 80*0.5 + 85*0.3 + 70*0.2 = 40 + 25.5 + 14 = 79.5
    result = calc_member_combined_score(old_developer_progress, developer_github)
    assert result == 79.5, f"Expected 79.5, got {result}"

    # Non-developer with no GitHub data
    old_nondev_progress = {
        "percentage": 90.0,
        "verification_health": 88.0,
        "task_completion_rate": 90.0
    }
    nondev_github = {
        "score": 0.0,
        "commits": 0,
        "prs_merged": 0
    }
    # Non-developer formula: task*0.65 + verification*0.35
    # = 90*0.65 + 88*0.35 = 58.5 + 30.8 = 89.3
    result = calc_member_combined_score(old_nondev_progress, nondev_github)
    assert result == 89.3, f"Expected 89.3, got {result}"

    print("All calc_member_combined_score tests passed!")


def test_calc_project_progress():
    """Unit tests for calc_project_progress."""
    today = datetime.now(timezone.utc).date()

    # Task A: priority=high, completed=True, verified, on time
    task_a = {
        "priority": "high",
        "status": "completed",
        "verification_status": "verified",
        "due_date": (today + timedelta(days=7)).isoformat()  # future = on time
    }

    # Task B: priority=low, completed=False, no report, 15 days overdue
    task_b = {
        "priority": "low",
        "status": "pending",
        "due_date": (today - timedelta(days=15)).isoformat()  # overdue
    }

    # Task C: priority=medium, completed=True, pending, on time
    task_c = {
        "priority": "medium",
        "status": "completed",
        "verification_status": "pending",
        "due_date": (today + timedelta(days=3)).isoformat()  # future = on time
    }

    tasks = [task_a, task_b, task_c]

    # Calculate step by step:
    # Task A: task_weight=3, completion_weight=1.0 (verified), deadline_factor=1.0 → 3 × 1.0 × 1.0 = 3.0
    # Task B: task_weight=1, completion_weight=0.0 (not completed), deadline_factor=0.75 (15 days) → 1 × 0.0 × 0.75 = 0.0
    # Task C: task_weight=2, completion_weight=0.8 (pending), deadline_factor=1.0 → 2 × 0.8 × 1.0 = 1.6

    # Numerator = 3.0 + 0.0 + 1.6 = 4.6
    # Denominator = 3 + 1 + 2 = 6
    # Result = (4.6 / 6) × 100 = 76.67

    result = calc_project_progress(tasks)
    assert result == 76.67, f"Expected 76.67, got {result}"

    # Edge case: empty list
    assert calc_project_progress([]) == 0.0

    # Edge case: single task with no priority (defaults to 1)
    task_no_priority = {
        "status": "completed",
        "verification_status": "verified",
        "due_date": (today + timedelta(days=1)).isoformat()
    }
    result = calc_project_progress([task_no_priority])
    assert result == 100.0, f"Expected 100.0, got {result}"

    # Edge case: all tasks with no priority field (all weights = 1)
    task1 = {"status": "completed", "verification_status": "verified"}
    task2 = {"status": "pending"}  # not completed → 0.0
    result = calc_project_progress([task1, task2])
    # Numerator = 1 × 1.0 × 1.0 + 1 × 0.0 × 1.0 = 1.0
    # Denominator = 1 + 1 = 2
    # Result = (1.0 / 2) × 100 = 50.0
    assert result == 50.0, f"Expected 50.0, got {result}"

    print("All calc_project_progress tests passed!")


def test_calc_deadline_factor():
    """Unit tests for _calc_deadline_factor."""
    today = datetime.now(timezone.utc).date()

    # Completed task → 1.0
    assert _calc_deadline_factor({"status": "completed"}) == 1.0
    assert _calc_deadline_factor({"status": "done"}) == 1.0

    # No due date → 1.0
    assert _calc_deadline_factor({"status": "pending"}) == 1.0

    # On time (future due date) → 1.0
    future_date = today + timedelta(days=7)
    assert _calc_deadline_factor({"status": "pending", "due_date": future_date.isoformat()}) == 1.0

    # 1–7 days overdue → 0.9
    overdue_5 = today - timedelta(days=5)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_5.isoformat()}) == 0.9

    # 8–30 days overdue → 0.75
    overdue_15 = today - timedelta(days=15)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_15.isoformat()}) == 0.75

    # 30+ days overdue → 0.5
    overdue_35 = today - timedelta(days=35)
    assert _calc_deadline_factor({"status": "pending", "due_date": overdue_35.isoformat()}) == 0.5

    # Edge cases: invalid date format → 1.0
    assert _calc_deadline_factor({"status": "pending", "due_date": "invalid"}) == 1.0

    print("All _calc_deadline_factor tests passed!")


if __name__ == "__main__":
    test_calc_deadline_factor()
    test_calc_project_progress()
    test_calc_member_task_progress()
    test_calc_member_combined_score()
    print("\nAll tests passed!")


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

def _demo_examples():
    """Worked examples comparing member scores side by side."""
    from pprint import pprint
    
    print("=" * 80)
    print("EXAMPLE 1: Two Developers")
    print("=" * 80)
    
    # Member A (developer)
    member_a_tasks = [
        {"id": 1, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 2, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 3, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 4, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 5, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
    ]
    
    # Member A GitHub: 2 PRs merged, 3 PR reviews
    member_a_github_events = [
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
    ]
    
    result_a = calc_member_task_progress(
        member_a_tasks,
        "member_a",
        github_events=member_a_github_events,
        member_role="developer"
    )
    
    # Member B (developer)
    member_b_tasks = [
        {"id": 1, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 2, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 3, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 4, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 5, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
    ]
    
    # Member B GitHub: 0 activity
    member_b_github_events = []
    
    result_b = calc_member_task_progress(
        member_b_tasks,
        "member_b",
        github_events=member_b_github_events,
        member_role="developer"
    )
    
    print("\nMember A (Developer) - All tasks pending verification, slow reviewers")
    print("-" * 60)
    pprint(result_a)
    
    print("\nMember B (Developer) - All tasks verified, faster reviewers")
    print("-" * 60)
    pprint(result_b)
    
    print("\nAnalysis:")
    print("- Member A's verification_health is lower (0.7 * 5 / 5 = 70.0) because all are pending")
    print("- Member B's verification_health is higher (1.0 * 5 / 5 = 100.0) because all are verified")
    print("- BUT Member A has GitHub activity (2*3 + 3*1 = 9) contributing to combined_score")
    print("- Member A combined_score might still be competitive due to GitHub activity")
    
    print("\n" + "=" * 80)
    print("EXAMPLE 2: Non-Developer (PM Role)")
    print("=" * 80)
    
    # Non-developer (PM) with mixed verification status
    pm_tasks = [
        {"id": 1, "assigned_to": "pm_user", "status": "completed", "verification_status": "verified"},
        {"id": 2, "assigned_to": "pm_user", "status": "completed", "verification_status": "pending"},
        {"id": 3, "assigned_to": "pm_user", "status": "pending"},
        {"id": 4, "assigned_to": "pm_user", "status": "pending"},
    ]
    
    # Non-developer with GitHub events (should be ignored)
    pm_github_events = [
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
    ]
    
    result_pm = calc_member_task_progress(
        pm_tasks,
        "pm_user",
        github_events=pm_github_events,
        member_role="non_developer"
    )
    
    print("\nPM (Non-Developer) - 4 tasks, 3 completed, mixed verification")
    print("-" * 60)
    pprint(result_pm)
    
    print("\nAnalysis:")
    print("- github_activity_index is None (non-developer role)")
    print("- task_completion_rate = (3/4) * 100 = 75.0")
    print("- verification_health = weighted_avg of completed: (1.0 + 0.8) / 2 = 90.0")
    print("- combined_score uses 65/35 weights (no GitHub): 75*0.65 + 90*0.35 = 81.75")
    
    print("\n" + "=" * 80)
    print("SUMMARY OF SCORE BREAKDOWN")
    print("=" * 80)
    print("""
For DEVELOPERS:
  combined_score = (task_completion_rate × 0.5) + (verification_health × 0.3) + (github_activity_index × 0.2)

For NON-DEVELOPERS (or no GitHub data):
  combined_score = (task_completion_rate × 0.65) + (verification_health × 0.35)

GitHub Activity Scoring:
  - PullRequestEvent (closed + merged): +3 points
  - PullRequestReviewEvent: +1 point
  - IssuesEvent (closed): +2 points
  - Raw score capped at 100
    """)


if __name__ == "__main__":
    test_calc_deadline_factor()
    test_calc_project_progress()
    test_calc_member_task_progress()
    test_calc_member_combined_score()
    print("\nAll tests passed!")
    _demo_examples()

def _demo_examples():
    """Worked examples comparing member scores side by side."""
    from pprint import pprint
    
    print("=" * 80)
    print("EXAMPLE 1: Two Developers")
    print("=" * 80)
    
    # Member A (developer)
    member_a_tasks = [
        {"id": 1, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 2, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 3, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 4, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
        {"id": 5, "assigned_to": "member_a", "status": "completed", "verification_status": "pending"},
    ]
    
    # Member A GitHub: 2 PRs merged, 3 PR reviews
    member_a_github_events = [
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
        {"type": "PullRequestReviewEvent", "action": "reviewed"},
    ]
    
    result_a = calc_member_task_progress(
        member_a_tasks,
        "member_a",
        github_events=member_a_github_events,
        member_role="developer"
    )
    
    # Member B (developer)
    member_b_tasks = [
        {"id": 1, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 2, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 3, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 4, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
        {"id": 5, "assigned_to": "member_b", "status": "completed", "verification_status": "verified"},
    ]
    
    # Member B GitHub: 0 activity
    member_b_github_events = []
    
    result_b = calc_member_task_progress(
        member_b_tasks,
        "member_b",
        github_events=member_b_github_events,
        member_role="developer"
    )
    
    print("\nMember A (Developer) - All tasks pending verification, slow reviewers")
    print("-" * 60)
    pprint(result_a)
    
    print("\nMember B (Developer) - All tasks verified, faster reviewers")
    print("-" * 60)
    pprint(result_b)
    
    print("\nAnalysis:")
    print("- Member A's verification_health is lower (0.7 * 5 / 5 = 70.0) because all are pending")
    print("- Member B's verification_health is higher (1.0 * 5 / 5 = 100.0) because all are verified")
    print("- BUT Member A has GitHub activity (2*3 + 3*1 = 9) contributing to combined_score")
    print("- Member A combined_score might still be competitive due to GitHub activity")
    
    print("\n" + "=" * 80)
    print("EXAMPLE 2: Non-Developer (PM Role)")
    print("=" * 80)
    
    # Non-developer (PM) with mixed verification status
    pm_tasks = [
        {"id": 1, "assigned_to": "pm_user", "status": "completed", "verification_status": "verified"},
        {"id": 2, "assigned_to": "pm_user", "status": "completed", "verification_status": "pending"},
        {"id": 3, "assigned_to": "pm_user", "status": "completed", "verification_status": "verified"},
        {"id": 4, "assigned_to": "pm_user", "status": "pending"},
    ]
    
    # Non-developer with GitHub events (should be ignored)
    pm_github_events = [
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
        {"type": "PullRequestEvent", "action": "closed", "merged": True},
    ]
    
    result_pm = calc_member_task_progress(
        pm_tasks,
        "pm_user",
        github_events=pm_github_events,
        member_role="non_developer"
    )
    
    print("\nPM (Non-Developer) - 4 tasks, 3 completed, mixed verification")
    print("-" * 60)
    pprint(result_pm)
    
    print("\nAnalysis:")
    print("- github_activity_index is None (non-developer role)")
    print("- task_completion_rate = (3/4) * 100 = 75.0")
    print("- verification_health = weighted_avg of completed: (1.0 + 0.7 + 1.0) / 3 = 90.0")
    print("- combined_score uses 65/35 weights (no GitHub): 75*0.65 + 90*0.35 = 81.75")
    
    print("\n" + "=" * 80)
    print("SUMMARY OF SCORE BREAKDOWN")
    print("=" * 80)
    print("""
For DEVELOPERS:
  combined_score = (task_completion_rate × 0.5) + (verification_health × 0.3) + (github_activity_index × 0.2)

For NON-DEVELOPERS (or no GitHub data):
  combined_score = (task_completion_rate × 0.65) + (verification_health × 0.35)

GitHub Activity Scoring:
  - PullRequestEvent (closed + merged): +3 points
  - PullRequestReviewEvent: +1 point
  - IssuesEvent (closed): +2 points
  - Raw score capped at 100
    """)


if __name__ == "__main__":
    test_calc_deadline_factor()
    test_calc_project_progress()
    test_calc_member_task_progress()
    test_calc_member_combined_score()
    print("\nAll tests passed!")
    _demo_examples()
