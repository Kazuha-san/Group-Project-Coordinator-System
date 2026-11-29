"""users.py — FastAPI routes for user profile management."""

from __future__ import annotations

import asyncio
import re

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.gmail import _send_account_created_email, _send_account_deleted_email
from app.core.db_utils import maybe_single_data
from app.core.limiter import limiter


router = APIRouter()


class UserSearchResult(BaseModel):
    id: str
    name: str | None = None
    email: str | None = None
    avatar_url: str | None = None
    github_username: str | None = None


class UpdateProfileRequest(BaseModel):
    name: str | None = None
    avatar_url: str | None = None
    github_username: str | None = None
    skills: str | None = None
    email_digest: bool | None = None
    task_alerts: bool | None = None
    conflict_alerts: bool | None = None
    deadline_warnings: bool | None = None
    two_factor: bool | None = None


def _metadata_display_name(current_user: dict) -> str:
    metadata = current_user.get("user_metadata") or {}
    metadata_name = (
        metadata.get("name")
        or metadata.get("full_name")
        or metadata.get("display_name")
    )
    if metadata_name and str(metadata_name).strip():
        return str(metadata_name).strip()

    email = current_user.get("email") or ""
    return email.split("@")[0] if email else "User"


def _profile_payload(current_user: dict, updates: dict | None = None) -> dict:
    user_id = current_user["user_id"]
    email = (current_user.get("email") or "").strip().lower()
    return {
        "id": user_id,
        "email": email,
        "name": _metadata_display_name(current_user),
        **(updates or {}),
    }


async def _find_user_profile(current_user: dict, db) -> dict | None:
    """Look up an existing user row by id first, then by email as a fallback."""
    user_id = current_user["user_id"]
    email = (current_user.get("email") or "").strip().lower()

    by_id = await db.table("users").select("*").eq("id", user_id).maybe_single().execute()
    if maybe_single_data(by_id):
        return maybe_single_data(by_id)

    if not email:
        return None

    by_email = await db.table("users").select("*").eq("email", email).maybe_single().execute()
    return maybe_single_data(by_email) or None


async def _save_user_profile(current_user: dict, updates: dict | None = None, db=None) -> dict:
    """Create the user's row if it doesn't exist yet, otherwise update it."""
    existing = await _find_user_profile(current_user, db)
    payload = _profile_payload(current_user, updates)

    if existing:
        update_data = {
            "email": payload["email"] or existing.get("email"),
        }
        if updates:
            update_data.update(updates)
        elif not existing.get("name"):
            update_data["name"] = payload["name"]

        result = await db.table("users").update(update_data).eq("id", existing["id"]).execute()
        updated = result.data[0] if result.data else None
        return updated or {**existing, **update_data}

    try:
        result = await db.table("users").insert(payload).execute()
    except Exception:
        # Likely a race on a unique constraint (id or email) — re-check before failing
        existing_after_conflict = await _find_user_profile(current_user, db)
        if existing_after_conflict:
            return existing_after_conflict
        raise HTTPException(status_code=500, detail="Failed to create user profile. Please try again.")

    created = result.data[0] if result.data else None
    if not created:
        raise HTTPException(status_code=500, detail="Failed to create user profile. Please try again.")
    return created


# ════════════════════════════════════════════════════════════
#  ROUTE 2 — GET /users/me
#
#  Frontend calls this on every app load and profile page.
#  Returns the full user profile from your users table.
#  The JWT token tells us exactly WHO is asking.
# ════════════════════════════════════════════════════════════

