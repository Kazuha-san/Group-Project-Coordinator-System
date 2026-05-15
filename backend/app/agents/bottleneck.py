"""
bottleneck.py — Bottleneck Detector Agent
Triggered every 6h (APScheduler) or manually by project leader.

Import the shared Gemini flash model — do NOT create a new model instance here.
"""

from app.core.gemini import flash
from app.core.supabase import db


async def run_bottleneck_detector(project_id: str) -> dict:
    """
    Collects project state and asks Gemini to identify bottlenecks.
    Stores result in ai_outputs table.
    Returns the flagged issues.
    """

    # 1. Collect overdue tasks
    # TODO: query tasks where due_date < now and status != 'done'

    # 2. Collect stuck tasks (in_progress for too long)
    # TODO: query tasks where status = 'in_progress' and updated_at < 48h ago

    # 3. Collect unresolved conflicts
    # TODO: query conflicts where status != 'resolved'

    # 4. Collect members with no recent GitHub commits
    # TODO: pull from ai_outputs where type = 'github_snapshot'

    context = {
        "overdue_tasks": [],       # fill from step 1
        "stuck_tasks": [],         # fill from step 2
        "open_conflicts": [],      # fill from step 3
        "inactive_members": [],    # fill from step 4
    }

    prompt = f"""
    You are analyzing a student software project for bottlenecks.
    
    Project state:
    {context}
    
    Identify the top bottlenecks. For each one return:
    - issue: short description
    - severity: low | medium | high
    - affected: who or what is affected
    - recommendation: one specific action to unblock it
    
    Respond ONLY in valid JSON as a list: [{{"issue": "", "severity": "", "affected": "", "recommendation": ""}}]
    """

    response = await flash.generate_content_async(prompt)

    # TODO: parse response.text as JSON
    # TODO: store in ai_outputs table with type='bottleneck'
    # TODO: return parsed result

    return {"raw": response.text}  # placeholder
