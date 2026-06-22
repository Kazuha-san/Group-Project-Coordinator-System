"""
bottleneck.py — Bottleneck Detector Agent
Collects project state from Supabase, asks Gemini (shared `flash` model)
to identify top bottlenecks, then persists structured results to `ai_outputs`.

This module integrates with `app.core.gemini`, `app.core.supabase`, and `app.core.agent_context`.
"""

import asyncio
import json
import logging
from datetime import date, datetime
from typing import List
import uuid

from app.core.ai_utils import safe_generate_json
from app.core.gemini import flash_config, FLASH_MODEL
from app.core.groq_client import groq_generate_json_with_backup, GROQ_STRONG_MODEL
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import get_supabase_client
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.notifications import send_notification_to_leader
from app.core.agent_context import build_shared_context, format_workspace_context
from app.core.db_utils import maybe_single_data

logger = logging.getLogger(__name__)


def _build_prompt(project: dict, members: List[dict], overdue_tasks: List[dict], open_conflicts: List[dict], external_data: dict = None) -> str:
    total = project.get("total", 0) or 0
    done = project.get("done", 0) or 0
    pct = round((done / total) * 100) if total else 0
    
    # Calculate days remaining
    days_remaining = None
    deadline_str = project.get("deadline")
    if deadline_str:
        try:
            deadline_date = datetime.fromisoformat(deadline_str.replace('Z', '+00:00')).date()
            today = date.today()
            days_remaining = (deadline_date - today).days
        except Exception:
            days_remaining = None

    members_text = "\n".join(
        f'- {m.get("name")}: {m.get("role_badge", "Member")} | {m.get("skill_description", "No specific skills listed")}, '
        f'{m.get("done",0)}/{m.get("total",0)} tasks done, '
        f'{m.get("stuck",0)} stuck in progress, last commit {m.get("last_commit_hours") or "N/A"}h ago'
        for m in members
    )
    tasks_text = "\n".join(
        f'- "{t.get("title")}" [{", ".join(t.get("tags") or [])}] assigned to {t.get("assignee")}, {t.get("days_overdue")} days overdue'
        for t in overdue_tasks
    ) if overdue_tasks else "- No overdue tasks"
    conflicts_text = "\n".join(
        f'- [{c.get("type")} ] raised by {c.get("raised_by")}: "{c.get("description")}"'
        for c in open_conflicts
    ) if open_conflicts else "- No open conflicts"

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

PROJECT WORKSPACE CONTEXT:
{format_workspace_context(project.get('workspace', {}))}

Given this project state, identify the top bottlenecks and explain why each is a risk.

PROJECT: {project.get('name')} | Deadline: {project.get('deadline')} ({f"{days_remaining} days remaining" if days_remaining is not None else "deadline not set"}) | Progress: {done}/{total} tasks ({pct}%)

TEAM:
{members_text}

OVERDUE TASKS:
{tasks_text}

OPEN CONFLICTS:
{conflicts_text}{external_context}

CRITICAL ANALYSIS NEEDED:
- Project is only {pct}% complete with {total - done} tasks remaining{f" and ONLY {days_remaining} days until deadline" if days_remaining else ""}
- {len(open_conflicts)} open conflict(s) need resolution
- {len(overdue_tasks)} overdue task(s) blocking progress

YOU MUST IDENTIFY BOTTLENECKS. A project at {pct}% progress is BEHIND SCHEDULE. With {total - done} tasks remaining{f" and only {days_remaining} days left" if days_remaining else ""}, this is a SERIOUS deadline risk.

Return a JSON object with a single key "bottlenecks" containing an array of the top 3 to 5 bottlenecks. Each item must have:
- id: "bn_1", "bn_2", etc.
- title: under 8 words, specific to this project (not generic)
- description: exactly 2 sentences — first sentence states the specific problem with names/numbers, second sentence explains why it puts the deadline at risk
- severity: "high" if deadline impact is immediate (e.g., <10 days left and <50% progress, critical conflicts), "medium" if developing risk (e.g., <50% progress with approaching deadline), "low" if minor
- category: "commit_silence" | "overdue_task" | "low_velocity" | "conflict" | "deadline_risk" | "blocked_dependency"
- member: the specific member name this affects, or null if team-wide
- action: one concrete action the leader should take TODAY — name the specific task or person, not generic advice

MANDATORY BOTTLENECKS TO IDENTIFY:
1. If progress < 50% AND days_remaining < 14: This is a "deadline_risk" bottleneck
2. If open_conflicts > 0: Each conflict is a "conflict" bottleneck  
3. If overdue_tasks > 0: Each is an "overdue_task" bottleneck
4. If any member has 0 tasks done: This is "low_velocity" bottleneck
5. If progress is significantly behind schedule: This is "deadline_risk"

