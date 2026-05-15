"""
step_generator.py — AI Step Generator Agent
Uses Gemini 2.5 Pro (better reasoning) with streaming for live typing effect.
Triggered on dashboard load or manually by member.

Import the shared pro model — do NOT create a new instance here.
"""

from app.core.gemini import pro
from app.core.supabase import db
from typing import AsyncGenerator


async def stream_steps_for_member(project_id: str, user_id: str) -> AsyncGenerator[str, None]:
    """
    Streams personalized next steps for a team member.
    Frontend receives chunks and renders a live typing effect.
    """

    # 1. Fetch member's open tasks
    # TODO: query tasks where assigned_to = user_id and status != 'done'

    # 2. Fetch recent GitHub activity for this member
    # TODO: pull from ai_outputs github_snapshot filtered by contributor

    # 3. Fetch upcoming deadlines
    # TODO: query tasks where due_date within next 48h

    member_context = {
        "open_tasks": [],           # fill from step 1
        "recent_commits": [],       # fill from step 2
        "upcoming_deadlines": [],   # fill from step 3
        "stale_tasks": [],          # tasks not touched in 24h
    }

    prompt = f"""
    You are a project advisor for a student software developer.
    
    Their current situation:
    {member_context}
    
    Give them 3-5 specific, actionable next steps for today.
    Be direct and practical. Reference their actual tasks by name.
    Format each step as a numbered list item with a short title and one sentence of detail.
    """

    # Stream the response
    response = await pro.generate_content_async(prompt, stream=True)

    async for chunk in response:
        if chunk.text:
            yield chunk.text

    # TODO: after streaming, store final output in ai_outputs with type='steps'
