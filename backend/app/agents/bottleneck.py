"""
bottleneck.py — Bottleneck Detector Agent
Collects project state from Supabase, asks Gemini (shared `flash` model)
to identify top bottlenecks, then persists structured results to `ai_outputs`.

This module integrates with `app.core.gemini`, `app.core.supabase`, and `app.core.agent_context`.
"""

import asyncio
import json
import logging
from datetime import date
from typing import List
import uuid

from app.core.ai_utils import safe_generate_json
from app.core.gemini import flash_config, FLASH_MODEL
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import db
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.notifications import send_notification_to_leader
from app.core.agent_context import build_shared_context

logger = logging.getLogger(__name__)


def _build_prompt(project: dict, members: List[dict], overdue_tasks: List[dict], open_conflicts: List[dict], external_data: dict = None) -> str:
    total = project.get("total", 0) or 0
    done = project.get("done", 0) or 0
    pct = round((done / total) * 100) if total else 0

    members_text = "\n".join(
        f'- {m.get("name")}: {m.get("role_badge", "Member")} | {m.get("skill_description", "No specific skills listed")}, '
        f'{m.get("done",0)}/{m.get("total",0)} tasks done, '
        f'{m.get("stuck",0)} stuck in progress, last commit {m.get("last_commit_hours") or "N/A"}h ago'
        for m in members
    )
    tasks_text = "\n".join(
        f'- "{t.get("title")}" assigned to {t.get("assignee")}, {t.get("days_overdue")} days overdue'
        for t in overdue_tasks
    )
    conflicts_text = "\n".join(
        f'- [{c.get("type")} ] raised by {c.get("raised_by")}: "{c.get("description")}"'
        for c in open_conflicts
    )

    external_context = ""
    if external_data:
        if external_data.get("type") == "github":
            commits = external_data.get("commits", [])
            contributors = external_data.get("contributors", [])
            external_context = f"\nGITHUB ACTIVITY:\nRecent commits: {len(commits)}\nActive contributors: {len(contributors)}"
        elif external_data.get("type") == "drive":
            files = external_data.get("files", [])
            recent = external_data.get("recent_changes", [])
            contributors_raw = external_data.get("contributors", [])
            # Collect all extracted intelligence from recent file changes
            blockers: list = []
            tasks: list = []
            decisions: list = []
            progress_notes: list = []
            for rc in recent:
                extracted = rc.get("extracted") or {}
                blockers.extend(extracted.get("blockers", []))
                tasks.extend(extracted.get("tasks_mentioned", []))
                decisions.extend(extracted.get("decisions", []))
                progress_notes.extend(extracted.get("progress_notes", []))
            # Build contributor name list
            if contributors_raw and isinstance(contributors_raw[0], dict):
                contributor_names = [c.get("name", "") for c in contributors_raw if c.get("name")]
            else:
                contributor_names = [str(c) for c in contributors_raw]
            blockers_text = ", ".join(blockers) if blockers else "none identified"
            tasks_text_ext = ", ".join(tasks) if tasks else "none identified"
            decisions_text = ", ".join(decisions) if decisions else "none identified"
            progress_text = ", ".join(progress_notes) if progress_notes else "none"
            contributors_text = ", ".join(contributor_names) if contributor_names else "unknown"
            external_context = (
                f"\nDRIVE ACTIVITY:"
                f"\n  Files in folder: {len(files)}"
                f"\n  Recently modified (last 24h): {len(recent)} files"
                f"\n  Extracted blockers from docs: {blockers_text}"
                f"\n  Mentioned tasks: {tasks_text_ext}"
                f"\n  Decisions made: {decisions_text}"
                f"\n  Progress notes: {progress_text}"
                f"\n  Active contributors: {contributors_text}"
            )


    return f"""
PROJECT MEMORY (What has happened so far):
{project.get('memory_context', 'No history yet.')}

Given this project state, identify the top bottlenecks and explain why each is a risk.

PROJECT: {project.get('name')} | Deadline: {project.get('deadline')} | Progress: {done}/{total} tasks ({pct}%)

TEAM:
{members_text}

OVERDUE TASKS:
{tasks_text}

OPEN CONFLICTS:
{conflicts_text}{external_context}

Return a JSON array of the top 3 to 5 bottlenecks only. Each item must have:
- id: "bn_1", "bn_2", etc.
- title: under 8 words, specific to this project (not generic)
- description: exactly 2 sentences — first sentence states the specific problem with names/numbers, second sentence explains why it puts the deadline at risk
- severity: "high" if deadline impact is immediate, "medium" if developing, "low" if minor
- category: "commit_silence" | "overdue_task" | "low_velocity" | "conflict" | "deadline_risk" | "blocked_dependency"
- member: the specific member name this affects, or null if team-wide
- action: one concrete action the leader should take TODAY — name the specific task or person, not generic advice

Do not return generic bottlenecks. Every bottleneck must reference specific data from the project above. If there are no real bottlenecks, return an empty array. Do not invent problems.
"""


