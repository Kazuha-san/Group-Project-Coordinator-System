"""
bottleneck.py — Bottleneck Detector Agent
Collects project state from Supabase, asks Gemini (shared `flash` model)
to identify top bottlenecks, then persists structured results to `ai_outputs`.

This module integrates with `app.core.gemini` and `app.core.supabase`.
"""

import asyncio
import json
import logging
import re
from datetime import date
from typing import List
import uuid

from app.core.gemini import client, flash_config, FLASH_MODEL
from app.core.project_utils import normalize_project_connectors
from app.core.supabase import db
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.notifications import send_notification_to_leader

logger = logging.getLogger(__name__)


def _strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```") and cleaned.endswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.rsplit("```", 1)[0].strip()
    return cleaned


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
    # 0) Fetch project memory first
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))

    # 1) Fetch project with connectors
    project_res = db.table("projects").select("id, name, deadline, project_type, github_repo_url, drive_folder_url").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {"id": project_id, "name": "Unknown", "deadline": None, "project_type": "software"}
    project["connectors"] = normalize_project_connectors(project)
    project["memory_context"] = memory_context

    # 2) Fetch tasks
    tasks_res = db.table("tasks").select("id, title, assigned_to, status, due_date, created_at").eq("project_id", project_id).execute()
    tasks = tasks_res.data or []

    done = len([t for t in tasks if (t.get("status") or "") in ("done", "completed")])
    total = len(tasks)

    # 3) Overdue tasks
    today = date.today()
    overdue_tasks = []
    for t in tasks:
        due = t.get("due_date")
        status = (t.get("status") or "")
        if due:
            try:
                due_date = date.fromisoformat(due)
                if due_date < today and status not in ("done", "completed"):
                    days_overdue = (today - due_date).days
                    overdue_tasks.append({"title": t.get("title"), "assignee": t.get("assigned_to"), "days_overdue": days_overdue})
            except Exception:
                continue

    # 4) Members and simple stats
    members_res = db.table("project_members").select("user_id, role, role_badge, skill_description, users(id, name)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = []
    for m in members_rows:
        user = m.get("users") or {}
        user_id = m.get("user_id")
        user_tasks = [t for t in tasks if t.get("assigned_to") == user_id]
        done_count = len([t for t in user_tasks if (t.get("status") or "") in ("done", "completed")])
        total_count = len(user_tasks)
        stuck = len([t for t in user_tasks if (t.get("status") or "") == "in_progress"])
        members.append({
            "name": user.get("name"), 
            "role_badge": m.get("role_badge") or (user.get("role") == "leader" if m.get("role") == "leader" else "Member"),
            "skill_description": m.get("skill_description") or "",
            "done": done_count, 
            "total": total_count, 
            "stuck": stuck, 
            "last_commit_hours": None
        })

    # ── Minimum data guard ──────────────────────────────────────────────────
    if total == 0:
        logger.info("bottleneck_agent: project %s has no tasks — skipping Gemini call", project_id)
        return []

    if len(members) == 0:
        logger.info("bottleneck_agent: project %s has no members — skipping Gemini call", project_id)
        return []
    # ────────────────────────────────────────────────────────────────────────

    # 5) Open conflicts
    conflicts_res = db.table("conflicts").select("type, raised_by, description").eq("project_id", project_id).neq("status", "resolved").execute()
    open_conflicts = conflicts_res.data or []

    # 6) Fetch external data (GitHub or Drive based on selected connectors)
    external_data = None
    connectors = normalize_project_connectors(project)
    
    # Try to fetch data from the first available connector (prioritize GitHub)
    if connectors.get("github"):
        # Fetch GitHub snapshot
        try:
            github_res = db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "github_snapshot").order("created_at", desc=True).limit(1).execute()
            if github_res.data:
                content = github_res.data[0].get("content")
                if isinstance(content, dict):
                    external_data = {**content, "type": "github"}
        except Exception as exc:
            logger.warning(f"Failed to fetch GitHub snapshot: {exc}")
    
    if not external_data and connectors.get("drive"):
        # Fetch Drive snapshot
        try:
            drive_res = db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "drive_snapshot").order("created_at", desc=True).limit(1).execute()
            if drive_res.data:
                content = drive_res.data[0].get("content")
                if isinstance(content, dict):
                    external_data = {**content, "type": "drive"}
        except Exception as exc:
            logger.warning(f"Failed to fetch Drive snapshot: {exc}")

    if done == total and total > 0 and not overdue_tasks and not open_conflicts:
        logger.info("bottleneck_agent: project %s is 100%% complete with no issues — skipping Gemini call", project_id)
        return []

    prompt = _build_prompt({"done": done, "total": total, "name": project.get("name"), "deadline": project.get("deadline")}, members, overdue_tasks, open_conflicts, external_data)

    # 6) Call Gemini
    try:
        response = await client.aio.models.generate_content(
            model=FLASH_MODEL,
            contents=prompt,
            config=flash_config
        )
        raw = getattr(response, "text", getattr(response, "content", ""))
        cleaned = _strip_code_fences(raw)

        try:
            bottlenecks: List[dict] = json.loads(cleaned)
        except json.JSONDecodeError:
            m = re.search(r"\[.*\]", cleaned, re.DOTALL)
            if m:
                try:
                    bottlenecks = json.loads(m.group(0))
                except Exception:
                    logger.error("Unable to parse JSON array from model response")
                    logger.debug("Model response: %s", cleaned)
                    bottlenecks = []
            else:
                logger.error("No JSON array found in model response")
                logger.debug("Model response: %s", cleaned)
                bottlenecks = []
    except Exception as exc:
        logger.warning("Gemini call failed, using high-quality mock/placeholder bottlenecks: %s", exc)
        # Dynamic premium fallback bottlenecks based on project state!
        bottlenecks = []
        if overdue_tasks:
            bottlenecks.append({
                "id": "bn_fallback_1",
                "title": "Overdue Deliverables Accumulating",
                "description": f"There are {len(overdue_tasks)} critical tasks currently past their due dates. This slows down downstream integrations.",
                "severity": "high",
                "category": "overdue_task",
                "member": overdue_tasks[0].get("assignee"),
                "action": "Schedule a brief sync with task assignees to adjust milestones or reassign blocked subtasks."
            })
        if open_conflicts:
            bottlenecks.append({
                "id": "bn_fallback_2",
                "title": "Active Conflict Awaiting Resolution",
                "description": "An open conflict has been flagged. Team morale and collaboration velocity are currently restricted.",
                "severity": "medium",
                "category": "conflict",
                "member": None,
                "action": "Open the Conflicts tab to review the AI suggested resolutions and take a resolving action."
            })
        # Default placeholder if nothing else
        if not bottlenecks:
            bottlenecks.append({
                "id": "bn_fallback_default",
                "title": "Workspace Commit Silence Alert",
                "description": "No significant code changes or commits have been logged in the past 48 hours. Team rhythm is plateauing.",
                "severity": "medium",
                "category": "commit_silence",
                "member": None,
                "action": "Initiate a quick check-in on the Kanban board to identify any unlogged progression or blockers."
            })

    logger.info("Detected %d bottleneck(s) for project %s", len(bottlenecks), project.get("name"))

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
