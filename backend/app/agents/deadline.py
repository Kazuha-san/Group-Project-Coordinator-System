"""
deadline.py — Deadline Tracking Agent
Breaks the final project deadline into internal milestones.
Also checks daily if the team is on track and sends warnings.
"""


from app.core.gemini import flash
from app.core.supabase import db


# ── Deadline Tracking Agent ───────────────────────────────────────────────────

async def generate_milestones(project_id: str) -> dict:
    """
    Called on project creation. Breaks the final deadline into internal milestones.
    Also called daily to check if team is on track.
    """

    # TODO: fetch project deadline, total tasks, member count
    # TODO: fetch current progress %

    project_info = {}  # fill from db

    prompt = f"""
    You are helping a student team plan their project timeline.
    
    Project info: {project_info}
    
    Generate a milestone breakdown from today to the deadline.
    For each milestone return:
    - title: short name
    - target_date: ISO date string
    - description: what should be done by this date
    - completion_criteria: how to know it's done
    
    Respond ONLY in valid JSON as a list ordered by target_date.
    """

    response = await flash.generate_content_async(prompt)

    # TODO: parse and store in ai_outputs with type='milestones'
    return {"raw": response.text}
