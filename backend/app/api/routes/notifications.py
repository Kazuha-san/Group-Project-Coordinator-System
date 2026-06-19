from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel

from app.core.auth import get_current_user
from app.core.database import get_db


router = APIRouter()


class MarkAllReadRequest(BaseModel):
    project_id: Optional[str] = None


async def _unread_count(db, user_id: str, project_id: str | None = None) -> int:
    query = (
        db.table("notifications")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .eq("read", False)
    )
    if project_id:
        query = query.eq("project_id", project_id)
    result = await query.execute()
    return result.count if result.count is not None else len(result.data or [])


async def _ensure_owned(notification_id: str, user_id: str, db) -> dict:
    result = await (
        db.table("notifications")
        .select("*")
        .eq("id", notification_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    notification = result.data or {}
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.get("")
async def get_notifications(
    response: Response,
    project_id: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    user_id = current_user["user_id"]
    query = (
        db.table("notifications")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
    )
    if project_id:
        query = query.eq("project_id", project_id)

    result = await query.execute()
    response.headers["x-unread-count"] = str(await _unread_count(db, user_id, project_id))
    return result.data or []


@router.get("/unread-count")
async def get_unread_count(
    project_id: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    return {"count": await _unread_count(db, current_user["user_id"], project_id)}


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    await _ensure_owned(notification_id, current_user["user_id"], db)
    result = await (
        db.table("notifications")
        .update({"read": True})
        .eq("id", notification_id)
        .eq("user_id", current_user["user_id"])
        .execute()
    )
    return (result.data or [])[0] if result.data else {"id": notification_id, "read": True}


@router.patch("/read-all")
async def mark_all_notifications_read(
    body: MarkAllReadRequest | None = None,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    query = (
        db.table("notifications")
        .update({"read": True})
        .eq("user_id", current_user["user_id"])
        .eq("read", False)
    )
    if body and body.project_id:
        query = query.eq("project_id", body.project_id)
    await query.execute()
    return {"success": True, "count": 0}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    await _ensure_owned(notification_id, current_user["user_id"], db)
    result = await db.table("notifications").delete().eq("id", notification_id).eq("user_id", current_user["user_id"]).execute()
    return {"deleted": True, "id": notification_id}