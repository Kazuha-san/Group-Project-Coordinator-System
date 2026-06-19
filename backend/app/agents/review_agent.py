"""
review_agent.py — Task Review AI Agent

Provides AI-powered review assistance for task submissions:
- Generates review checklists for new tasks
- Runs triage on completions to suggest approve/review/clarify
- Calculates correction windows for rejected tasks
- Drafts rejection reasons

Follows the same patterns as bottleneck.py and health_agent.py.
All AI calls go through safe_generate_json / safe_generate_text from app.core.ai_utils.
"""

import asyncio
import logging
from datetime import date, datetime

from app.core.ai_utils import safe_generate_json, safe_generate_text
from app.core.gemini import flash_config, plain_text_config, FLASH_MODEL
from app.core.groq_client import groq_generate_json_with_backup, GROQ_FAST_MODEL, GROQ_STRONG_MODEL
from app.core.supabase import get_supabase_client
from app.core.agent_context import build_shared_context, format_workspace_context

logger = logging.getLogger(__name__)


async def generate_review_checklist(task: dict, workspace: dict) -> list[dict]:
    """Generate a 3-5 item acceptance checklist for a task.
    
    Args:
        task: The task dict with title, description, tags, ai_context
        workspace: The project workspace dict with tech_stack, deliverables, etc.
    
    Returns:
        List of checklist items: [{"id": "c1", "text": "..."}, ...]
    """
    # Extract task info
    title = task.get("title", "Untitled")
    description = task.get("description", "")
    tags = task.get("tags", []) or []
    ai_context = task.get("ai_context", {}) or {}
    expected_output = ai_context.get("expectedOutput", "")
    prerequisites = ai_context.get("prerequisites") or ai_context.get("dependencies", "")
    
    # Extract workspace info
    tech_stack = workspace.get("tech_stack", []) or []
    deliverables = workspace.get("deliverables", []) or []
    constraints = workspace.get("constraints", []) or []
    
    # Build checklist items
    checklist_items = []
    
    # Add checklist based on task context
    if expected_output:
        checklist_items.append({
            "id": "c1",
            "text": f"Expected output implemented as described: '{expected_output[:100]}{'...' if len(expected_output) > 100 else ''}'"
        })
    
    if prerequisites:
        checklist_items.append({
            "id": "c2",
            "text": f"Prerequisites met: {prerequisites[:100]}{'...' if len(prerequisites) > 100 else ''}"
        })
    
    # Add general items based on tags
    if tags:
        tag_list = ", ".join(tags)
        checklist_items.append({
            "id": "c3" if len(checklist_items) < 3 else f"c{len(checklist_items) + 1}",
            "text": f"All relevant tags implemented: [{tag_list}]"
        })
    
    # Add standard quality checklist items
    checklist_items.append({
        "id": f"c{len(checklist_items) + 1}",
        "text": "Code follows project style guidelines and conventions"
    })
    
    checklist_items.append({
        "id": f"c{len(checklist_items) + 1}",
        "text": "Tested and verified functionality matches requirements"
    })
    
    # Limit to 3-5 items as requested
    checklist_items = checklist_items[:5]
    
    # Ensure minimum of 3 items
    if len(checklist_items) < 3:
        checklist_items.append({
            "id": f"c{len(checklist_items) + 1}",
            "text": "Documentation updated if applicable"
        })
    
    # If we still don't have enough, add generic items
    while len(checklist_items) < 3:
        checklist_items.append({
            "id": f"c{len(checklist_items) + 1}",
            "text": "Task completed successfully"
        })
    
    return checklist_items


