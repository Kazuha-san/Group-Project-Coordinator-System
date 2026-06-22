"""
agent_context.py — Shared Project Context Builder

This module builds the shared project context that all agents currently duplicate.
Looking at the codebase, every agent independently fetches: project row, tasks,
members, conflicts, and an external snapshot (GitHub or Drive). This centralizes
that into one async call.

This file has been migrated to async pattern where db is passed as a parameter.
"""

from dataclasses import dataclass
from datetime import date, datetime, timezone
import logging
from typing import Any, Dict, List

from app.core.db_utils import maybe_single_data
from app.core.project_utils import normalize_project_connectors
from app.core.memory import get_project_memory, build_memory_context_string


logger = logging.getLogger(__name__)


@dataclass
class SharedProjectContext:
    project_id: str
    project: dict           # full project row
    tasks: list             # all tasks for project
    members: list           # project_members joined with users
    member_names: dict      # {user_id: name} lookup
    open_conflicts: list    # conflicts where status != 'resolved'
    connectors: dict        # normalized connector config
    project_type: str       # 'software' | 'general' | 'drive'
    memory_context: str     # formatted string for Gemini prompts
    external_snapshot: dict # github_snapshot or drive_snapshot content
    snapshot_type: str      # 'github' | 'drive' | 'none'
    workspace: dict         # workspace row for project
    
    # Derived stats (computed in build(), not by agents)
    done_count: int
    total_count: int
    progress_pct: float
    overdue_tasks: list     # tasks past due date and not done


def format_workspace_context(workspace: dict) -> str:
    """Render the project workspace (tech stack, deliverables, constraints, dependencies)
    as a readable text block for inclusion in Gemini prompts."""
    if not workspace:
        return "No workspace context defined."
    lines = []
    if workspace.get("deliverables"):
        lines.append("What we're building: " + ", ".join(workspace["deliverables"]))
    if workspace.get("tech_stack"):
        lines.append("Tech stack: " + ", ".join(workspace["tech_stack"]))
    if workspace.get("dependencies"):
        lines.append("Dependencies: " + ", ".join(workspace["dependencies"]))
    if workspace.get("constraints"):
        lines.append("Constraints: " + ", ".join(workspace["constraints"]))
    return "\n".join(lines) if lines else "No workspace context defined."


