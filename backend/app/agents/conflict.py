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


async def analyze_conflict(conflict: dict, project_context: dict, thread_context: dict | None = None) -> dict:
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

    Conversation history:
    - Messages: {thread_context.get('messages', []) if thread_context else []}
    - Audit trail: {thread_context.get('audit_log', []) if thread_context else []}

    Generate:
    1. A neutral_summary: 2-3 sentences restating the situation objectively without assigning blame, and reflect the latest exchange if one exists
    2. Three resolution suggestions ordered from least to most disruptive, based on both the original conflict and the latest back-and-forth

    Respond ONLY in valid JSON:
    {{
        "neutral_summary": "",
        "suggestions": [
            {{"action": "", "rationale": "", "impact": ""}}
        ]
    }}
    """

    try:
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
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning("Gemini conflict analysis failed, using fallback suggestions: %s", exc)
        
        # Build dynamic high-quality fallback conflict analysis based on conflict details
        raised_by = conflict.get('raised_by_name', 'Unknown')
        against = conflict.get('against_name', 'N/A')
        task_title = conflict.get('task_title', 'N/A')
        description = conflict.get('description', '')
        
        neutral_summary = f"A structured concern has been raised regarding the team dynamic. {raised_by} has reported a difficulty regarding "
        if conflict.get('type') == 'task_conflict':
            neutral_summary += f"completing the task '{task_title}'. They are seeking support from leadership to realign deadlines or reallocate work."
            
            suggestions = [
                {
                    "action": "Reassign Task",
                    "rationale": f"Reallocate '{task_title}' to another teammate with low workload to relieve bottleneck pressure.",
                    "impact": "Low disruption. Keeps development velocity high while protecting student morale."
                },
                {
                    "action": "Extend Deadline",
                    "rationale": f"Grant an extension for the task '{task_title}' so {raised_by} has more runway to finish it high-quality.",
                    "impact": "Medium disruption. Delays milestone, but ensures work is completed thoroughly."
                },
                {
                    "action": "Flag for Review",
                    "rationale": "Add a flag to review this task during our next group standup and debug blockers collectively.",
                    "impact": "Low disruption. Fosters collaborative problem solving."
                }
            ]
        else:
            neutral_summary += f"collaboration friction involving teammate {against}. The core issue centers around project coordination expectations."
            
            suggestions = [
                {
                    "action": "Schedule 1-on-1",
                    "rationale": f"Hold a brief alignment sync with {raised_by} and {against} to clarify collaboration standards.",
                    "impact": "Low disruption. Resolves misunderstandings privately and constructive."
                },
                {
                    "action": "Flag for Review",
                    "rationale": "Initiate a regular team-wide check-in to realign everyone's roles and coordinate code reviews.",
                    "impact": "Medium disruption. Strengthens group expectations."
                },
                {
                    "action": "Escalate",
                    "rationale": "If alignment cannot be reached, document the communication logs and request instructor mediation.",
                    "impact": "High disruption. Involves external academic staff, but protects team grades."
                }
            ]
            
        return {
            "neutral_summary": neutral_summary,
            "suggestions": suggestions,
        }