Do not return an empty array unless the project is 100% complete with no conflicts or overdue tasks. This project at {pct}% progress HAS BOTTLENECKS.
"""


async def run_bottleneck_agent(project_id: str, notify: bool = False) -> List[dict]:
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
        "project": ctx.project,  # Pass full project for any additional fields
        "workspace": ctx.workspace,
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

    logger.info(
        "Bottleneck agent data for %s: members=%d, overdue_tasks=%d, open_conflicts=%d, progress=%d/%d",
        project_id,
        len(ctx.members),
        len(ctx.overdue_tasks),
        len(ctx.open_conflicts),
        ctx.done_count,
        ctx.total_count,
    )

    # Call Gemini using the centralized ai_utils wrapper
    logger.info("Sending prompt to Groq for bottleneck analysis")
    bottlenecks = await groq_generate_json_with_backup(
        primary_model=GROQ_STRONG_MODEL,
        system="You are an intelligent project management assistant. Always respond with valid JSON only.",
        user=prompt,
        fallback=[]
    )

    # Normalize Gemini's output. The model is asked for a JSON array, but it
    # sometimes wraps the array in an object (e.g. {"bottlenecks": [...]}),
    # returns a single object instead of a list, or returns something else
    # entirely. Coerce all of these into a List[dict] so downstream code
    # (which calls .get() on each item) never blows up.
    if isinstance(bottlenecks, dict):
        if isinstance(bottlenecks.get("bottlenecks"), list):
            bottlenecks = bottlenecks["bottlenecks"]
        elif bottlenecks:
            # A single bottleneck object returned on its own
            bottlenecks = [bottlenecks]
        else:
            bottlenecks = []
    elif not isinstance(bottlenecks, list):
        logger.warning(
            "Unexpected bottlenecks type from Gemini for project %s: %s",
            project_id, type(bottlenecks).__name__,
        )
        bottlenecks = []

    # Drop any non-dict entries (e.g. if Gemini returned a list of strings)
    bottlenecks = [b for b in bottlenecks if isinstance(b, dict)]

    logger.info("Bottleneck analysis result type: %s, length: %d", type(bottlenecks).__name__, len(bottlenecks) if isinstance(bottlenecks, list) else 0)
    if bottlenecks and isinstance(bottlenecks, list):
        logger.info("Sample bottleneck: %s", str(bottlenecks[0])[:200] if bottlenecks[0] else "Empty")
    
    logger.info("Detected %d bottleneck(s) for project %s", len(bottlenecks) if isinstance(bottlenecks, list) else 0, ctx.project.get("name"))

    db = get_supabase_client()
    
    # Fetch previous bottleneck to compare high severity items
    prev_high_titles = set()
    try:
        prev = await db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "bottleneck").order("created_at", desc=True).limit(1).maybe_single().execute()
        prev_content = (maybe_single_data(prev) or {}).get("content")
        if isinstance(prev_content, list):
            prev_high_titles = {b.get("title") for b in prev_content if isinstance(b, dict) and str(b.get("severity", "")).lower() == "high"}
    except Exception:
        prev_high_titles = set()
    
    # Persist the result into ai_outputs table
    try:
        await db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "bottleneck",
            "content": bottlenecks,
            "created_at": date.today().isoformat(),
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert ai_outputs row: %s", exc)

    high_severity = [b for b in bottlenecks if str(b.get("severity", "")).lower() == "high"]
    if notify and high_severity:
        new_high = [b for b in high_severity if b.get("title") not in prev_high_titles]
        if new_high:
            try:
                project_row = await db.table("projects").select("leader_id").eq("id", project_id).maybe_single().execute()
                leader_id = (maybe_single_data(project_row) or {}).get("leader_id")
            except Exception:
                leader_id = None
            if leader_id:
                asyncio.create_task(send_notification_to_leader(
                    project_id=project_id,
                    type="bottleneck_found",
                    title=f"{len(new_high)} new high severity bottleneck(s) detected",
                    message=new_high[0].get("title"),
                    link=f"/project/{project_id}/leader/insights",
                ))

    # Store findings in periodic memory
    try:
        if bottlenecks:
            severities = ["low", "medium", "high"]
            severity_vals = [str(b.get("severity") or "low").lower() for b in bottlenecks]
            valid_sevs = [s for s in severity_vals if s in severities]
            max_sev = max(valid_sevs, key=severities.index) if valid_sevs else "low"
            
            await update_periodic_context(project_id, 'bottleneck', {
                'findings': [b.get('description', b.get('title', '')) for b in bottlenecks],
                'severity': max_sev
            })
    except Exception as exc:
        logger.warning("Failed to update periodic memory: %s", exc)

    return bottlenecks


if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.bottleneck <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_bottleneck_agent(pid))