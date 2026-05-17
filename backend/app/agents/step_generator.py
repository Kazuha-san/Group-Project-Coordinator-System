# """
# step_generator.py — AI Step Generator Agent
# Uses Gemini 2.5 Pro (better reasoning) with streaming for live typing effect.
# Triggered on dashboard load or manually by member.


"""step_generator.py — AI Step Generator Agent

Provides streaming step suggestions for a project member using the shared
`pro` Gemini model. Exposes:
- `stream_steps_for_member(project_id, user_id)` — async generator yielding text chunks
- `generate_steps_for_member(project_id, user_id)` — returns final text

The frontend calls `/api/agents/steps/{project_id}/{user_id}` to show a live typing effect.
"""

from __future__ import annotations

import re
from typing import AsyncGenerator

from app.core.gemini import client, pro_config
from app.core.supabase import db


def _build_member_prompt(member_name: str, tasks: list[dict], recent_commits: list[dict], upcoming_deadlines: list[dict]) -> str:
    tasks_text = "\n".join(f'- {t.get("title")}' for t in tasks)
    commits_text = "\n".join(f'- {c.get("message")[:80]} (at {c.get("committed_at")})' for c in recent_commits)
    deadlines_text = "\n".join(f'- {d.get("title")} due {d.get("due_date")}' for d in upcoming_deadlines)

    return f"""
You are a practical project advisor for a student developer named {member_name}.

Current open tasks:
{tasks_text or '- (none)'}

Recent commits by the member:
{commits_text or '- (none)'}

Upcoming deadlines:
{deadlines_text or '- (none)'}

Produce 3 short, specific, actionable next steps the member should do today. Format as a numbered list with a short title and one sentence each.
"""


async def stream_steps_for_member(project_id: str, user_id: str) -> AsyncGenerator[str, None]:
    """Stream step suggestions for a project member as text chunks.

    Yields plain text chunks suitable for a `StreamingResponse`.
    """
    # 1) Fetch member info
    user_res = db.table("users").select("id, name, github_username").eq("id", user_id).maybe_single().execute()
    user = user_res.data or {"name": "Member"}

    # 2) Fetch member's open tasks
    tasks_res = db.table("tasks").select("id, title, status, due_date").eq("project_id", project_id).eq("assigned_to", user_id).neq("status", "done").execute()
    tasks = tasks_res.data or []

    # 3) Recent commits — try to read latest github_snapshot from ai_outputs
    commits = []
    snap_res = db.table("ai_outputs").select("content").eq("project_id", project_id).eq("type", "github_snapshot").order("created_at", desc=True).limit(1).execute()
    snapshot = snap_res.data[0].get("content") or {} if snap_res.data else {}
    if snapshot:
        github_uname = user.get("github_username") or ''
        name_lower = (user.get("name") or '').lower()
        commits = [
            c for c in (snapshot.get("commits") or [])
            if c.get("author") and (
                (github_uname and github_uname.lower() in str(c.get("author", {}).get("login") or '').lower()) or
                (name_lower and name_lower in str(c.get("author", {}).get("name") or '').lower())
            )
        ]

    # 4) Upcoming deadlines
    upcoming = []
    for t in tasks:
        if t.get("due_date"):
            upcoming.append({"title": t.get("title"), "due_date": t.get("due_date")})

    prompt = _build_member_prompt(user.get("name") or "Member", tasks, commits, upcoming)

    resp = await client.aio.models.generate_content_stream(
        model='gemini-2.5-pro',
        contents=prompt,
        config=pro_config
    )

    async for chunk in resp:
        text = getattr(chunk, "text", None) or getattr(chunk, "content", None) or ''
        if text:
            yield text


async def generate_steps_for_member(project_id: str, user_id: str) -> str:
    """Return the final generated steps as a single string."""
    parts = []
    async for chunk in stream_steps_for_member(project_id, user_id):
        parts.append(chunk)
    return "".join(parts)


__all__ = ["stream_steps_for_member", "generate_steps_for_member"]
