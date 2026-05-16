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
        f'- {m.get("name")}: {m.get("done",0)}/{m.get("total",0)} tasks done, '
        f'{m.get("stuck",0)} stuck in progress, last commit {m.get("last_commit_hours") or "N/A"}h ago'
        for m in members
    )
    tasks_text = "\n".join(
        f'- "{t.get("title")}" assigned to {t.get("assignee")}, {t.get("days_overdue")} days overdue'
        for t in overdue_tasks
    )
    conflicts_text = "\n".join(
        f'- [{c.get("type")} ] raised by {c.get("raised_by")}: "{c.get("description")}"'
        for c in open_conflicts
    )

    return f"""
Given this project state, identify the top bottlenecks and explain why each is a risk.

PROJECT: {project.get('name')} | Deadline: {project.get('deadline')} | Progress: {done}/{total} tasks ({pct}%)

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
- category    : "commit_silence" | "overdue_task" | "low_velocity" | "conflict" | "deadline_risk" | "blocked_dependency"
- member      : member name, or null if team-wide
- action      : one specific thing the leader should do today
"""


# ── MAIN AGENT ────────────────────────────────────────────────────────────────
async def run_bottleneck_agent(project_id: str) -> list[dict]:
    """
    Collects project state, calls Gemini to identify bottlenecks,
    saves results to bottleneck_output.json, and returns the parsed list.

    In production: swap mock data blocks with Supabase queries and
    store the result in the ai_outputs table (type='bottleneck').
    """
    logger.info("BOTTLENECK AGENT — project %s", project.get("name"))
    logger.debug("Scanning project data")

    # 1) Fetch project
    project_res = db.table("projects").select("id, name, deadline").eq("id", project_id).maybe_single().execute()
    project = project_res.data or {"id": project_id, "name": "Unknown", "deadline": None}

    # 2) Fetch tasks for the project
    tasks_res = db.table("tasks").select("id, title, assigned_to, status, due_date, created_at").eq("project_id", project_id).execute()
    tasks = tasks_res.data or []

    done = len([t for t in tasks if (t.get("status") or "") in ("done", "completed")])
    total = len(tasks)
    project_stats = {"done": done, "total": total, "name": project.get("name"), "deadline": project.get("deadline")}

    # 3) Overdue tasks
    today = date.today()
    overdue_tasks = []
    for t in tasks:
        due = t.get("due_date")
        status = (t.get("status") or "")
        if due:
            try:
                due_date = date.fromisoformat(due)
                if due_date < today and status not in ("done", "completed"):
                    days_overdue = (today - due_date).days
                    overdue_tasks.append({"title": t.get("title"), "assignee": t.get("assigned_to"), "days_overdue": days_overdue})
            except Exception:
                continue

    # 4) Members and simple stats
    members_res = db.table("project_members").select("user_id, role, users(id, name)").eq("project_id", project_id).execute()
    members_rows = members_res.data or []
    members = []
    for m in members_rows:
        user = m.get("users") or {}
        user_id = m.get("user_id")
        user_tasks = [t for t in tasks if t.get("assigned_to") == user_id]
        done_count = len([t for t in user_tasks if (t.get("status") or "") in ("done", "completed")])
        total_count = len(user_tasks)
        stuck = len([t for t in user_tasks if (t.get("status") or "") == "in_progress"])
        members.append({"name": user.get("name"), "done": done_count, "total": total_count, "stuck": stuck, "last_commit_hours": None})

    # 5) Open conflicts
    conflicts_res = db.table("conflicts").select("type, raised_by, description").eq("project_id", project_id).neq("status", "resolved").execute()
    open_conflicts = conflicts_res.data or []

    prompt = _build_prompt({**project_stats, "name": project.get("name"), "deadline": project.get("deadline")}, members, overdue_tasks, open_conflicts)

    response = await flash.generate_content_async(prompt)
    raw = getattr(response, "text", getattr(response, "content", "")).strip()

    # Strip accidental markdown fences if the model ignores the system prompt
    if raw.startswith("``"):
        raw = raw.split("\n", 1)[-1]
        raw = raw.rsplit("```", 1)[0].strip()

    # attempt to parse JSON safely
    cleaned = _strip_code_fences(raw)
    try:
        bottlenecks: list[dict] = json.loads(cleaned)
    except json.JSONDecodeError:
        m = re.search(r"\[.*\]", cleaned, re.DOTALL)
        if m:
            try:
                bottlenecks = json.loads(m.group(0))
            except Exception:
                logger.error("Unable to parse JSON array from model response")
                logger.debug("Model response: %s", cleaned)
                bottlenecks = []
        else:
            logger.error("No JSON array found in model response")
            logger.debug("Model response: %s", cleaned)
            bottlenecks = []

    logger.info("Found %d bottleneck(s)", len(bottlenecks))
    for idx, b in enumerate(bottlenecks, start=1):
        severity = b.get("severity", "unknown").upper()
        logger.info("[%s] %s", severity, b.get("title", "No title"))
        logger.debug("bottleneck.%d details: category=%s, member=%s", idx, b.get("category"), b.get("member"))

    # Persist the result into ai_outputs table
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "bottleneck",
            "content": bottlenecks,
            "created_at": datetime.utcnow().isoformat(),
        }).execute()
    except Exception as exc:
        logger.warning("Failed to insert ai_outputs row: %s", exc)

    return bottlenecks


# ── ENTRY POINT ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.bottleneck <project_id>")
        sys.exit(2)
    pid = sys.argv[1]
    asyncio.run(run_bottleneck_agent(pid))