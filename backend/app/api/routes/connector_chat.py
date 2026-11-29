"""connector_chat.py — FastAPI routes for connector-based project chat."""

from __future__ import annotations

import asyncio
import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.core.ai_utils import GenerationConfig, async_generate
from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.db_utils import maybe_single_data
from app.core.groq_client import GROQ_STRONG_MODEL
from app.core.features import (
    GITHUB_CONNECTOR_ENABLED,
    GOOGLE_DRIVE_ENABLED,
    require_feature,
)
from app.core.limiter import limiter
from app.core.memory import get_project_memory


router = APIRouter()
AI_REQUEST_TIMEOUT_SECONDS = float(os.environ.get("AI_REQUEST_TIMEOUT_SECONDS", "60"))


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = Field(default_factory=list)


class ChatMessage(BaseModel):
    role: str
    message: str
    created_at: str | None = None


class HistoryResponse(BaseModel):
    messages: list[ChatMessage]


class ChatResponse(BaseModel):
    response: str
    connectors_used: list[str]


async def _get_project_member(user_id: str, project_id: str, db) -> dict | None:
    result = await db.table("project_members").select("*").eq("user_id", user_id).eq("project_id", project_id).maybe_single().execute()
    return maybe_single_data(result) or {}


async def _get_latest_snapshots(project_id: str, db) -> dict:
    snapshots = {}
    for connector, snapshot_type in (
        ("github", "github_snapshot"),
        ("drive", "drive_snapshot"),
    ):
        result = await (
            db.table("ai_outputs")
            .select("content")
            .eq("project_id", project_id)
            .eq("type", snapshot_type)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = result.data or []
        if rows and isinstance(rows[0].get("content"), dict):
            snapshots[connector] = rows[0]["content"]
    return snapshots


def _format_github_summary(snapshot: dict) -> str:
    lines = []
    for commit in (snapshot.get("commits") or [])[:8]:
        author = commit.get("author") or {}
        lines.append(
            f"- Commit by {author.get('name') or author.get('login') or 'Unknown'}: "
            f"{commit.get('message') or 'No commit message'}"
        )
    for pull_request in (snapshot.get("pull_requests") or [])[:5]:
        lines.append(
            f"- Pull request: {pull_request.get('title') or 'Untitled'} "
            f"({pull_request.get('state') or 'unknown'})"
        )
    return "\n".join(lines)


def _format_drive_summary(snapshot: dict) -> str:
    lines = []
    for file in (snapshot.get("files") or [])[:12]:
        lines.append(f"- File: {file.get('name') or 'Untitled'}")
    for change in (snapshot.get("recent_changes") or [])[:8]:
        lines.append(
            f"- Recent change: {change.get('name') or change.get('file_name') or 'Unknown file'} "
            f"by {change.get('modifier') or 'Unknown'}"
        )
    return "\n".join(lines)


def _format_history(history: list[dict]) -> str:
    return "\n".join(
        f"{str(item.get('role') or 'user').title()}: "
        f"{item.get('message') or item.get('content') or ''}"
        for item in history[-10:]
        if isinstance(item, dict)
    )


async def _save_chat_message(
    project_id: str,
    user_id: str,
    role: str,
    message: str,
    db,
) -> None:
    await db.table("connector_chat_messages").insert({
        "project_id": project_id,
        "user_id": user_id,
        "role": role,
        "message": message,
    }).execute()


# ════════════════════════════════════════════════════════════
#  ROUTE 1 — POST /connector_chat/{project_id}
#
#  Send a message to the connector chat.
#  The message is processed and stored in the database.
# ════════════════════════════════════════════════════════════

@router.post("/{project_id}")
@limiter.limit("5/minute")
async def connector_chat(
    request: Request,
    project_id: str,
    chat_request: ChatRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    require_feature(
        GITHUB_CONNECTOR_ENABLED or GOOGLE_DRIVE_ENABLED,
        "Connector chat",
    )
    """Chat with the project connector data."""
    try:
        user_id = current_user["user_id"]
        
        # 1. Verify user is a member of the project
        is_member = await _get_project_member(user_id, project_id, db)
        if not is_member:
            raise HTTPException(status_code=403, detail="You are not a member of this project")
        
        # 2. Fetch project data for context
        # Fetch members with github usernames
        members_res = await db.table("project_members") \
            .select("user_id, role, users(name, github_username)") \
            .eq("project_id", project_id) \
            .execute()
        members_rows = members_res.data or []
        
        member_mapping = "\n".join(
            f"  - {(m.get('users') or {}).get('name', 'Unknown')} "
            f"(github: {(m.get('users') or {}).get('github_username') or 'not linked'})"
            for m in members_rows
        )
        
        # Fetch basic project state
        project_res = await db.table("projects").select("name, deadline").eq("id", project_id).maybe_single().execute()
        project_data = maybe_single_data(project_res) or {}
        
        # Fetch memory for health context
        memory = await get_project_memory(project_id)
        realtime = memory.get('realtime', {})
        periodic = memory.get('periodic', {})
        tasks_data = realtime.get('tasks', {})
        project_health = realtime.get('project', {}).get('health', 'unknown')
        last_bottleneck = periodic.get('agent_history', {}).get('last_bottleneck', {})
        bottleneck_summary = ', '.join(last_bottleneck.get('findings', [])[:2]) or 'No recent analysis'
        
        # Calculate days remaining
        days_remaining = None
        if project_data.get('deadline'):
            deadline_date = datetime.fromisoformat(project_data['deadline'].replace('Z', '+00:00'))
            days_remaining = max(0, (deadline_date - datetime.now(deadline_date.tzinfo)).days)
        
        # Build project context
        project_context = f"""
Project: {project_data.get('name', 'Unknown')}
Deadline: {project_data.get('deadline', 'No deadline set')}
Overall progress: {tasks_data.get('progress_pct', 0)}% of tasks complete
Days remaining: {days_remaining if days_remaining is not None else 'Not set'}
        
Team members and their GitHub usernames:
{member_mapping}
        
Project health from last analysis: {project_health}
Last bottleneck findings: {bottleneck_summary}
"""
        
        # 3. Fetch connector snapshots
        snapshots = await _get_latest_snapshots(project_id, db)
        
        # 4. Build context string
        context_parts = [project_context]  # Start with project context
        connectors_used = []
        
        if snapshots.get("github"):
            github_summary = _format_github_summary(snapshots["github"])
            if github_summary:
                context_parts.append(f"=== GITHUB DATA ===\n{github_summary}")
                connectors_used.append("github")
        
        if snapshots.get("drive"):
            drive_summary = _format_drive_summary(snapshots["drive"])
            if drive_summary:
                context_parts.append(f"=== DRIVE DATA ===\n{drive_summary}")
                connectors_used.append("drive")
        
        connector_context = "\n\n".join(context_parts) if context_parts else "No connector data available for this project."
        
        # 5. Build conversation history
        history_context = _format_history(chat_request.history)
        
        # 6. Create dynamic system instruction with project context
        dynamic_system_instruction = f"""
You are the NexusConnect project intelligence assistant — a smart analyst helping a student project team understand their external tool activity.

{project_context}

Connected tool data is provided below. Use it to answer questions specifically about this team's activity.

Rules:
- Always connect commit authors or Drive contributors back to the team member names above
- When asked about a specific member, look for their GitHub username or Drive contributor name in the data
- If data is not available for something, say so clearly — never invent activity
- Be direct and specific — students want to know what actually happened, not general advice
- If asked about progress or health, combine the task data above with the connector activity below
- Keep answers concise — 3-5 sentences unless detail is specifically requested
"""
        
        dynamic_chat_config = GenerationConfig(
            temperature=0.4,
            max_output_tokens=1024,
            system_instruction=dynamic_system_instruction
        )
        
        # 7. Call Groq
        # Build the prompt with connector data
        prompt_parts = []
        if connector_context:
            # Check if we have actual connector data (not just project context)
            has_connector_data = any(connector in connector_context for connector in ["=== GITHUB DATA ===", "=== DRIVE DATA ==="])
            if has_connector_data:
                prompt_parts.append(f"=== CONNECTED TOOL DATA ===\n\n{connector_context}")
            else:
                prompt_parts.append(f"=== PROJECT DATA ===\n\n{connector_context}")
        
        if history_context:
            prompt_parts.append(f"=== CONVERSATION HISTORY ===\n\n{history_context}")
        
        prompt_parts.append(f"User question: {chat_request.message}")
        prompt_parts.append("Please provide a helpful answer based on the available data.")
        
        full_prompt = "\n\n---\n\n".join(prompt_parts)
        
        try:
            assistant_response = (
                await async_generate(
                    GROQ_STRONG_MODEL,
                    full_prompt,
                    dynamic_chat_config,
                    timeout=AI_REQUEST_TIMEOUT_SECONDS,
                )
            ).strip()
        except asyncio.TimeoutError:
            assistant_response = "I'm having trouble accessing the data right now. Please try again."
        except Exception as e:
            print(f"Groq API error: {e}")
            assistant_response = "I'm having trouble accessing the data right now. Please try again."
        
        # 8. Save messages to database
        await _save_chat_message(project_id, user_id, "user", chat_request.message, db)
        await _save_chat_message(project_id, user_id, "assistant", assistant_response, db)
        
        # 9. Return response
        return ChatResponse(
            response=assistant_response,
            connectors_used=connectors_used
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Connector chat error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{project_id}/history")
@limiter.limit("30/minute")
async def get_chat_history(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    require_feature(
        GITHUB_CONNECTOR_ENABLED or GOOGLE_DRIVE_ENABLED,
        "Connector chat",
    )
    """Get chat history for the current user and project."""
    try:
        user_id = current_user["user_id"]
        
        # Verify user is a member of the project
        is_member = await _get_project_member(user_id, project_id, db)
        if not is_member:
            raise HTTPException(status_code=403, detail="You are not a member of this project")
        
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()

        # Get recent messages for this user+project from the last 24 hours
        result = await db.table("connector_chat_messages") \
            .select("role, message, created_at") \
            .eq("project_id", project_id) \
            .eq("user_id", user_id) \
            .gte("created_at", cutoff) \
            .order("created_at", desc=False) \
            .limit(20) \
            .execute()
        
        messages = []
        for row in (maybe_single_data(result) or []):
            messages.append(ChatMessage(
                role=row.get("role", ""),
                message=row.get("message", ""),
                created_at=row.get("created_at")
            ))
        
        return HistoryResponse(messages=messages)
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Get chat history error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")