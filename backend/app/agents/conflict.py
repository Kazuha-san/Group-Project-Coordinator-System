"""
conflict.py — Conflict Resolution Agent

Analyzes a structured conflict report and returns neutral resolution guidance.
The route layer stores the response in ai_outputs.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any
from datetime import datetime, timezone

from app.core.ai_utils import GROQ_JSON_CONFIG, safe_generate_json
from app.core.groq_client import GROQ_STRONG_MODEL
from app.core.memory import get_project_memory, build_memory_context_string, update_periodic_context
from app.core.supabase import get_supabase_client

logger = logging.getLogger(__name__)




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

    ai_state = conflict.get("ai_state", {}) or {}
    previous_suggestions = ai_state.get("previous_suggestions", [])
    thread_length_at_last_analysis = ai_state.get("thread_length_at_last_analysis", 0)
    new_messages_since_last = max(0, len(messages) - thread_length_at_last_analysis)
    
    analysis_instruction = (
        "Assess whether the previous suggestions are still relevant, have been partially acted on, or need to be revised based on the new messages. If the conflict has escalated or de-escalated, reflect that in your updated suggestions."
        if previous_suggestions else
        "This is the first analysis. Provide your initial neutral assessment."
    )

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

    PREVIOUS AI SUGGESTIONS (from last analysis):
    {previous_suggestions or "None — this is the first analysis."}

    WHAT HAS CHANGED SINCE LAST ANALYSIS:
    {new_messages_since_last} new message(s) added to the thread.
    {analysis_instruction}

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

    db = get_supabase_client()
    # 1) Retrieve all conflicts for pattern analysis
    all_conflicts = await db.table('conflicts')\
        .select('*')\
        .eq('project_id', project_id)\
        .order('created_at')\
        .execute()
    all_conflicts_data = all_conflicts.data or []
    patterns = analyze_conflict_patterns(all_conflicts_data)
    
    parsed = await safe_generate_json(GROQ_STRONG_MODEL, prompt, GROQ_JSON_CONFIG, fallback={}, timeout=55.0)

    if not isinstance(parsed, dict):
        parsed = {}

    if not parsed:
        logger.warning(
            "[conflict] AI analysis returned no usable data for conflict_id=%s type=%s — "
            "check the preceding [ai_utils] warning above for block_reason/finish_reason.",
            conflict.get("id"), conflict.get("type"),
        )

    result = {
        "neutral_summary": parsed.get("neutral_summary", ""),
        "suggestions": parsed.get("suggestions", []),
    }

    try:
        await db.table("conflicts").update({
            "ai_state": {
                "previous_suggestions": result.get("suggestions", []),
                "previous_summary": result.get("neutral_summary", ""),
                "thread_length_at_last_analysis": len(messages),
                "last_analyzed_at": datetime.now(timezone.utc).isoformat()
            }
        }).eq("id", conflict["id"]).execute()
    except Exception as exc:
        logger.error("Failed to update conflict ai_state: %s", exc)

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