"""
invites.py — Project Invite Routes

Leader sends invite → goes to invitee's inbox.
Invitee accepts (gets added to project) or ignores (invite disappears).
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.core.auth import get_current_user
from app.core.limiter import limiter
from app.core.database import get_db

from app.core.notifications import send_notification

router = APIRouter()


def _first_row(result):
    rows = getattr(result, "data", None) or []
    return rows[0] if rows else None


class SendInviteRequest(BaseModel):
    invitee_id: str | None = None
    email: str | None = None


class RespondInviteRequest(BaseModel):
    action: str  # "accept" | "ignore"


@router.post("/{project_id}/send")
@limiter.limit("20/minute")
async def send_invite(
    request: Request,
    project_id: str,
    body: SendInviteRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Leader sends an invite to a user by user_id or email."""
    if not body.invitee_id and not body.email:
        raise HTTPException(status_code=400, detail="Provide invitee_id or email")

    # Verify requester is leader
    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership or membership.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the project leader can send invites")

    # Resolve invitee
    if body.email:
        user_res = _first_row(
            await db.table("users")
            .select("id, name, email")
            .eq("email", body.email.strip().lower())
            .limit(1)
            .execute()
        )
    else:
        user_res = _first_row(
            await db.table("users")
            .select("id, name, email")
            .eq("id", body.invitee_id)
            .limit(1)
            .execute()
        )

    if not user_res:
        raise HTTPException(status_code=404, detail="User not found")

    invitee_id = user_res["id"]

    # Already a member?
    existing_member = _first_row(
        await db.table("project_members")
        .select("user_id")
        .eq("project_id", project_id)
        .eq("user_id", invitee_id)
        .limit(1)
        .execute()
    )
    if existing_member:
        raise HTTPException(status_code=400, detail="User is already a member of this project")

    # Already a pending invite?
    existing_invite = _first_row(
        await db.table("project_invites")
        .select("id, status")
        .eq("project_id", project_id)
        .eq("invitee_id", invitee_id)
        .limit(1)
        .execute()
    )
    if existing_invite and existing_invite.get("status") == "pending":
        raise HTTPException(status_code=400, detail="An invite is already pending for this user")

    # Get project name and leader name for notification
    project_row = _first_row(
        await db.table("projects").select("name").eq("id", project_id).limit(1).execute()
    ) or {}
    leader_row = _first_row(
        await db.table("users")
        .select("name, email")
        .eq("id", current_user["user_id"])
        .limit(1)
        .execute()
    ) or {}

    project_name = project_row.get("name") or "a project"
    leader_name = leader_row.get("name") or leader_row.get("email") or "A project leader"

    # Upsert invite (re-invite after previous ignore)
    invite_id = str(uuid.uuid4())
    if existing_invite:
        await db.table("project_invites").update({
            "status": "pending",
            "inviter_id": current_user["user_id"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", existing_invite["id"]).execute()
        invite_id = existing_invite["id"]
    else:
        await db.table("project_invites").insert({
            "id": invite_id,
            "project_id": project_id,
            "inviter_id": current_user["user_id"],
            "invitee_id": invitee_id,
            "status": "pending",
        }).execute()

    # Send notification to invitee
    asyncio.create_task(send_notification(
        user_id=invitee_id,
        type="project_invite",
        title=f"You've been invited to join {project_name}",
        message=f"{leader_name} wants you to collaborate on this project.",
        project_id=project_id,
        link=f"/inbox",
    ))

    return {"success": True, "invite_id": invite_id, "invitee": user_res}


@router.get("/inbox")
@limiter.limit("30/minute")
async def get_inbox(
    request: Request,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Get all pending invites for the current user."""
    result = (
        await db.table("project_invites")
        .select(
            "id, project_id, status, created_at, "
            "projects(id, name, description), "
            "users!project_invites_inviter_id_fkey(id, name, email)"
        )
        .eq("invitee_id", current_user["user_id"])
        .eq("status", "pending")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data or []


@router.patch("/{invite_id}/respond")
@limiter.limit("20/minute")
async def respond_to_invite(
    request: Request,
    invite_id: str,
    body: RespondInviteRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Accept or ignore an invite."""
    if body.action not in ("accept", "ignore"):
        raise HTTPException(status_code=400, detail="action must be 'accept' or 'ignore'")

    invite = _first_row(
        await db.table("project_invites")
        .select("*")
        .eq("id", invite_id)
        .eq("invitee_id", current_user["user_id"])
        .eq("status", "pending")
        .limit(1)
        .execute()
    )
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found or already responded")

    new_status = "accepted" if body.action == "accept" else "ignored"

    await db.table("project_invites").update({
        "status": new_status,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", invite_id).execute()

    if body.action == "accept":
        # Check not already a member (race condition guard)
        existing = _first_row(
            await db.table("project_members")
            .select("user_id")
            .eq("project_id", invite["project_id"])
            .eq("user_id", current_user["user_id"])
            .limit(1)
            .execute()
        )
        if not existing:
            await db.table("project_members").insert({
                "project_id": invite["project_id"],
                "user_id": current_user["user_id"],
                "role": "member",
            }).execute()

        project_row = _first_row(
            await db.table("projects")
            .select("name")
            .eq("id", invite["project_id"])
            .limit(1)
            .execute()
        ) or {}

        # Notify leader that invite was accepted
        asyncio.create_task(send_notification(
            user_id=invite["inviter_id"],
            type="member_joined",
            title=f"Invite accepted",
            message=f"{current_user.get('email')} joined {project_row.get('name', 'your project')}",
            project_id=invite["project_id"],
            link=f"/project/{invite['project_id']}/leader/team",
        ))

    return {"success": True, "status": new_status}


@router.get("/{project_id}/pending")
@limiter.limit("20/minute")
async def get_pending_invites_for_project(
    request: Request,
    project_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Leader: see all pending invites for their project."""
    membership = _first_row(
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", current_user["user_id"])
        .limit(1)
        .execute()
    )
    if not membership or membership.get("role") != "leader":
        raise HTTPException(status_code=403, detail="Only the leader can view pending invites")

    result = (
        await db.table("project_invites")
        .select("id, invitee_id, status, created_at, users!project_invites_invitee_id_fkey(id, name, email)")
        .eq("project_id", project_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data or []