async def run_bottleneck_agent(project_id: str) -> List[dict]:
    """Collect data from Supabase, ask Gemini for bottlenecks, persist results.

    Args:
        project_id: UUID of the project.

    Returns:
        List of bottleneck dicts (may be empty on error).
    """
    # Use shared context builder
    ctx = await build_shared_context(project_id)

    # Build project dict for prompt (only what _build_prompt needs)
    project_for_prompt = {
        "done": ctx.done_count,
        "total": ctx.total_count,
        "name": ctx.project.get("name"),
        "deadline": ctx.project.get("deadline"),
        "memory_context": ctx.memory_context,
    }

    # Build external_data for prompt
    external_data = None
    if ctx.external_snapshot:
        external_data = {
            **ctx.external_snapshot,
            "type": ctx.snapshot_type,
        }

    prompt = _build_prompt(
        project_for_prompt,
        ctx.members,
        ctx.overdue_tasks,
        ctx.open_conflicts,
        external_data,
    )

    # Call Gemini using the centralized ai_utils wrapper
    bottlenecks = await safe_generate_json(FLASH_MODEL, prompt, flash_config, fallback=[])

    logger.info("Detected %d bottleneck(s) for project %s", len(bottlenecks), ctx.project.get("name"))

    # Persist the result into ai_outputs table
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "bottleneck",
            "content": bottlenecks,
            "created_at": date.today().isoformat(),
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert ai_outputs row: %s", exc)

    high_severity = [b for b in bottlenecks if str(b.get("severity", "")).lower() == "high"]
    if high_severity:
        asyncio.create_task(send_notification_to_leader(
            project_id=project_id,
            type="bottleneck_found",
            title=f"{len(high_severity)} high severity bottleneck(s) detected",
            message=high_severity[0].get("title"),
            link=f"/project/{project_id}/leader/insights",
        ))

    # Store findings in periodic memory
    try:
        if bottlenecks:
            severities = ["low", "medium", "high"]
            severity_vals = [b.get("severity", "low").lower() for b in bottlenecks]
            valid_sevs = [s for s in severity_vals if s in severities]
            max_sev = max(valid_sevs, key=severities.index) if valid_sevs else "low"
            
            await update_periodic_context(project_id, 'bottleneck', {
                'findings': [b.get('description', b.get('title', '')) for b in bottlenecks],
                'severity': max_sev
            })
    except Exception as exc:
        logger.warning("Failed to update periodic memory: %s", exc)

    # Store findings in periodic memory before returning
    try:
        # Determine highest severity among bottlenecks
        severities = [b.get('severity', 'low').lower() for b in bottlenecks]
        severity_order = ['low', 'medium', 'high']
        max_sev = max(severities, key=lambda s: severity_order.index(s)) if severities else 'low'
        await update_periodic_context(project_id, 'bottleneck', {
            'findings': [b.get('description', b.get('title', '')) for b in bottlenecks],
            'severity': max_sev,
        })
    except Exception as exc:
        logging.getLogger(__name__).warning("Failed to update periodic context for bottleneck: %s", exc)
    return bottlenecks


if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.bottleneck <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_bottleneck_agent(pid))
