from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse

from app.agents.bottleneck import run_bottleneck_agent
from app.agents.step_generator import stream_steps_for_member, generate_steps_for_member
from app.agents.deadline import run_deadline_agent
from app.agents.summary import run_summary_agent

router = APIRouter()


@router.get("/bottleneck/{project_id}")
async def get_bottlenecks(project_id: str):
    try:
        result = await run_bottleneck_agent(project_id)
        return JSONResponse(content={"bottlenecks": result})
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/steps/{project_id}/{user_id}")
async def stream_steps(project_id: str, user_id: str):
    async def streamer():
        try:
            async for chunk in stream_steps_for_member(project_id, user_id):
                yield chunk
        except Exception as exc:
            yield f"\n[ERROR] {str(exc)}"

    return StreamingResponse(streamer(), media_type="text/plain; charset=utf-8")


@router.get("/deadline/{project_id}")
async def get_deadline(project_id: str):
    try:
        result = await run_deadline_agent(project_id)
        return JSONResponse(content=result)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/summary/{project_id}")
async def get_summary(project_id: str):
    try:
        result = await run_summary_agent(project_id)
        return JSONResponse(content=result)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
