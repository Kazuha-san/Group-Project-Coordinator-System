"""
conflict.py — Conflict Resolution Agent

Analyzes a structured conflict report and returns neutral resolution guidance.
The route layer stores the response in ai_outputs.
"""

from __future__ import annotations

import json
import re
from typing import Any

from app.core.gemini import client, flash_config, FLASH_MODEL
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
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

def analyze_conflict_patterns(conflicts: list) -> dict:
    """Analyze a list of conflict dicts and return pattern metrics.
    Returns keys: repeat_members, repeat_types, resolution_history, escalation_risk, recurring.
    """
    patterns = {
        "repeat_members": {},
        "repeat_types": {},
        "resolution_history": [],
        "escalation_risk": "low",
        "recurring": False,
    }
    for c in conflicts:
        for member in [c.get('raised_by'), c.get('against')]:
            if member:
                patterns['repeat_members'][member] = patterns['repeat_members'].get(member, 0) + 1
        typ = c.get('type')
        if typ:
            patterns['repeat_types'][typ] = patterns['repeat_types'].get(typ, 0) + 1
        if c.get('status') == 'resolved':
            patterns['resolution_history'].append({
                'type': c.get('type'),
                'severity': c.get('severity'),
                'resolved_at': c.get('updated_at')
            })
    max_appearances = max(patterns['repeat_members'].values()) if patterns['repeat_members'] else 0
    open_conflicts = len([c for c in conflicts if c.get('status') != 'resolved'])
    if max_appearances >= 3 or open_conflicts >= 3:
        patterns['escalation_risk'] = 'high'
    elif max_appearances == 2 or open_conflicts == 2:
        patterns['escalation_risk'] = 'medium'
    # Recurring check for last conflict
    if conflicts:
        current_pair = (conflicts[-1].get('raised_by'), conflicts[-1].get('against'))
        previous_pairs = [(c.get('raised_by'), c.get('against')) for c in conflicts[:-1]]
        patterns['recurring'] = current_pair in previous_pairs or tuple(reversed(current_pair)) in previous_pairs
    return patterns


async def analyze_conflict(conflict: dict, project_context: dict, thread_context: dict | None = None) -> dict:
    """
    Analyze a conflict and generate resolution options for the project leader.

    Returns a JSON-compatible dict with:
    - neutral_summary
    - suggestions
    """

    # Extract project_id from conflict data FIRST
    project_id = conflict.get('project_id')
    if not project_id:
        raise ValueError('project_id is required in conflict data')

    # ── Minimum data guard ──────────────────────────────────────────────────
    description = (conflict.get('description') or '').strip()
    if len(description) < 20:
        return {
            "neutral_summary": "The conflict description is too brief to analyze effectively.",
            "suggestions": [
                {
                    "action": "Provide more conflict details",
                    "rationale": "The analysis requires a clearer description of the issue to generate useful guidance.",
                    "impact": "Low disruption"
                }
            ],
        }
    # ────────────────────────────────────────────────────────────────────────

    # 0) Fetch project memory for context
    memory = await get_project_memory(project_id)
    memory_context = build_memory_context_string(memory.get('realtime', {}), memory.get('periodic', {}))

    # Formatting helpers
    tasks = project_context.get('tasks', [])
    done = len([t for t in tasks if t.get('status') in ('done', 'completed')])
    in_progress = len([t for t in tasks if t.get('status') == 'in_progress'])
    total = len(tasks)

    workloads = project_context.get('member_workloads', [])
    workload_text = '\n'.join(
        f"  - {m.get('name', 'Unknown')}: {m.get('task_count', 0)} tasks assigned, {m.get('done_count', 0)} done"
        for m in workloads
    ) or '  - No workload data available'

    bottlenecks = project_context.get('recent_bottlenecks', [])
    bottleneck_text = '\n'.join(
        f"  - {b.get('title', '')}: {b.get('description', '')}"
        for b in bottlenecks[:3]
    ) or '  - None recently flagged'

    messages = thread_context.get('messages', []) if thread_context else []
    thread_text = '\n'.join(
        f"  {m.get('sender', 'Unknown')}: {m.get('message', '')}"
        for m in messages[-5:]
    ) or '  - No thread messages yet'

    prompt = f"""
    You are a neutral project mediator analyzing a conflict in a student software team.
    
    Project history (for context): {memory_context}
    
    Conflict details:
    - Type: {conflict['type']}
    - Severity: {conflict['severity']}
    - Raised by: {conflict.get('raised_by_name', 'Unknown')}
    - Against: {conflict.get('against_name', 'N/A')}
    - Related task: {conflict.get('task_title', 'N/A')}
    - Description: {conflict['description']}

    Project context:
    - Total tasks: {total} | Completed: {done} | In progress: {in_progress}
    - Open conflicts in this project: {project_context.get('open_conflicts_count', 0)}
    - Team workloads: {workload_text}
    - Recent bottlenecks flagged: {bottleneck_text}

    Conversation thread (if any): {thread_text}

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

    # 1) Retrieve all conflicts for pattern analysis
    all_conflicts = db.table('conflicts')\
        .select('*')\
        .eq('project_id', project_id)\
        .order('created_at')\
        .execute()
    all_conflicts_data = all_conflicts.data or []
    patterns = analyze_conflict_patterns(all_conflicts_data)
    
    try:
        response = await client.aio.models.generate_content(
            model=FLASH_MODEL,
            contents=prompt,
            config=flash_config
        )
        parsed = _extract_json(response.text)

        if not isinstance(parsed, dict):
            raise ValueError("Conflict agent response must be a JSON object")

        result = {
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
            
        result = {
            "neutral_summary": neutral_summary,
            "suggestions": suggestions,
        }

    # 2) Update periodic context with analysis outcomes
    try:
        await update_periodic_context(project_id, 'conflict', {
            'last_conflict_id': conflict.get('id'),
            'patterns': patterns,
            'result': result,
        })
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning("Failed to update periodic context for conflict: %s", exc)
    return result
