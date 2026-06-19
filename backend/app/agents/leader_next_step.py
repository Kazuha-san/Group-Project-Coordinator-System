"""
leader_next_step.py — Leader Next Step Agent
Generates comprehensive next action recommendations for project leaders
based on bottlenecks, conflicts, progress, and team state.

Uses Gemini Flash for quick, context-aware leadership guidance.
"""

import asyncio
import json
import logging
from datetime import date
from typing import Optional

from app.core.ai_utils import safe_generate_json, safe_generate_text
from app.core.gemini import flash_config, pro_config, FLASH_MODEL
from app.core.supabase import get_supabase_client
from app.core.agent_context import build_shared_context, format_workspace_context

logger = logging.getLogger(__name__)


async def _get_latest_analysis(project_id: str, analysis_type: str) -> dict:
    """Fetch the most recent analysis result from ai_outputs table."""
    db = get_supabase_client()
    try:
        result = await db.table("ai_outputs").select(
            "content, created_at"
        ).eq("project_id", project_id).eq(
            "type", analysis_type
        ).order("created_at", desc=True).limit(1).execute()
        
        rows = getattr(result, "data", []) or []
        if rows:
            return rows[0].get("content", {})
    except Exception as e:
        logger.warning(f"Failed to fetch {analysis_type} analysis: {e}")
    
    return {}


def _build_prompt(
    project: dict,
    members: list,
    overdue_tasks: list,
    open_conflicts: list,
    bottlenecks: list,
    summary: str,
) -> str:
    """Build a comprehensive prompt for generating leader next steps."""
    
    total = project.get("total", 0) or 0
    done = project.get("done", 0) or 0
    pct = round((done / total) * 100) if total else 0
    
    members_text = "\n".join(
        f'- {m.get("name")}: {m.get("role_badge", "Member")}, '
        f'{m.get("done",0)}/{m.get("total",0)} tasks done, '
        f'{m.get("stuck",0)} stuck'
        for m in members
    )
    
    overdue_text = "\n".join(
        f'- "{t.get("title")}" ({t.get("assignee")}), {t.get("days_overdue")} days overdue'
        for t in overdue_tasks[:5]  # Top 5
    ) if overdue_tasks else "- None"
    
    conflicts_text = "\n".join(
        f'- [{(c.get("type") or "unknown").upper()}] {c.get("description")} (raised by {c.get("raised_by")})'
        for c in open_conflicts[:5]  # Top 5
    ) if open_conflicts else "- None"
    
    bottlenecks_text = "\n".join(
        f'- [{(b.get("severity") or "unknown").upper()}] {b.get("title")}: {b.get("description", "")[:100]}'
        for b in bottlenecks[:5] if isinstance(b, dict)  # Top 5
    ) if bottlenecks else "- None detected"
    
    return f"""
PROJECT STATE SUMMARY:
Project: {project.get('name')}
Deadline: {project.get('deadline')}
Progress: {done}/{total} tasks ({pct}% complete)
Days remaining: {project.get('days_remaining', 'Unknown')}

PROJECT WORKSPACE CONTEXT:
{format_workspace_context(project.get('workspace', {}))}

TEAM CAPACITY:
{members_text}

CURRENT BLOCKERS:
Overdue tasks:
{overdue_text}

Open conflicts:
{conflicts_text}

Detected bottlenecks:
{bottlenecks_text}

PROJECT CONTEXT:
{summary if summary else 'No project summary available yet.'}

---

As the project leader, what is the ONE most important action you should take right now to move this project forward successfully? 

Consider:
1. Which team member or area needs immediate attention?
2. Which blocker or bottleneck will have the biggest impact if resolved?
3. What action can realistically be completed today or tomorrow?
4. What decision needs to be made to unblock the team?

Provide a detailed, actionable paragraph (4-5 sentences) that:
- Names specific people/tasks when relevant
- Explains why this action matters NOW
- Gives concrete next steps
- Is encouraging but realistic

Focus on what the LEADER should do, not what the team should do.
"""


async def run_leader_next_step_agent(project_id: str) -> Optional[str]:
    """Generate a comprehensive next step recommendation for the project leader.
    
    Args:
        project_id: UUID of the project.
        
    Returns:
        A detailed paragraph of leader guidance, or None on error.
    """
    try:
        db = get_supabase_client()
        # Gather all context
        ctx = await build_shared_context(project_id)
        
        # Fetch latest analyses
        bottlenecks = await _get_latest_analysis(project_id, "bottleneck") or []
        if isinstance(bottlenecks, dict):
            bottlenecks = []
        
        # Fetch summary for context
        summary_result = await db.table("ai_outputs").select(
            "content"
        ).eq("project_id", project_id).eq(
            "type", "summary"
        ).order("created_at", desc=True).limit(1).execute()
        
        summary_content = ""
        rows = getattr(summary_result, "data", []) or []
        if rows:
            summary_content = rows[0].get("content", "")
        
        project_for_prompt = {
            "done": ctx.done_count,
            "total": ctx.total_count,
            "name": ctx.project.get("name"),
            "deadline": ctx.project.get("deadline"),
            "days_remaining": ctx.project.get("days_remaining"),
            "workspace": ctx.workspace,
        }
        
        prompt = _build_prompt(
            project_for_prompt,
            ctx.members,
            ctx.overdue_tasks,
            ctx.open_conflicts,
            bottlenecks if isinstance(bottlenecks, list) else [],
            summary_content,
        )
        
        logger.info(
            "Leader next step agent: members=%d, overdue=%d, conflicts=%d, bottlenecks=%d",
            len(ctx.members),
            len(ctx.overdue_tasks),
            len(ctx.open_conflicts),
            len(bottlenecks) if isinstance(bottlenecks, list) else 0,
        )
        
        # Call Gemini to generate a text response (not JSON)
        # Use pro_config for text generation, not flash_config which forces JSON
        next_step = await safe_generate_text(
            FLASH_MODEL,
            prompt,
            pro_config,
            fallback="Unable to generate guidance at this time. Review your project's bottlenecks and conflicts to identify the next priority."
        )
        
        if not next_step:
            next_step = "Unable to generate guidance at this time. Review your project's bottlenecks and conflicts."
        
        logger.info("Generated leader next step for project %s", ctx.project.get("name"))
        
        return next_step
        
    except Exception as e:
        logger.error(f"Error in leader_next_step_agent: {e}")
        return None