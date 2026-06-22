import asyncio
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.notifications import send_notification, send_notification_to_team
from app.core.database import get_db
from app.core.db_utils import maybe_single_data

router = APIRouter()


class BroadcastCreateRequest(BaseModel):
    type: str = Field(..., max_length=50)
    title: str = Field(..., min_length=1, max_length=200)
    content: Optional[str] = None
    pinned: Optional[bool] = False


class WhisperSendRequest(BaseModel):
    receiver_id: str
    message: str = Field(..., min_length=1, max_length=2000)
    file_url: Optional[str] = None
    file_name: Optional[str] = None


class PinRequest(BaseModel):
    pinned: bool


async def _get_project(project_id: str, db) -> dict:
    result = (
        await db.table("projects")
        .select("id, name, leader_id")
        .eq("id", project_id)
        .maybe_single()
        .execute()
    )
    return maybe_single_data(result) or {}


async def _ensure_project_member(project_id: str, user_id: str, db) -> dict:
    result = (
        await db.table("project_members")
        .select("role")
        .eq("project_id", project_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    membership = maybe_single_data(result) or {}
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")
    return membership


# ==========================================
# BROADCASTS
# ==========================================

@router.get("/broadcasts/{project_id}")
async def get_broadcasts(project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    
    # Get broadcasts
    broadcasts_result = (
        await db.table("broadcasts")
        .select("*, users!broadcasts_sender_id_fkey(id, name, avatar_url), broadcast_reads(user_id)")
        .eq("project_id", project_id)
        .order("pinned", desc=True)
        .order("created_at", desc=True)
        .execute()
    )
    
    broadcasts = broadcasts_result.data or []
    
    # Format and add read status
    formatted = []
    for b in broadcasts:
        reads = b.pop("broadcast_reads", [])
        read_users = [r["user_id"] for r in reads]
        b["read_by_me"] = current_user["user_id"] in read_users
        b["read_count"] = len(read_users)
        formatted.append(b)
        
    return formatted


@router.post("/broadcasts/{project_id}")
async def create_broadcast(
    project_id: str, 
    body: BroadcastCreateRequest, 
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    project = await _get_project(project_id, db)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.get("leader_id") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only the project leader can send broadcasts")

    insert_data = {
        "project_id": project_id,
        "sender_id": current_user["user_id"],
        "type": body.type,
        "title": body.title,
        "content": body.content,
        "pinned": body.pinned,
    }
    
    result = await db.table("broadcasts").insert(insert_data).execute()
    created_broadcast = result.data[0] if result.data else {}

    # Notification
    title_prefix = f"New {body.type.replace('_', ' ')}"
    asyncio.create_task(send_notification_to_team(
        project_id=project_id,
        exclude_user_id=current_user["user_id"],
        type="broadcast",
        title=f"{title_prefix}: {body.title}",
        message=body.content[:100] if body.content else "View details in announcements.",
        link=f"/project/{project_id}/team/announcements",
    ))

    return created_broadcast


@router.patch("/broadcasts/{broadcast_id}/pin")
async def pin_broadcast(
    broadcast_id: str, body: PinRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    # Verify leader
    broadcast = await db.table("broadcasts").select("project_id").eq("id", broadcast_id).maybe_single().execute()
    broadcast_data = maybe_single_data(broadcast)
    if not broadcast_data:
        raise HTTPException(status_code=404, detail="Broadcast not found")
        
    project = await _get_project(broadcast_data["project_id"], db)
    if project.get("leader_id") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only leader can pin broadcasts")
        
    result = await db.table("broadcasts").update({"pinned": body.pinned}).eq("id", broadcast_id).execute()
    return result.data[0] if result.data else {}


@router.delete("/broadcasts/{broadcast_id}")
async def delete_broadcast(
    broadcast_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    broadcast = await db.table("broadcasts").select("project_id").eq("id", broadcast_id).maybe_single().execute()
    broadcast_data = maybe_single_data(broadcast)
    if not broadcast_data:
        raise HTTPException(status_code=404, detail="Broadcast not found")
        
    project = await _get_project(broadcast_data["project_id"], db)
    if project.get("leader_id") != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Only leader can delete broadcasts")
        
    # Delete reads first to avoid foreign key errors
    await db.table("broadcast_reads").delete().eq("broadcast_id", broadcast_id).execute()
    await db.table("broadcasts").delete().eq("id", broadcast_id).execute()
    return {"success": True}


@router.post("/broadcasts/{broadcast_id}/read")
async def mark_broadcast_read(
    broadcast_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    try:
        await db.table("broadcast_reads").insert({
            "broadcast_id": broadcast_id,
            "user_id": current_user["user_id"]
        }).execute()
    except Exception:
        pass # Ignore if already read (unique constraint)
    return {"success": True}


# ==========================================
# WHISPERS
# ==========================================

@router.get("/whispers/{project_id}/unread-count")
async def get_unread_whisper_count(
    project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    
    result = (
        await db.table("whispers")
        .select("id", count="exact")
        .eq("project_id", project_id)
        .eq("receiver_id", current_user["user_id"])
        .eq("read", False)
        .execute()
    )
    return {"count": result.count or 0}


@router.get("/whispers/{project_id}")
async def get_all_whisper_conversations(
    project_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    user_id = current_user["user_id"]
    
    # Get all whispers involving the user in this project
    result = (
        await db.table("whispers")
        .select("*, sender:users!whispers_sender_id_fkey(id, name, avatar_url), receiver:users!whispers_receiver_id_fkey(id, name, avatar_url)")
        .eq("project_id", project_id)
        .or_(f"sender_id.eq.{user_id},receiver_id.eq.{user_id}")
        .order("created_at", desc=True)
        .execute()
    )
    
    whispers = result.data or []
    
    # Group by partner
    conversations = {}
    for w in whispers:
        is_sender = w["sender_id"] == user_id
        partner_id = w["receiver_id"] if is_sender else w["sender_id"]
        partner = w["receiver"] if is_sender else w["sender"]
        
        if partner_id not in conversations:
            conversations[partner_id] = {
                "partner": partner,
                "last_message": w["message"],
                "last_message_at": w["created_at"],
                "unread_count": 0
            }
            
        if not is_sender and not w["read"]:
            conversations[partner_id]["unread_count"] += 1
            
    return list(conversations.values())


@router.get("/whispers/{project_id}/{other_user_id}")
async def get_whisper_conversation(
    project_id: str, other_user_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    user_id = current_user["user_id"]
    
    result = (
        await db.table("whispers")
        .select("*")
        .eq("project_id", project_id)
        .or_(f"and(sender_id.eq.{user_id},receiver_id.eq.{other_user_id}),and(sender_id.eq.{other_user_id},receiver_id.eq.{user_id})")
        .order("created_at")
        .execute()
    )
    
    messages = result.data or []
    
    # Mark unread messages from other user as read
    unread_ids = [m["id"] for m in messages if m["receiver_id"] == user_id and not m["read"]]
    if unread_ids:
        await db.table("whispers").update({"read": True, "read_at": "now()"}).in_("id", unread_ids).execute()
        
    return messages


@router.post("/whispers/{project_id}")
async def send_whisper(
    project_id: str, body: WhisperSendRequest, current_user: dict = Depends(get_current_user), db = Depends(get_db)
):
    await _ensure_project_member(project_id, current_user["user_id"], db)
    await _ensure_project_member(project_id, body.receiver_id, db)

    insert_data = {
        "project_id": project_id,
        "sender_id": current_user["user_id"],
        "receiver_id": body.receiver_id,
        "message": body.message,
        "file_url": body.file_url,
        "file_name": body.file_name,
    }
    
    result = await db.table("whispers").insert(insert_data).execute()
    created_whisper = result.data[0] if result.data else {}

    sender_result = await db.table("users").select("name, email").eq("id", current_user["user_id"]).maybe_single().execute()
    sender = maybe_single_data(sender_result) or {}
    sender_name = sender.get("name") or sender.get("email") or "a teammate"

    asyncio.create_task(send_notification(
        user_id=body.receiver_id,
        type="whisper",
        title=f"New whisper from {sender_name}",
        message=body.message[:100],
        project_id=project_id,
        link=None,
    ))

    return created_whisper




