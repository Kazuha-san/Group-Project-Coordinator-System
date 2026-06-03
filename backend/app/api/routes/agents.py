from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Query
from fastapi.responses import StreamingResponse, JSONResponse
from app.core.limiter import limiter
import asyncio

from app.core.auth import get_current_user
from app.agents.bottleneck import run_bottleneck_agent
from app.agents.step_generator import stream_steps_for_member, generate_steps_for_member
from app.agents.deadline import run_deadline_agent
from app.agents.summary import run_summary_agent
from app.core.scheduler import (
    poll_project_bottlenecks,
    poll_project_summaries,
    poll_project_deadlines,
    poll_all_projects
)
import os
from fastapi import Header

router = APIRouter()
AI_REQUEST_TIMEOUT_SECONDS = float(os.environ.get("AI_REQUEST_TIMEOUT_SECONDS", "25"))
AI_STREAM_TIMEOUT_SECONDS = float(os.environ.get("AI_STREAM_TIMEOUT_SECONDS", "45"))

def verify_trigger_secret(x_trigger_secret: str):
    expected = os.environ.get("TRIGGER_SECRET")
    if not expected or x_trigger_secret != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")

@router.post("/trigger/bottleneck")
@limiter.limit("3/minute")
async def trigger_bottleneck(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_project_bottlenecks()
    return {"status": "triggered", "agent": "bottleneck"}

@router.post("/trigger/summary")
@limiter.limit("3/minute")
async def trigger_summary(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_project_summaries()
    return {"status": "triggered", "agent": "summary"}

@router.post("/trigger/deadline")
@limiter.limit("3/minute")
async def trigger_deadline(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_project_deadlines()
    return {"status": "triggered", "agent": "deadline"}

@router.post("/trigger/github-poll")
@limiter.limit("3/minute")
async def trigger_github_poll(request: Request, x_trigger_secret: str = Header(None)):
    verify_trigger_secret(x_trigger_secret)
    await poll_all_projects()
    return {"status": "triggered", "agent": "github-poll"}


@router.get("/bottleneck/{project_id}")
@limiter.limit("6/minute")
async def get_bottlenecks(request: Request, project_id: str, current_user: dict = Depends(get_current_user)):
    try:
        result = await asyncio.wait_for(run_bottleneck_agent(project_id), timeout=AI_REQUEST_TIMEOUT_SECONDS)
        return JSONResponse(content={"bottlenecks": result})
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Bottleneck analysis timed out. Please try again in a moment.")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/steps/{project_id}/{user_id}")
@limiter.limit("6/minute")
async def stream_steps(
    request: Request,
    project_id: str,
    user_id: str,
    focus: str | None = Query(None),
    mode: str | None = Query(None),
    task_id: str | None = Query(None),
    task_title: str | None = Query(None),
    task_description: str | None = Query(None),
    task_status: str | None = Query(None),
    task_due_date: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    if user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only stream steps for yourself")

    async def streamer():
        try:
            async with asyncio.timeout(AI_STREAM_TIMEOUT_SECONDS):
                async for chunk in stream_steps_for_member(
                    project_id,
                    user_id,
                    focus,
                    mode,
                    task_id,
                    task_title,
                    task_description,
                    task_status,
                    task_due_date,
                ):
                    yield chunk
        except asyncio.TimeoutError:
            yield "\n[ERROR] AI response timed out. Please try a shorter request."
        except Exception as exc:
            yield f"\n[ERROR] {str(exc)}"

    return StreamingResponse(streamer(), media_type="text/plain; charset=utf-8")


@router.get("/deadline/{project_id}")
@limiter.limit("6/minute")
async def get_deadline(request: Request, project_id: str, current_user: dict = Depends(get_current_user)):
    try:
        result = await asyncio.wait_for(run_deadline_agent(project_id), timeout=AI_REQUEST_TIMEOUT_SECONDS)
        return JSONResponse(content=result)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Timeline analysis timed out. Please try again in a moment.")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/summary/{project_id}")
@limiter.limit("6/minute")
async def get_summary(
    request: Request,
    project_id: str,
    summary_type: str = Query("leader"),
    current_user: dict = Depends(get_current_user),
):
    try:
        if summary_type not in {"leader", "member", "leader_tasks"}:
            raise HTTPException(status_code=400, detail="summary_type must be 'leader', 'member', or 'leader_tasks'")
        result = await asyncio.wait_for(
            run_summary_agent(
                project_id,
                summary_type=summary_type,
                user_id=current_user["user_id"] if summary_type == "member" else None,
            ),
            timeout=AI_REQUEST_TIMEOUT_SECONDS,
        )
        return JSONResponse(content=result)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Summary generation timed out. Please try again in a moment.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
