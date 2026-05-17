"""
conflict.py — Conflict Resolution Agent

Analyzes a structured conflict report and returns neutral resolution guidance.
The route layer stores the response in ai_outputs.
"""

from __future__ import annotations

import json
import re
from typing import Any

from app.core.gemini import client, flash_config
from app.core.supabase import db


def _extract_json(text: str) -> Any:
    cleaned = text.strip()

    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE).strip()
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3].strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            return json.loads(match.group(0))
        raise


async def analyze_conflict(conflict: dict, project_context: dict) -> dict:
    """
    Analyze a conflict and generate resolution options for the project leader.

    Returns a JSON-compatible dict with:
    - neutral_summary
    - suggestions
    """

    prompt = f"""
    You are a neutral project mediator analyzing a conflict in a student software team.

    Conflict details:
    - Type: {conflict['type']}
    - Severity: {conflict['severity']}
    - Raised by: {conflict.get('raised_by_name', 'Unknown')}
    - Against: {conflict.get('against_name', 'N/A')}
    - Related task: {conflict.get('task_title', 'N/A')}
    - Description: {conflict['description']}

    Project context:
    - Tasks: {project_context.get('tasks', [])}
    - Team members and workloads: {project_context.get('member_workloads', [])}
    - Recent bottlenecks: {project_context.get('recent_bottlenecks', [])}
    - Open conflicts count: {project_context.get('open_conflicts_count', 0)}

    Generate:
    1. A neutral_summary: 2-3 sentences restating the situation objectively without assigning blame
    2. Three resolution suggestions ordered from least to most disruptive

    Respond ONLY in valid JSON:
    {{
        "neutral_summary": "",
        "suggestions": [
            {{"action": "", "rationale": "", "impact": ""}}
        ]
    }}
    """

    response = await client.aio.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=flash_config
    )
    parsed = _extract_json(response.text)

    if not isinstance(parsed, dict):
        raise ValueError("Conflict agent response must be a JSON object")

    return {
        "neutral_summary": parsed.get("neutral_summary", ""),
        "suggestions": parsed.get("suggestions", []),
    }
