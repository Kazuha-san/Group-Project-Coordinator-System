"""
assistant.py — Unified AI Assistant endpoint

Replaces the separate AI assistant and connector chat systems.
Routes all AI interactions through one backend endpoint.
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
import logging

from app.core.auth import get_current_user
from app.core.supabase import db
from app.core.ai_utils import safe_generate_json, safe_generate_text
from app.core.gemini import FLASH_LITE_MODEL, flash_config, PRO_MODEL, pro_config
from app.core.agent_context import build_shared_context
from app.agents.bottleneck import run_bottleneck_agent
from app.agents.summary import run_summary_agent
from app.agents.deadline import run_deadline_agent

router = APIRouter()
logger = logging.getLogger("nexus.assistant")


def _ensure_project_member(project_id: str, user_id: str) -> None:
    result = (
        db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    membership = result.data or {}
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")


# ─── Intent constants ──────────────────────────────────────────────────────────

INTENT_LIST = [
    "bottleneck_query", "summary_request", "my_steps", "deadline_check",
    "github_query", "drive_query", "create_project", "create_task",
    "conflict_query", "general_rag"
]

CONTEXT_MAP = {
    "bottleneck_query":  ["tasks", "members", "conflicts", "github"],
    "summary_request":   ["tasks", "members", "conflicts", "github", "memory"],
    "my_steps":          ["tasks", "github"],
    "deadline_check":    ["tasks", "project"],
    "github_query":      ["github"],
    "drive_query":       ["drive"],
    "create_project":    [],
    "create_task":       ["members"],
    "conflict_query":    ["conflicts", "tasks", "members"],
    "general_rag":       ["project", "tasks", "members"],
}

# ─── Classifier prompt ─────────────────────────────────────────────────────────

CLASSIFIER_PROMPT = """You are a router for a project management AI called Nexus.
Classify the user message below. Return ONLY valid JSON with no explanation or markdown.

Intent names allowed:
bottleneck_query | summary_request | my_steps | deadline_check |
github_query | drive_query | create_project | create_task |
conflict_query | general_rag

Rules:
- bottleneck_query: "who's behind", "blocking", "stuck", "bottleneck", "issues"
- summary_request: "summarise", "what happened", "update", "progress overview"
- my_steps: "what should I do", "my tasks", "next steps", "what's my priority"
- deadline_check: "deadline", "on track", "timeline", "milestones", "schedule"
- github_query: "commits", "who pushed", "github", "code", "pull request", "repository"
- drive_query: "drive", "documents", "files", "docs", "folder", "shared files"
- create_project: "build a project", "new project", "set up a project", "create project", "start a project"
- create_task: "add a task", "create task", "new task", "assign a task"
- conflict_query: "conflict", "dispute", "issue between", "what should I do about"
- general_rag: anything else — app help, general questions, unclear intent

Output format (ONLY this JSON, nothing else):
{
  "intent": "<intent_name>",
  "confidence": <0.0 to 1.0>,
  "clarification_needed": "<one short question string, or null>"
}

Set clarification_needed to null if confidence >= 0.85.
Set clarification_needed to a short question if confidence is 0.60-0.84.
Set confidence < 0.60 only if the message is completely ambiguous.

Project type: {project_type}
User role: {user_role}
User message: {message}
"""

# ─── Request/Response models ──────────────────────────────────────────────────

class ClassifyRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    project_type: str = "software"
    user_role: str = "member"

class ClassifyResponse(BaseModel):
    intent: str
    confidence: float
    context_needed: List[str]
    clarification_needed: Optional[str]

class ChatHistoryMessage(BaseModel):
    role: str   # "user" or "assistant"
    content: str

class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: List[ChatHistoryMessage] = Field(default_factory=list)
    user_id: str
    mode: str = "chat"   # "chat" or "plan_feedback"
    plan_comments: Optional[dict] = None  # used when mode="plan_feedback"

class AssistantResponse(BaseModel):
    reply: str
    intent: str
    confidence: float
    message_type: str   # "text" or "artifact"
    artifact: Optional[dict] = None
    connectors_used: List[str] = []

# ─── RAG system prompt ────────────────────────────────────────────────────────

RAG_PROMPT = """You are the Nexus AI Assistant helping a student project team.
You have access to the current project state below. Answer the user's question
using this data. Be specific and reference actual names, tasks, and numbers.
Keep answers concise — 2-4 sentences unless detail is needed.
Never invent data not in the context.

Project context:
{context}

Conversation history:
{history}