async def build_shared_context(
    project_id: str,
    db=None,
    fields: list[str] | None = None
) -> SharedProjectContext:
    """Build a complete shared context for all agents.
    
    Args:
        project_id: UUID of the project
        db: Async Supabase client
        fields: Optional list of fields to fetch. If None, fetches everything.
        
    Returns:
        SharedProjectContext populated with necessary data
        
    Raises:
        Exception: If any database query fails (wrapped in try/except by caller)
    """
    if db is None:
        from app.core.database import get_db
        from app.core.supabase import SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
        from supabase import acreate_client
        db = await acreate_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    
    # If fields is None, fetch everything (existing behaviour preserved)
    fetch_all = fields is None
    fetch_tasks    = fetch_all or "tasks"    in fields
    fetch_members  = fetch_all or "members"  in fields
    fetch_conflicts= fetch_all or "conflicts" in fields
    fetch_github   = fetch_all or "github"   in fields
    fetch_drive    = fetch_all or "drive"    in fields
    fetch_memory   = fetch_all or "memory"   in fields
    fetch_workspace= fetch_all or "workspace" in fields
    
    # Always fetch project row (required for everything)
    project_res = await db.table("projects").select(
        "id, name, description, deadline, created_at, project_type, "
        "github_repo_url, drive_folder_url, connectors"
    ).eq("id", project_id).maybe_single().execute()
    project = project_res.data or {
        "id": project_id, 
        "name": "Unknown", 
        "description": "", 
        "deadline": None, 
        "created_at": None,
        "project_type": "software",
        "github_repo_url": None,
        "drive_folder_url": None,
        "connectors": {}
    }
    
    # Normalize connectors
    connectors = normalize_project_connectors(project)
    
    # Fetch tasks if needed
    tasks = []
    if fetch_tasks:
        tasks_res = await db.table("tasks").select(
            "id, title, description, status, due_date, assigned_to, "
            "created_at, priority, project_id, tags, ai_context"
        ).eq("project_id", project_id).execute()
        tasks = tasks_res.data or []
    
    # Fetch members if needed
    members = []
    member_names: Dict[str, str] = {}
    if fetch_members:
        try:
            members_res = await db.table("project_members").select(
                "user_id, role, role_badge, skill_description, "
                "users(id, name, email, github_username, skills)"
            ).eq("project_id", project_id).execute()
        except Exception as exc:
            logger.warning(
                "users.skills not available for project_members join, retrying without it: %s",
                exc,
            )
            members_res = await db.table("project_members").select(
                "user_id, role, role_badge, skill_description, "
                "users(id, name, email, github_username)"
            ).eq("project_id", project_id).execute()

        members_rows = members_res.data or []

        # Apply fallback: if leader didn't set skill_description, use member's own profile skills when available
        for m in members_rows:
            if not m.get("skill_description"):
                user_skills = (m.get("users") or {}).get("skills") or ""
                if user_skills:
                    m["skill_description"] = user_skills

        members = members_rows
        
        for m in members_rows:
            user = m.get("users") or {}
            if user.get("id"):
                member_names[user["id"]] = user.get("name") or user.get("email") or "Unknown"
    
    # Fetch conflicts if needed
    open_conflicts = []
    if fetch_conflicts:
        conflicts_res = await db.table("conflicts").select(
            "id, type, raised_by, description, severity, created_at, status"
        ).eq("project_id", project_id).neq("status", "resolved").execute()
        open_conflicts = conflicts_res.data or []
    
    # Fetch memory if needed
    memory_context = ""
    if fetch_memory:
        memory = await get_project_memory(project_id)
        memory_context = build_memory_context_string(
            memory.get('realtime', {}), 
            memory.get('periodic', {})
        )

    # Fetch workspace row if needed
    workspace = {}
    if fetch_workspace:
        workspace_res = await db.table("project_workspaces").select(
            "tech_stack, dependencies, constraints, deliverables, notes"
        ).eq("project_id", project_id).maybe_single().execute()
        workspace = workspace_res.data or {}
    
    # Fetch external snapshot if needed (GitHub or Drive)
    external_snapshot: Dict[str, Any] = {}
    snapshot_type = "none"
    
    if fetch_github or fetch_drive:
        if connectors.get("github") and fetch_github:
            try:
                github_res = await db.table("ai_outputs").select("content").eq(
                    "project_id", project_id
                ).eq("type", "github_snapshot").order("created_at", desc=True).limit(1).execute()
                if github_res.data and github_res.data[0].get("content"):
                    external_snapshot = github_res.data[0].get("content", {})
                    snapshot_type = "github"
            except Exception as exc:
                logger.warning(f"Failed to fetch GitHub snapshot for {project_id}: {exc}")
        
        elif connectors.get("drive") and fetch_drive:
            try:
                drive_res = await db.table("ai_outputs").select("content").eq(
                    "project_id", project_id
                ).eq("type", "drive_snapshot").order("created_at", desc=True).limit(1).execute()
                if drive_res.data and drive_res.data[0].get("content"):
                    external_snapshot = drive_res.data[0].get("content", {})
                    snapshot_type = "drive"
            except Exception as exc:
                logger.warning(f"Failed to fetch Drive snapshot for {project_id}: {exc}")
    
    # Compute derived stats (only if we have tasks)
    done_count = 0
    total_count = 0
    progress_pct = 0.0
    overdue_tasks = []
    
    if fetch_tasks:
        done_count = len([t for t in tasks if (t.get("status") or "") in ("done", "completed")])
        total_count = len(tasks)
        progress_pct = (done_count / total_count * 100) if total_count > 0 else 0.0
        
        # Compute overdue tasks
        today = date.today()
        for t in tasks:
            due = t.get("due_date")
            status = (t.get("status") or "")
            if due:
                try:
                    due_date = date.fromisoformat(due)
                    if due_date < today and status not in ("done", "completed"):
                        # Get assignee name from member_names lookup
                        assigned_to = t.get("assigned_to")
                        assignee_name = member_names.get(assigned_to, "Unknown") if assigned_to else "Unassigned"
                        days_overdue = (today - due_date).days
                        overdue_tasks.append({
                            "id": t.get("id"),
                            "title": t.get("title"),
                            "due_date": due,
                            "assigned_to": assigned_to,
                            "assignee": assignee_name,
                            "days_overdue": days_overdue,
                            "tags": t.get("tags") or [],
                        })
                except Exception:
                    continue
    
    # Enrich members with task stats and commit info
    enriched_members = []
    for m in members:
        user = m.get("users") or {}
        user_id = m.get("user_id") or user.get("id")
        
        # Compute per-member task stats
        member_tasks = [t for t in tasks if t.get("assigned_to") == user_id]
        member_done = len([t for t in member_tasks if (t.get("status") or "") in ("done", "completed")])
        member_total = len(member_tasks)
        member_stuck = len([t for t in member_tasks if (t.get("status") or "") == "in_progress"])
        
        # Extract name from nested user object
        member_name = user.get("name") or user.get("email") or "Unknown"
        
        # Compute last commit hours (if GitHub snapshot exists)
        last_commit_hours = None
        if external_snapshot and snapshot_type == "github":
            commits = external_snapshot.get("commits", [])
            github_username = (user.get("github_username") or "").lower()
            member_commits = [
                c for c in commits
                if (github_username and github_username == str((c.get("author") or {}).get("login") or "").lower())
                or (member_name.lower() in str((c.get("author") or {}).get("name") or "").lower())
            ]
            if member_commits:
                try:
                    latest_commit_time = member_commits[0].get("commit", {}).get("author", {}).get("date")
                    if latest_commit_time:
                        commit_dt = datetime.fromisoformat(latest_commit_time.replace("Z", "+00:00"))
                        now = datetime.now(timezone.utc)
                        last_commit_hours = round((now - commit_dt).total_seconds() / 3600)
                except Exception:
                    pass
        
        enriched_members.append({
            **m,
            "name": member_name,
            "done": member_done,
            "total": member_total,
            "stuck": member_stuck,
            "last_commit_hours": last_commit_hours,
        })
    
    return SharedProjectContext(
        project_id=project_id,
        project=project,
        tasks=tasks,
        members=enriched_members,
        member_names=member_names,
        open_conflicts=open_conflicts,
        connectors=connectors,
        workspace=workspace,
        project_type=project.get("project_type", "software"),
        memory_context=memory_context,
        external_snapshot=external_snapshot,
        snapshot_type=snapshot_type,
        done_count=done_count,
        total_count=total_count,
        progress_pct=progress_pct,
        overdue_tasks=overdue_tasks,
    )