# """
# bottleneck.py — Bottleneck Detector Agent
# Triggered every 6h (APScheduler) or manually by project leader.

# Import the shared Gemini flash model — do NOT create a new model instance here.
# """

# from app.core.gemini import flash
# from app.core.supabase import db


# async def run_bottleneck_detector(project_id: str) -> dict:
#     """
#     Collects project state and asks Gemini to identify bottlenecks.
#     Stores result in ai_outputs table.
#     Returns the flagged issues.
#     """

#     # 1. Collect overdue tasks
#     # TODO: query tasks where due_date < now and status != 'done'

#     # 2. Collect stuck tasks (in_progress for too long)
#     # TODO: query tasks where status = 'in_progress' and updated_at < 48h ago

#     # 3. Collect unresolved conflicts
#     # TODO: query conflicts where status != 'resolved'

#     # 4. Collect members with no recent GitHub commits
#     # TODO: pull from ai_outputs where type = 'github_snapshot'

#     context = {
#         "overdue_tasks": [],       # fill from step 1
#         "stuck_tasks": [],         # fill from step 2
#         "open_conflicts": [],      # fill from step 3
#         "inactive_members": [],    # fill from step 4
#     }

#     prompt = f"""
#     You are analyzing a student software project for bottlenecks.
    
#     Project state:
#     {context}
    
#     Identify the top bottlenecks. For each one return:
#     - issue: short description
#     - severity: low | medium | high
#     - affected: who or what is affected
#     - recommendation: one specific action to unblock it
    
#     Respond ONLY in valid JSON as a list: [{{"issue": "", "severity": "", "affected": "", "recommendation": ""}}]
#     """

#     response = await flash.generate_content_async(prompt)

#     # TODO: parse response.text as JSON
#     # TODO: store in ai_outputs table with type='bottleneck'
#     # TODO: return parsed result

#     return {"raw": response.text}  # placeholder
from google import generativeai
from langchain_groq import ChatGroq
import os
import json

# ── YOUR API KEY ──
os.getenv("GROQ_API_KEY")

# ── GEMINI MODEL ──
model = ChatGroq(
    model_name="openai/gpt-oss-20b",
    system_instruction=(
        "You are an AI bottleneck detection agent for a student software engineering team. "
        "Your job is to analyze project data and identify what is blocking progress. "
        "Respond ONLY with a raw JSON array. No markdown. No code fences. No explanation."
    )
)

# ── PROJECT DATA (later replace with Supabase queries) ──
project = {
    "name": "ProjectSync",
    "deadline": "2025-06-10",
    "days_left": 5,
    "done": 8,
    "total": 20
}

members = [
    {"name": "Aryan", "done": 1, "total": 6, "stuck": 3, "last_commit_hours": 52},
    {"name": "Sneha", "done": 4, "total": 5, "stuck": 1, "last_commit_hours": 4},
    {"name": "Rohan", "done": 0, "total": 4, "stuck": 3, "last_commit_hours": 79},
    {"name": "Priya", "done": 3, "total": 5, "stuck": 1, "last_commit_hours": 21},
]

overdue_tasks = [
    {"title": "GitHub OAuth integration", "assignee": "Aryan", "days_overdue": 2},
    {"title": "FastAPI route scaffolding", "assignee": "Rohan", "days_overdue": 3},
    {"title": "Kanban drag-drop fix",     "assignee": "Rohan", "days_overdue": 1},
]

conflicts = [
    {"type": "task_conflict",   "raised_by": "Aryan", "description": "Cannot complete OAuth without backend routes"},
    {"type": "member_conflict", "raised_by": "Priya", "description": "PR reviews are too slow"},
]


# ── BUILD PROMPT ──
def build_prompt():
    pct = round((project["done"] / project["total"]) * 100)

    members_text = "\n".join(
        f'- {m["name"]}: {m["done"]}/{m["total"]} tasks done, '
        f'{m["stuck"]} stuck in progress, last commit {m["last_commit_hours"]}h ago'
        for m in members
    )

    tasks_text = "\n".join(
        f'- "{t["title"]}" assigned to {t["assignee"]}, {t["days_overdue"]} days overdue'
        for t in overdue_tasks
    )

    conflicts_text = "\n".join(
        f'- [{c["type"]}] raised by {c["raised_by"]}: "{c["description"]}"'
        for c in conflicts
    )

    return f"""
Given this project state, identify the top bottlenecks and explain why each is a risk.

PROJECT: {project["name"]} | Deadline: {project["deadline"]} ({project["days_left"]} days away) | Progress: {project["done"]}/{project["total"]} tasks ({pct}%)

TEAM:
{members_text}

OVERDUE TASKS:
{tasks_text}

OPEN CONFLICTS:
{conflicts_text}

Return a JSON array. Each item must have:
- id          : "bn_1", "bn_2", etc.
- title       : short title under 8 words
- description : 2 sentences explaining the risk
- severity    : "high" or "medium" or "low"
- category    : "commit_silence" or "overdue_task" or "low_velocity" or "conflict" or "deadline_risk" or "blocked_dependency"
- member      : member name, or null if team-wide
- action      : one specific thing the leader should do today
"""


# ── RUN AGENT ──
def run_bottleneck_agent():
    print("=" * 50)
    print(f"  BOTTLENECK AGENT — {project['name']}")
    print("=" * 50)
    print("Scanning project data...\n")

    prompt   = build_prompt()
    response = model.generate_content(prompt)
    raw      = response.text.strip()

    # parse JSON
    bottlenecks = json.loads(raw)

    print(f"Found {len(bottlenecks)} bottleneck(s):\n")
    print("-" * 50)

    for b in bottlenecks:
        severity = b["severity"].upper()
        print(f"[{severity}]  {b['title']}")
        if b.get("member"):
            print(f"Member   : {b['member']}")
        print(f"Category : {b['category']}")
        print(f"Risk     : {b['description']}")
        print(f"Action   : {b['action']}")
        print("-" * 50)

    # save to file (simulates storing to Supabase ai_outputs table)
    with open("bottleneck_output.json", "w") as f:
        json.dump({
            "project_id": "proj_001",
            "type": "bottleneck",
            "content": bottlenecks
        }, f, indent=2)

    print(f"\nSaved to bottleneck_output.json")
    print("(In production: insert this into Supabase ai_outputs table)")


# ── ENTRY POINT ──
if __name__ == "__main__":
    run_bottleneck_agent()