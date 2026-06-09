"""
agent_context.py — Shared Project Context Builder

This module builds the shared project context that all agents currently duplicate.
Looking at the codebase, every agent independently fetches: project row, tasks,
members, conflicts, and an external snapshot (GitHub or Drive). This centralizes
that into one async call.
"""

from dataclasses import dataclass
from datetime import date
import logging
from typing import Any, Dict, List

from app.core.project_utils import normalize_project_connectors
from app.core.memory import get_project_memory, build_memory_context_string
from app.core.supabase import db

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
    
    # Derived stats (computed in build(), not by agents)
    done_count: int
    total_count: int
    progress_pct: float
    overdue_tasks: list     # tasks past due date and not done


async def build_shared_context(
    project_id: str,
    fields: list[str] | None = None
) -> SharedProjectContext:
    """Build a complete shared context for all agents.
    
    Args:
        project_id: UUID of the project
        fields: Optional list of fields to fetch. If None, fetches everything.
        
    Returns:
        SharedProjectContext populated with necessary data
        
    Raises:
        Exception: If any database query fails (wrapped in try/except by caller)
    """
    # If fields is None, fetch everything (existing behaviour preserved)
    fetch_all = fields is None
    fetch_tasks    = fetch_all or "tasks"    in fields
    fetch_members  = fetch_all or "members"  in fields
    fetch_conflicts= fetch_all or "conflicts" in fields
    fetch_github   = fetch_all or "github"   in fields
    fetch_drive    = fetch_all or "drive"    in fields
    fetch_memory   = fetch_all or "memory"   in fields
    
    # Always fetch project row (required for everything)
    project_res = db.table("projects").select(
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
        tasks_res = db.table("tasks").select(
            "id, title, description, status, due_date, assigned_to, "
            "created_at, priority, project_id"
        ).eq("project_id", project_id).execute()
        tasks = tasks_res.data or []
    
    # Fetch members if needed
    members = []
    member_names: Dict[str, str] = {}
    if fetch_members:
        members_res = db.table("project_members").select(
            "user_id, role, role_badge, skill_description, "
            "users(id, name, email, github_username)"
        ).eq("project_id", project_id).execute()
        members_rows = members_res.data or []
        members = members_rows
        
        for m in members_rows:
            user = m.get("users") or {}
            if user.get("id"):
                member_names[user["id"]] = user.get("name") or user.get("email") or "Unknown"
    
    # Fetch conflicts if needed
    open_conflicts = []
    if fetch_conflicts:
        conflicts_res = db.table("conflicts").select(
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
    
    # Fetch external snapshot if needed (GitHub or Drive)
    external_snapshot: Dict[str, Any] = {}
    snapshot_type = "none"
    
    if fetch_github or fetch_drive:
        if connectors.get("github") and fetch_github:
            try:
                github_res = db.table("ai_outputs").select("content").eq(
                    "project_id", project_id
                ).eq("type", "github_snapshot").order("created_at", desc=True).limit(1).execute()
                if github_res.data and github_res.data[0].get("content"):
                    external_snapshot = github_res.data[0].get("content", {})
                    snapshot_type = "github"
            except Exception as exc:
                logger.warning(f"Failed to fetch GitHub snapshot for {project_id}: {exc}")
        
        elif connectors.get("drive") and fetch_drive:
            try:
                drive_res = db.table("ai_outputs").select("content").eq(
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
                        overdue_tasks.append({
                            "id": t.get("id"),
                            "title": t.get("title"),
                            "due_date": due,
                            "assigned_to": t.get("assigned_to"),
                        })
                except Exception:
                    continue
    
    return SharedProjectContext(
        project_id=project_id,
        project=project,
        tasks=tasks,
        members=members,
        member_names=member_names,
        open_conflicts=open_conflicts,
        connectors=connectors,
        project_type=project.get("project_type", "software"),
        memory_context=memory_context,
        external_snapshot=external_snapshot,
        snapshot_type=snapshot_type,
        done_count=done_count,
        total_count=total_count,
        progress_pct=progress_pct,
        overdue_tasks=overdue_tasks,
    )
