"""
workspace.py — FastAPI routes for project workspace metadata.
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from app.core.auth import get_current_user
from app.core.limiter import limiter
from app.core.database import get_db
from app.core.tag_definitions import get_tags_for_type
from app.core.db_utils import maybe_single_data
from app.api.routes.projects import _first_row

router = APIRouter()


class UpdateWorkspaceRequest(BaseModel):
    tech_stack: Optional[list[str]] = None
    dependencies: Optional[list[str]] = None
    constraints: Optional[list[str]] = None
    deliverables: Optional[list[str]] = None
    notes: Optional[str] = None


class PersonalNotesRequest(BaseModel):
    personal_notes: str = ""


@router.get("/{project_id}")
async def get_workspace(project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    project = _first_row(
        await db.table("projects")
        .select("id")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    workspace = _first_row(
        await db.table("project_workspaces")
        .select("*")
        .eq("project_id", project_id)
        .limit(1)
        .execute()
    )
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return workspace


@router.get("/{project_id}/notes")
async def get_personal_notes(project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    membership = _first_row(
        await db.table("project_members")
        .select("personal_notes")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .maybe_single()
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    return {"personal_notes": membership.get("personal_notes") or ""}


@router.patch("/{project_id}/notes")
async def update_personal_notes(project_id: str, body: PersonalNotesRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    membership = _first_row(
        await db.table("project_members")
        .select("personal_notes")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .maybe_single()
        .execute()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    update_result = (
        await db.table("project_members")
        .update({"personal_notes": body.personal_notes})
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .execute()
    )
    if not update_result.data:
        raise HTTPException(status_code=500, detail="Failed to update personal notes")

    return {"personal_notes": body.personal_notes}


@router.patch("/{project_id}")
async def update_workspace(
    project_id: str,
    request: UpdateWorkspaceRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    
    project = _first_row(
        await db.table("projects")
        .select("id, leader_id")
        .eq("id", project_id)
        .limit(1)
        .execute()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if project.get("leader_id") != current_user["user_id"]:
        member_res = await db.table("project_members").select("role, can_review").eq("project_id", project_id).eq("user_id", current_user["user_id"]).maybe_single().execute()
        member_data = maybe_single_data(member_res) or {}
        if not (member_data.get("role") == "admin" or member_data.get("can_review")):
            raise HTTPException(status_code=403, detail="Only the project leader or an admin can update the workspace")

    update_payload = request.dict(exclude_none=True)
    update_payload["updated_at"] = datetime.now(timezone.utc).isoformat()

    await db.table("project_workspaces").update(update_payload).eq("project_id", project_id).execute()

    workspace = _first_row(
        await db.table("project_workspaces")
        .select("*")
        .eq("project_id", project_id)
        .limit(1)
        .execute()
    )
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return workspace


@router.get("/tags/{project_type}")
async def get_workspace_tags(project_type: str):
    return {
        "project_type": project_type,
        "tags": get_tags_for_type(project_type),
    }