async def run_triage(completion_id: str, task_id: str, project_id: str) -> dict:
    """Run triage on a submission.
    
    Args:
        completion_id: ID of the task completion
        task_id: ID of the task
        project_id: ID of the project
    
    Returns:
        Triage result dict with checklist_results, proof_quality, suggested_action, etc.
    """
    try:
        db = get_supabase_client()
        # Step 1: Fetch completion row
        completion_res = await (
            db.table("task_completions")
            .select("*")
            .eq("id", completion_id)
            .maybe_single()
            .execute()
        )
        completion = completion_res.data or {}
        if not completion:
            logger.warning(f"No completion found for ID {completion_id}")
            return {
                "checklist_results": [],
                "proof_quality": "vague",
                "suggested_action": "review"
            }
        
        # Step 2: Fetch task row (including review_checklist)
        task_res = await (
            db.table("tasks")
            .select("id, title, description, review_checklist, tags, ai_context")
            .eq("id", task_id)
            .maybe_single()
            .execute()
        )
        task = task_res.data or {}
        if not task:
            logger.warning(f"No task found for ID {task_id}")
            return {
                "checklist_results": [],
                "proof_quality": "vague",
                "suggested_action": "review"
            }
        
        # Step 3: If task.review_checklist is empty, generate it
        review_checklist = task.get("review_checklist") or []
        if not review_checklist:
            # Build workspace context
            ctx = await build_shared_context(project_id)
            workspace = ctx.workspace
            
            # Generate the checklist
            review_checklist = await generate_review_checklist(task, workspace)
            
            # Store it in the task
            try:
                await db.table("tasks").update({
                    "review_checklist": review_checklist
                }).eq("id", task_id).execute()
            except Exception as exc:
                logger.warning(f"Failed to store review_checklist for task {task_id}: {exc}")
        
        # Step 4: Build prompt
        completion_desc = completion.get("description", "")
        proof_of_work = completion.get("proof_of_work", "")
        
        # Build checklist text
        checklist_text = ""
        for item in review_checklist:
            checklist_text += f"- [{item.get('id', 'unknown')}]: {item.get('text', '')}\n"
        
        prompt = f"""
You are reviewing a task completion. Analyze the submission and provide triage guidance.

TASK: "{task.get('title', 'Untitled')}"
{task.get('description', '')}

REVIEW CHECKLIST:
{checklist_text}

WHAT THE SUBMITTER DID:
{completion_desc}

PROOF OF WORK:
{proof_of_work}

ANALYZE THE SUBMISSION:

1. For each checklist item, determine if it was addressed in the submission.
   Check the description and proof of work to see if the work was actually done.

2. Assess proof quality:
   - "strong": Clear evidence, specific details, verifiable links
   - "weak": Somewhat vague, missing specific details
   - "vague": Generic description, no verifiable proof

3. Suggest action:
   - "approve": Everything looks addressed and proof is strong
   - "review": Mostly complete but reviewer should check manually
   - "clarify": Major gaps or vague proof — reviewer should ask a question first

4. If suggesting "clarify", provide one specific question to ask the submitter.

Return ONLY valid JSON with these fields:
- checklist_results: Array of {{id, addressed: true|false, note: "explanation"}}
- proof_quality: "strong" | "weak" | "vague"
- suggested_action: "approve" | "review" | "clarify"
- clarifying_question: "..." (only if suggested_action == "clarify", otherwise omit)
"""
        
        # Step 5: Call Gemini
        triage_result = await groq_generate_json_with_backup(
            primary_model=GROQ_STRONG_MODEL,
            system="You are an intelligent project management assistant. Always respond with valid JSON only.",
            user=prompt,
            fallback={
                "checklist_results": [],
                "proof_quality": "vague",
                "suggested_action": "review"
            }
        )
        
        # Step 6: Store triage_result in task_completions.triage_result
        try:
            await db.table("task_completions").update({
                "triage_result": triage_result
            }).eq("id", completion_id).execute()
        except Exception as exc:
            logger.warning(f"Failed to store triage_result for completion {completion_id}: {exc}")
        
        # Step 7: If suggested_action == "clarify", insert an AI message
        if triage_result.get("suggested_action") == "clarify" and triage_result.get("clarifying_question"):
            try:
                await db.table("review_messages").insert({
                    "task_completion_id": completion_id,
                    "sender_id": None,  # AI sender
                    "is_ai": True,
                    "content": triage_result["clarifying_question"]
                }).execute()
            except Exception as exc:
                logger.warning(f"Failed to insert AI clarification message: {exc}")
        
        return triage_result
        
    except Exception as exc:
        logger.warning(f"Triage failed for completion {completion_id}: {exc}")
        return {
            "checklist_results": [],
            "proof_quality": "vague",
            "suggested_action": "review"
        }


async def run_triage_async(completion_id: str, task_id: str, project_id: str) -> None:
    """Async wrapper that calls run_triage() and swallows exceptions.
    
    This is what tasks.py calls with asyncio.create_task().
    """
    try:
        await run_triage(completion_id, task_id, project_id)
    except Exception as exc:
        logger.warning(f"Triage failed for completion {completion_id}: {exc}")