User: {message}
Assistant:"""

# ─── Step 1: Intent Classifier Endpoint ───────────────────────────────────────

@router.post("/classify")
async def classify_intent(
    body: ClassifyRequest,
    current_user: dict = Depends(get_current_user)
):
    """Standalone intent classifier endpoint."""
    prompt = CLASSIFIER_PROMPT.replace("{message}", body.message) \
                              .replace("{project_type}", body.project_type) \
                              .replace("{user_role}", body.user_role)
    
    fallback = {"intent": "general_rag", "confidence": 0.5, "clarification_needed": None}
    result = await safe_generate_json(FLASH_LITE_MODEL, prompt, flash_config, fallback)
    
    intent = result.get("intent", "general_rag")
    if intent not in INTENT_LIST:
        intent = "general_rag"
    
    confidence = float(result.get("confidence", 0.5))
    clarification = result.get("clarification_needed", None)
    
    # If low confidence, always set clarification
    if confidence < 0.60 and not clarification:
        clarification = "Could you tell me more about what you're looking for?"
    
    return ClassifyResponse(
        intent=intent,
        confidence=confidence,
        context_needed=CONTEXT_MAP.get(intent, []),
        clarification_needed=clarification
    )

# ─── Agent router ─────────────────────────────────────────────────────────────

async def route_to_agent(
    intent: str,
    confidence: float,
    clarification: Optional[str],
    message: str,
    context_fields: List[str],
    project_id: str,
    user_id: str,
    history: List[ChatHistoryMessage],
) -> AssistantResponse:
    """
    Routes the classified intent to the correct agent or flow.
    Returns an AssistantResponse with reply text or artifact.
    """

    # Low confidence — ask for clarification, call nothing
    if confidence < 0.60:
        return AssistantResponse(
            reply=clarification or "Could you tell me a bit more about what you're looking for?",
            intent=intent,
            confidence=confidence,
            message_type="text",
        )

    # Medium confidence — prepend the clarification as a note but still proceed
    # (The frontend will show the clarification question; backend still runs)
    # For create_project and create_task, medium confidence should still ask
    if confidence < 0.85 and intent in ("create_project", "create_task"):
        return AssistantResponse(
            reply=clarification or "Could you give me a bit more detail so I can help you with that?",
            intent=intent,
            confidence=confidence,
            message_type="text",
        )

    connectors_used = []

    # ── create_project: return agentic flow signal ─────────────────────────
    if intent == "create_project":
        # The frontend handles the full agentic creation flow.
        # Backend signals it should start the flow.
        return AssistantResponse(
            reply="__AGENTIC_FLOW__",
            intent=intent,
            confidence=confidence,
            message_type="text",
        )

    # ── create_task: return task creation flow signal ──────────────────────
    if intent == "create_task":
        return AssistantResponse(
            reply="__TASK_CREATION_FLOW__",
            intent=intent,
            confidence=confidence,
            message_type="text",
        )

    # ── Fetch shared context (only needed fields) ─────────────────────────
    ctx = await build_shared_context(project_id, fields=context_fields if context_fields else None)

    # ── bottleneck_query ──────────────────────────────────────────────────
    if intent == "bottleneck_query":
        result = await run_bottleneck_agent(project_id)
        bottlenecks = result.get("bottlenecks", [])
        if not bottlenecks:
            reply = "No significant bottlenecks detected right now. The team appears to be on track."
        else:
            lines = [f"Found {len(bottlenecks)} bottleneck(s):"]
            for b in bottlenecks[:3]:
                lines.append(f"• [{b.get('severity','?').upper()}] {b.get('title','?')} — {b.get('action','')}")
            reply = "\n".join(lines)
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence, message_type="text"
        )

    # ── summary_request ───────────────────────────────────────────────────
    if intent == "summary_request":
        result = await run_summary_agent(project_id)
        reply = result.get("overall_report") or result.get("summary") or "Summary generated — check AI Insights for the full report."
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence, message_type="text"
        )

    # ── deadline_check ────────────────────────────────────────────────────
    if intent == "deadline_check":
        result = await run_deadline_agent(project_id)
        check = result.get("deadline_check", {})
        reply = check.get("message") or f"Project is {ctx.progress_pct:.0f}% complete with {ctx.project.get('deadline','?')} as deadline."
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence, message_type="text"
        )

    # ── github_query ──────────────────────────────────────────────────────
    if intent == "github_query":
        snap = ctx.external_snapshot
        if not snap:
            reply = "No GitHub data available. Make sure a GitHub repository is connected to this project."
        else:
            commits = snap.get("commits", [])[:5]
            contributors = snap.get("contributors", [])[:5]
            lines = [f"GitHub snapshot ({len(snap.get('commits',[]))} total commits):"]
            for c in commits:
                author = c.get("author", {}).get("login", "unknown")
                lines.append(f"• {c.get('message','')[:60]} — {author}")
            if contributors:
                lines.append(f"\nTop contributors: {', '.join(c.get('login','?') for c in contributors[:3])}")
            reply = "\n".join(lines)
        connectors_used = ["github"]
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence,
            message_type="text", connectors_used=connectors_used
        )

    # ── drive_query ───────────────────────────────────────────────────────
    if intent == "drive_query":
        snap = ctx.external_snapshot
        if not snap:
            reply = "No Drive data available. Make sure a Google Drive folder is connected to this project."
        else:
            files = snap.get("files", [])[:8]
            lines = [f"Google Drive — {len(snap.get('files',[]))} files found:"]
            for f in files:
                lines.append(f"• {f.get('name','?')} ({f.get('mimeType','?').split('.')[-1]})")
            reply = "\n".join(lines)
        connectors_used = ["drive"]
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence,
            message_type="text", connectors_used=connectors_used
        )

    # ── my_steps ──────────────────────────────────────────────────────────
    if intent == "my_steps":
        user_tasks = [t for t in ctx.tasks if t.get("assigned_to") == user_id and t.get("status") != "done"]
        if not user_tasks:
            reply = "You have no open tasks assigned to you right now."
        else:
            lines = [f"Your {len(user_tasks)} open task(s):"]
            for t in user_tasks[:5]:
                lines.append(f"• [{t.get('status','?')}] {t.get('title','?')} — due {t.get('due_date','?')}")
            reply = "\n".join(lines)
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence, message_type="text"
        )

    # ── conflict_query ────────────────────────────────────────────────────
    if intent == "conflict_query":
        conflicts = ctx.open_conflicts
        if not conflicts:
            reply = "No open conflicts in this project right now."
        else:
            lines = [f"{len(conflicts)} open conflict(s):"]
            for c in conflicts[:3]:
                lines.append(f"• [{c.get('severity','?')}] {c.get('type','?')} — {c.get('description','')[:80]}...")
            reply = "\n".join(lines)
        return AssistantResponse(
            reply=reply, intent=intent, confidence=confidence, message_type="text"
        )

    # ── general_rag (default) ─────────────────────────────────────────────
    # Build context string for RAG
    context_lines = []
    if ctx.project:
        context_lines.append(f"Project: {ctx.project.get('name','?')} | Progress: {ctx.progress_pct:.0f}% | Deadline: {ctx.project.get('deadline','?')}")
    if ctx.tasks:
        done = sum(1 for t in ctx.tasks if t.get("status") in ("done","completed"))
        context_lines.append(f"Tasks: {done}/{len(ctx.tasks)} done, {len(ctx.overdue_tasks)} overdue")
    if ctx.members:
        context_lines.append(f"Members: {', '.join(m.get('users',{}).get('name','?') for m in ctx.members[:8])}")
    if ctx.open_conflicts:
        context_lines.append(f"Open conflicts: {len(ctx.open_conflicts)}")

    history_text = "\n".join(
        f"{'User' if m.role == 'user' else 'Assistant'}: {m.content}"
        for m in history[-5:]
    ) if history else "None"

    prompt = RAG_PROMPT \
        .replace("{context}", "\n".join(context_lines) or "No project data available.") \
        .replace("{history}", history_text) \
        .replace("{message}", message)

    reply = await safe_generate_text(PRO_MODEL, prompt, pro_config, fallback="I couldn't process that request. Please try rephrasing.")
    return AssistantResponse(
        reply=reply, intent=intent, confidence=confidence, message_type="text"
    )

# ─── Main chat route ──────────────────────────────────────────────────────────

@router.post("/{project_id}")
async def unified_chat(
    project_id: str,
    body: AssistantRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Main entry point for the unified AI assistant.
    1. Classifies intent
    2. Fetches minimal context
    3. Routes to correct agent
    4. Returns response
    """
    # Verify user is a member of the project
    _ensure_project_member(project_id, current_user["user_id"])
    
    try:
        # Get project info for classifier context
        project_row = db.table("projects").select("project_type").eq("id", project_id).execute()
        project_type = "software"
        if project_row.data:
            project_type = project_row.data[0].get("project_type", "software") or "software"

        user_role = "member"
        member_row = db.table("project_members") \
            .select("role") \
            .eq("project_id", project_id) \
            .eq("user_id", current_user["user_id"]) \
            .execute()
        if member_row.data:
            user_role = member_row.data[0].get("role", "member")

        # Step 1: Classify intent
        classify_prompt = CLASSIFIER_PROMPT \
            .replace("{message}", body.message) \
            .replace("{project_type}", project_type) \
            .replace("{user_role}", user_role)

        fallback_classify = {"intent": "general_rag", "confidence": 0.5, "clarification_needed": None}
        classify_result = await safe_generate_json(FLASH_LITE_MODEL, classify_prompt, flash_config, fallback_classify)

        intent = classify_result.get("intent", "general_rag")
        if intent not in INTENT_LIST:
            intent = "general_rag"
        confidence = float(classify_result.get("confidence", 0.5))
        clarification = classify_result.get("clarification_needed", None)
        context_fields = CONTEXT_MAP.get(intent, [])

        # Step 2 + 3: Route to agent
        response = await route_to_agent(
            intent=intent,
            confidence=confidence,
            clarification=clarification,
            message=body.message,
            context_fields=context_fields,
            project_id=project_id,
            user_id=current_user["user_id"],
            history=body.history,
        )
        return response

    except Exception as e:
        logger.error(f"[assistant] Error in unified_chat: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Assistant encountered an error. Please try again.")