@router.get("/search", response_model=list[UserSearchResult])
async def search_users(query: str, current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    q = (query or "").strip()
    if len(q) < 2:
        return []

    # Sanitize input to prevent PostgREST filter manipulation
    q = re.sub(r"[^a-zA-Z0-9 @.\-_]", "", q)

    result = (
        await db.table("users")
        .select("id, name, email, avatar_url, github_username")
        .or_(f"name.ilike.%{q}%,email.ilike.%{q}%,github_username.ilike.%{q}%")
        .limit(10)
        .execute()
    )

    return result.data or []


@router.get("/me")
async def get_my_profile(current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    return await _save_user_profile(current_user, db=db)


# ════════════════════════════════════════════════════════════
#  ROUTE 3 — PUT /users/me
#
#  Lets a user update their own profile.
#  Only the fields that are actually sent will be updated.
#  Other fields stay untouched in the database.
# ════════════════════════════════════════════════════════════

@router.put("/me")
async def update_my_profile(
    body: UpdateProfileRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    user_id = current_user["user_id"]

    # Build a dict of only the fields that were actually sent
    update_data = {}
    if body.name is not None:
        update_data["name"] = body.name.strip()
    if body.avatar_url is not None:
        update_data["avatar_url"] = body.avatar_url.strip()
    if body.github_username is not None:
        update_data["github_username"] = body.github_username.strip()
    if body.skills is not None:
        update_data["skills"] = body.skills.strip()
    if body.email_digest is not None:
        update_data["email_digest"] = body.email_digest
    if body.task_alerts is not None:
        update_data["task_alerts"] = body.task_alerts
    if body.conflict_alerts is not None:
        update_data["conflict_alerts"] = body.conflict_alerts
    if body.deadline_warnings is not None:
        update_data["deadline_warnings"] = body.deadline_warnings
    if body.two_factor is not None:
        update_data["two_factor"] = body.two_factor

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Nothing to update. Send at least one field."
        )

    return await _save_user_profile(current_user, updates=update_data, db=db)


# ════════════════════════════════════════════════════════════
#  ROUTE 4 — DELETE /users/me
#
#  Deletes the user's row from your public.users table.
#  Useful for a future "delete my account" feature.
# ════════════════════════════════════════════════════════════

@router.delete("/me")
async def delete_my_account(current_user: dict = Depends(get_current_user), db = Depends(get_db)):
    user_id = current_user["user_id"]
    email = (current_user.get("email") or "").strip()
    name = _metadata_display_name(current_user)

    await db.table("users") \
        .delete() \
        .eq("id", user_id) \
        .execute()

    if email:
        asyncio.create_task(_send_account_deleted_email(email, name))

    return {"message": "Account deleted successfully."}


# ════════════════════════════════════════════════════════════
#  ROUTE 5 — POST /users/check-email
#
#  Returns a uniform response without revealing account existence.
# ════════════════════════════════════════════════════════════

class CheckEmailRequest(BaseModel):
    email: str


@router.post("/check-email")
@limiter.limit("10/minute")
async def check_email(request: Request, body: CheckEmailRequest):
    return {
        "message": "If an account exists, continue with the standard password sign-in flow."
    }


# ════════════════════════════════════════════════════════════
#  ROUTE 6 — POST /users/sync
#
#  Called right after login as a safety net — ensures a row
#  exists in public.users for the logged-in auth user, creating
#  one if this is their first time. Sets x-user-created: true
#  on the response when a new row was just created, which the
#  frontend uses to trigger first-time account setup.
# ════════════════════════════════════════════════════════════

@router.post("/sync")
async def sync_user_after_login(
    response: Response,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    existing = await _find_user_profile(current_user, db)
    if existing:
        return existing

    new_user = await _save_user_profile(current_user, db=db)
    response.headers["x-user-created"] = "true"
    if new_user.get("email"):
        asyncio.create_task(_send_account_created_email(
            new_user["email"], new_user.get("name") or "there"
        ))
    return new_user


# ════════════════════════════════════════════════════════════
#  ROUTE 7 — POST /users/sync-provider-tokens
#
#  Syncs OAuth provider tokens (GitHub/Google) onto the user's
#  profile. Separate from /sync above, which only ensures the
#  profile row exists.
# ════════════════════════════════════════════════════════════

class SyncRequest(BaseModel):
    provider: str = Field(..., pattern="^(github|google)$")
    access_token: str | None = None
    refresh_token: str | None = None


@router.post("/sync-provider-tokens")
async def sync_provider_tokens(
    body: SyncRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    """Sync OAuth provider tokens (GitHub/Google) onto the user's profile."""
    user_id = current_user["user_id"]

    update_data = {}

    if body.provider == "github":
        if body.access_token:
            update_data["github_username"] = body.access_token
        if body.refresh_token:
            update_data["github_refresh_token"] = body.refresh_token

    elif body.provider == "google":
        if body.access_token:
            update_data["google_access_token"] = body.access_token
        if body.refresh_token:
            update_data["google_refresh_token"] = body.refresh_token

    if update_data:
        await db.table("users").update(update_data).eq("id", user_id).execute()

    result = await db.table("users").select("*").eq("id", user_id).maybe_single().execute()
    return result.data or {}