async def calculate_correction_window(task: dict, project: dict) -> int:
    """Calculate the number of days for the correction window.
    
    Args:
        task: The task dict with due_date
        project: The project dict with deadline
    
    Returns:
        Number of days (integer, minimum 1)
    """
    try:
        today = date.today()
        project_deadline_str = project.get("deadline")
        task_due_date_str = task.get("due_date")
        
        if not project_deadline_str:
            # Fallback: 2 days
            return 2
        
        try:
            project_deadline = date.fromisoformat(project_deadline_str)
            days_until_project_deadline = (project_deadline - today).days
            
            # If task has a due date, calculate relative to that
            if task_due_date_str:
                try:
                    task_due = date.fromisoformat(task_due_date_str)
                    days_until_task_due = (task_due - today).days
                    # Give them at least half the time they had left on the task
                    correction_days = max(1, min(7, max(1, days_until_task_due // 2)))
                    # But not more than the project deadline allows
                    if days_until_project_deadline > 0:
                        correction_days = min(correction_days, days_until_project_deadline // 3)
                    return max(1, correction_days)
                except Exception:
                    pass
            
            # Fallback formula based on project deadline
            if days_until_project_deadline > 0:
                return max(1, min(3, days_until_project_deadline // 3))
            else:
                # Project already overdue, give minimal time
                return 1
                
        except Exception:
            # Fallback
            return 2
            
    except Exception as exc:
        logger.warning(f"Failed to calculate correction window: {exc}")
        # Fallback: 2 days
        return 2


async def draft_rejection_reason(task: dict, triage_result: dict) -> str:
    """Draft a rejection reason based on triage results.
    
    Args:
        task: The task dict
        triage_result: The triage result dict with checklist_results
    
    Returns:
        A short plain-text rejection reason suggestion
    """
    try:
        task_title = task.get("title", "This task")
        
        # Find unaddressed checklist items
        checklist_results = triage_result.get("checklist_results") or []
        unaddressed = [item for item in checklist_results if not item.get("addressed", True)]
        
        if not unaddressed:
            return ""
        
        # Build list of missing items
        missing_items = [item.get("note", item.get("text", "a requirement")) for item in unaddressed]
        
        # Build prompt for Gemini
        prompt = f"""
Given the following rejection context, draft a clear, professional 2-3 sentence rejection reason:

TASK: "{task_title}"

The following checklist items were not addressed:
{chr(10).join(f"- {item}" for item in missing_items[:5])}

Please draft a rejection reason that:
1. Is professional and constructive
2. Specifically mentions what was missing
3. Is 2-3 sentences maximum
4. Encourages the member to fix and resubmit

Return ONLY the plain text rejection reason, no markdown.
"""
        
        # Call Gemini
        reason = await safe_generate_text(
            FLASH_MODEL, prompt, plain_text_config,
            fallback=""
        )
        
        return reason
        
    except Exception as exc:
        logger.warning(f"Failed to draft rejection reason: {exc}")
        return ""


async def summarise_submission(task: dict, completion: dict, project: dict) -> dict:
    """Generate a 2-3 sentence summary of the submission and extract any links.
    
    Args:
        task: The task dict with title and description
        completion: The completion dict with description and proof_of_work
        project: The project dict
    
    Returns:
        Dict with summary (str) and links (List[str])
    """
    try:
        task_title = task.get("title", "This task")
        task_desc = task.get("description", "")
        completion_desc = completion.get("description", "")
        proof_of_work = completion.get("proof_of_work", "")
        
        prompt = f"""
You are a helpful assistant for a project leader reviewing a team member's submission.

TASK: "{task_title}"
Description: {task_desc}

What the member did: {completion_desc}

Proof of work: {proof_of_work}

Summarise in 2-3 sentences what the person did. Also extract any URLs or links from their submission.

Return JSON: {{"summary": str, "links": [str]}}
"""
        
        result = await groq_generate_json_with_backup(
            primary_model=GROQ_FAST_MODEL,
            system="You are a helpful assistant for reviewing project submissions. Always respond with valid JSON only.",
            user=prompt,
            fallback={"summary": "", "links": []}
        )
        
        return result
        
    except Exception as exc:
        logger.warning(f"Failed to summarise submission: {exc}")
        return {"summary": "", "links": []}


if __name__ == "__main__":
    import sys
    if len(sys.argv) <= 1:
        print("Usage: python -m app.agents.review_agent <function_name> <args...>")
        sys.exit(2)
    
    function_name = sys.argv[1]
    # Add more CLI support as needed
    