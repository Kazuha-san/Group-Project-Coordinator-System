"""
connector_chat.py — Chatbot API for connector monitor page
Allows users to ask questions about project connector data (GitHub, Drive, etc.)
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator
from app.core.limiter import limiter
from app.core.auth import get_current_user
from app.core.gemini import client, flash_config, FLASH_MODEL
from app.core.supabase import db
from app.core.memory import get_project_memory
import asyncio
import os
from google.genai import types

router = APIRouter()

# Constants
AI_REQUEST_TIMEOUT_SECONDS = float(os.environ.get("AI_REQUEST_TIMEOUT_SECONDS", "25"))
MAX_MESSAGE_LENGTH = 2000
MAX_HISTORY_LENGTH = 10

# Chat-specific Gemini config will be created dynamically with project context

# Request/Response Models
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    message: str  # content of the message
    created_at: Optional[str] = None

class ChatRequest(BaseModel):
    message: str = Field(..., max_length=MAX_MESSAGE_LENGTH)
    history: List[ChatMessage] = Field(default_factory=list)
    
    @validator('history')
    def limit_history(cls, v):
        # Limit to last 10 messages
        return v[-MAX_HISTORY_LENGTH:] if v else v

class ChatResponse(BaseModel):
    response: str
    connectors_used: List[str]

class HistoryResponse(BaseModel):
    messages: List[ChatMessage]

# Helper functions
def _first_row(result):
    rows = getattr(result, "data", None) or []
    return rows[0] if rows else None

def _format_github_summary(snapshot: dict) -> str:
    """Format GitHub snapshot data into a readable summary."""
    if not snapshot:
        return ""
    
    summary = []
    
    # Basic repo info
    repo = snapshot.get("repo", {})
    summary.append(f"Repo: {repo.get('full_name', 'N/A')}")
    summary.append(f"Description: {repo.get('description', 'N/A')}")
    summary.append(f"Last updated: {repo.get('updated_at', 'N/A')}")
    summary.append("")
    
    # Commits (last 10 only)
    commits = snapshot.get("commits", [])[:10]
    if commits:
        summary.append(f"Recent commits ({len(commits)} shown):")
        for commit in commits:
            author = commit.get("author", {})
            summary.append(f"  - {commit.get('sha', '')[:8]}: {commit.get('message', 'N/A')[:80]} by {author.get('login', 'N/A')}")
        summary.append("")
    
    # Contributors
    contributors = snapshot.get("contributors", [])
    if contributors:
        summary.append(f"Top contributors ({len(contributors)}):")
        for i, contrib in enumerate(contributors[:5]):
            summary.append(f"  {i+1}. {contrib.get('login', 'N/A')}: {contrib.get('contributions', 0)} contributions")
        summary.append("")
    
    # Open PRs
    pull_requests = snapshot.get("pull_requests", [])
    open_prs = [pr for pr in pull_requests if pr.get("state") == "open"]
    if open_prs:
        summary.append(f"Open PRs ({len(open_prs)}):")
        for pr in open_prs[:5]:
            summary.append(f"  - #{pr.get('number', 'N/A')}: {pr.get('title', 'N/A')[:60]} by {pr.get('user', {}).get('login', 'N/A')}")
        summary.append("")
    
    # Open issues
    issues = snapshot.get("issues", [])
    open_issues = [issue for issue in issues if issue.get("state") == "open"]
    if open_issues:
        summary.append(f"Open issues ({len(open_issues)}):")
        for issue in open_issues[:5]:
            summary.append(f"  - #{issue.get('number', 'N/A')}: {issue.get('title', 'N/A')[:60]} by {issue.get('user', {}).get('login', 'N/A')}")
        summary.append("")
    
    # Branches
    branches = snapshot.get("branches", [])
    if branches:
        summary.append(f"Branches ({len(branches)}):")
        for branch in branches[:5]:
            summary.append(f"  - {branch.get('name', 'N/A')}")
    
    return "\n".join(summary)

def _format_drive_summary(snapshot: dict) -> str:
    """Format Drive snapshot data into a readable summary."""
    if not snapshot:
        return ""
    
    summary = []
    
    # Basic info
    summary.append(f"Drive folder: {snapshot.get('folder_name', 'N/A')}")
    summary.append(f"Total files: {snapshot.get('total_files', 0)}")
    summary.append(f"Recent changes: {snapshot.get('recent_count', 0)}")
    summary.append("")
    
    # Contributors
    contributors = snapshot.get("contributors", [])
    if contributors:
        summary.append(f"Contributors ({len(contributors)}):")
        for contrib in contributors[:5]:
            summary.append(f"  - {contrib.get('name', 'N/A')} ({contrib.get('email', 'N/A')})")
        summary.append("")
    
    # Recent changes with intelligence
    recent_changes = snapshot.get("recent_changes", [])
    if recent_changes:
        summary.append("Recent changes with intelligence:")
        for i, change in enumerate(recent_changes[:5]):
            file_name = change.get("file_name", "Unknown file")
            summary.append(f"  {i+1}. {file_name}")
            
            # Extract intelligence fields
            blockers = change.get("extracted_intelligence", {}).get("blockers", [])
            tasks = change.get("extracted_intelligence", {}).get("tasks", [])
            decisions = change.get("extracted_intelligence", {}).get("decisions", [])
            progress_notes = change.get("extracted_intelligence", {}).get("progress_notes", [])
            
            if blockers:
                summary.append(f"     Blockers: {', '.join(blockers[:2])}")
            if tasks:
                summary.append(f"     Tasks identified: {', '.join(tasks[:2])}")
            if decisions:
                summary.append(f"     Decisions: {', '.join(decisions[:2])}")
            if progress_notes:
                summary.append(f"     Progress notes: {', '.join(progress_notes[:2])}")
        
        summary.append("")
    
    return "\n".join(summary)

def _format_history(history: List[ChatMessage]) -> str:
    """Format conversation history for context."""
    if not history:
        return ""
    
    formatted = []
    for msg in history:
        role_display = "User" if msg.role == "user" else "Assistant"
        formatted.append(f"{role_display}: {msg.message}")
    
    return "\n\n".join(formatted)

async def _get_project_member(user_id: str, project_id: str) -> bool:
    """Check if user is a member of the project."""
    result = db.table("project_members") \
        .select("user_id") \
        .eq("user_id", user_id) \
        .eq("project_id", project_id) \
        .execute()
    
    return len(result.data or []) > 0

async def _get_latest_snapshots(project_id: str) -> dict:
    """Get the latest GitHub and Drive snapshots for a project."""
    snapshots = {"github": None, "drive": None}
    
    # Get most recent github_snapshot
    github_result = db.table("ai_outputs") \
        .select("content, created_at, type") \
        .eq("project_id", project_id) \
        .eq("type", "github_snapshot") \
        .order("created_at", desc=True) \
        .limit(1) \
        .execute()
    
    if github_result.data:
        snapshots["github"] = github_result.data[0].get("content", {})
    
    # Get most recent drive_snapshot
    drive_result = db.table("ai_outputs") \
        .select("content, created_at, type") \
        .eq("project_id", project_id) \
        .eq("type", "drive_snapshot") \
        .order("created_at", desc=True) \
        .limit(1) \
        .execute()
    
    if drive_result.data:
        snapshots["drive"] = drive_result.data[0].get("content", {})
    
    return snapshots

async def _save_chat_message(project_id: str, user_id: str, role: str, message: str):
    """Save a chat message to the database."""
    db.table("connector_chat_messages").insert({
        "project_id": project_id,
        "user_id": user_id,
        "role": role,
        "message": message,
        "created_at": "now()"
    }).execute()

# API Endpoints
@router.post("/{project_id}")
@limiter.limit("10/minute")
async def connector_chat(
    request: Request,
    project_id: str,
    chat_request: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    """Chat with the project connector data."""
    try:
        user_id = current_user["user_id"]
        
        # 1. Verify user is a member of the project
        is_member = await _get_project_member(user_id, project_id)
        if not is_member:
            raise HTTPException(status_code=403, detail="You are not a member of this project")
        
        # 2. Fetch project data for context
        # Fetch members with github usernames
        members_res = db.table("project_members") \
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
        project_res = db.table("projects").select("name, deadline").eq("id", project_id).maybe_single().execute()
        project_data = project_res.data or {}
        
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
        snapshots = await _get_latest_snapshots(project_id)
        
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
        
        # Create dynamic chat config
        dynamic_chat_config = types.GenerateContentConfig(
            temperature=0.4,
            max_output_tokens=1024,
            system_instruction=dynamic_system_instruction
        )
        
        # 7. Call Gemini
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
            response = await asyncio.wait_for(
                client.aio.models.generate_content(
                    model=FLASH_MODEL,
                    contents=full_prompt,
                    config=dynamic_chat_config
                ),
                timeout=AI_REQUEST_TIMEOUT_SECONDS
            )
            assistant_response = response.text.strip()
        except asyncio.TimeoutError:
            assistant_response = "I'm having trouble accessing the data right now. Please try again."
        except Exception as e:
            print(f"Gemini API error: {e}")
            assistant_response = "I'm having trouble accessing the data right now. Please try again."
        
        # 8. Save messages to database
        await _save_chat_message(project_id, user_id, "user", chat_request.message)
        await _save_chat_message(project_id, user_id, "assistant", assistant_response)
        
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
    current_user: dict = Depends(get_current_user)
):
    """Get chat history for the current user and project."""
    try:
        user_id = current_user["user_id"]
        
        # Verify user is a member of the project
        is_member = await _get_project_member(user_id, project_id)
        if not is_member:
            raise HTTPException(status_code=403, detail="You are not a member of this project")
        
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()

        # Get recent messages for this user+project from the last 24 hours
        result = db.table("connector_chat_messages") \
            .select("role, message, created_at") \
            .eq("project_id", project_id) \
            .eq("user_id", user_id) \
            .gte("created_at", cutoff) \
            .order("created_at", desc=False) \
            .limit(20) \
            .execute()
        
        messages = []
        for row in (result.data or []):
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