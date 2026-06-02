# ============================================================
#  routes/users.py — User profile routes (after login)
# ============================================================
#
#  ROUTES IN THIS FILE:
#  POST   /users/sync   → called right after login (safety net)
#  GET    /users/me     → get logged-in user's profile
#  PUT    /users/me     → update name / avatar / github username
#  DELETE /users/me     → delete account
#
#  ALL routes are protected — valid JWT token required.
#
#  WHERE THIS FILE LIVES:
#      backend/routes/users.py   ← the 'routes' is a folder
#
#  HOW TO ADD TO main.py (already done for you below):
#      from routes.users import router as users_router
#      app.include_router(users_router, prefix="/users", tags=["Users"])
# ============================================================

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from typing import Optional

from app.core.auth import get_current_user      # our JWT checker
from app.core.supabase import supabase          # our DB connection

router = APIRouter()


def _result_data(result):
    return getattr(result, "data", None) or []


def _first_result(result):
    data = _result_data(result)
    if isinstance(data, list):
        return data[0] if data else None
    return data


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


def _find_user_profile(current_user: dict) -> dict | None:
    user_id = current_user["user_id"]
    email = (current_user.get("email") or "").strip().lower()

    try:
        by_id = (
            supabase.table("users")
            .select("*")
            .eq("id", user_id)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        print(f"[USERS] Failed to fetch user profile by id {user_id}: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch user profile: {str(exc)}"
        )

    by_id_row = _first_result(by_id)
    if by_id_row:
        return by_id_row

    if not email:
        return None

    try:
        by_email = (
            supabase.table("users")
            .select("*")
            .eq("email", email)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        print(f"[USERS] Failed to fetch user profile by email {email}: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch user profile: {str(exc)}"
        )

    return _first_result(by_email)


def _save_user_profile(current_user: dict, updates: dict | None = None) -> dict:
    existing = _find_user_profile(current_user)
    payload = _profile_payload(current_user, updates)

    if existing:
        update_data = {
            "email": payload["email"] or existing.get("email"),
        }
        if updates:
            update_data.update(updates)
        elif not existing.get("name"):
            update_data["name"] = payload["name"]
        try:
            result = (
                supabase.table("users")
                .update(update_data)
                .eq("id", existing["id"])
                .execute()
            )
        except Exception as exc:
            print(f"[USERS] Failed to update user profile {existing['id']}: {type(exc).__name__}: {exc}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to update user profile: {str(exc)}"
            )
        updated = _first_result(result)
        if updated:
            return updated
        return {**existing, **update_data}

    try:
        result = supabase.table("users").insert(payload).execute()
    except Exception as exc:
        print(f"[USERS] Failed to insert user profile {payload['id']}: {type(exc).__name__}: {exc}")
        existing_after_conflict = _find_user_profile(current_user)
        if existing_after_conflict:
            return existing_after_conflict
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create user profile: {str(exc)}"
        )

    created = _first_result(result)
    if not created:
        raise HTTPException(status_code=500, detail="Failed to create user profile. Please try again.")
    return created


# ── Data shapes ─────────────────────────────────────────────
# Pydantic models define what data goes IN and OUT of routes
# FastAPI uses these to validate and document automatically

class UserProfile(BaseModel):
    # What we RETURN to the frontend
    id: str
    name: Optional[str] = None
    email: str
    avatar_url: Optional[str] = None
    github_username: Optional[str] = None
    created_at: Optional[str] = None

class UpdateProfileRequest(BaseModel):
    # What frontend SENDS when updating their profile
    # All Optional — only update fields that are provided
    name: Optional[str] = None
    avatar_url: Optional[str] = None
    github_username: Optional[str] = None


class UserSearchResult(BaseModel):
    id: str
    name: Optional[str] = None
    email: str
    avatar_url: Optional[str] = None
    github_username: Optional[str] = None


# ════════════════════════════════════════════════════════════
#  ROUTE 1 — POST /users/sync
#
#  WHY THIS EXISTS:
#  The SQL trigger (setup_user_trigger.sql) auto-creates a
#  row in your users table after signup. But as a safety net,
#  the frontend calls this right after EVERY login.
#
#  If the user row already exists → return it as-is
#  If the user row is missing     → create it now
#
#  This means you will ALWAYS have a valid user profile
#  no matter what happens with the trigger.
# ════════════════════════════════════════════════════════════

@router.post("/sync")
def sync_user_after_login(response: Response, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    email   = current_user["email"]

    try:
        existing = _find_user_profile(current_user)
        if existing:
            print(f"[SYNC] User {user_id} already exists")
            return existing

        print(f"[SYNC] Creating new user: {user_id} ({email})")
        new_user = _save_user_profile(current_user)
        print(f"[SYNC] User {user_id} created successfully")
        response.headers["x-user-created"] = "true"
        return new_user

    except HTTPException:
        raise
    except Exception as exc:
        print(f"[SYNC] Exception in sync_user_after_login: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to sync user profile: {str(exc)}"
        )


# ════════════════════════════════════════════════════════════
#  ROUTE — POST /users/check-email
#
#  Public endpoint used by the frontend to check whether an
#  email address already has a user profile in the database.
#  Returns `{ "exists": true }` when a user row is present.
#════════════════════════════════════════════════════════════


@router.post("/check-email")
def check_email(payload: dict):
    email = ((payload or {}).get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Missing email in request body")

    result = supabase.table("users").select("id").eq("email", email).limit(1).execute()
    exists = bool(_result_data(result))
    return {"exists": exists}


@router.get("/search", response_model=list[UserSearchResult])
def search_users(query: str, current_user: dict = Depends(get_current_user)):
    q = (query or "").strip()
    if len(q) < 2:
        return []

    result = (
        supabase.table("users")
        .select("id, name, email, avatar_url, github_username")
        .or_(f"name.ilike.%{q}%,email.ilike.%{q}%,github_username.ilike.%{q}%")
        .limit(10)
        .execute()
    )

    return _result_data(result)


# ════════════════════════════════════════════════════════════
#  ROUTE 2 — GET /users/me
#
#  Frontend calls this on every app load and profile page.
#  Returns the full user profile from your users table.
#  The JWT token tells us exactly WHO is asking.
# ════════════════════════════════════════════════════════════

@router.get("/me")
def get_my_profile(current_user: dict = Depends(get_current_user)):
    return _save_user_profile(current_user)

    user_id = current_user["user_id"]

    try:
        result = supabase.table("users") \
            .select("*") \
            .eq("id", user_id) \
            .maybe_single() \
            .execute()
    except Exception as exc:
        print(f"[USERS] Failed to fetch user profile {user_id}: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch user profile: {str(exc)}"
        )
    # .single() → expects exactly 1 row back (not a list)
    # If 0 rows found → Supabase raises an error

    if not result.data:
        return _save_user_profile(current_user)

    return result.data


# ════════════════════════════════════════════════════════════
#  ROUTE 3 — PUT /users/me
#
#  Lets a user update their own profile.
#  Only the fields that are actually sent will be updated.
#  Other fields stay untouched in the database.
# ════════════════════════════════════════════════════════════

@router.put("/me")
def update_my_profile(
    body: UpdateProfileRequest,
    current_user: dict = Depends(get_current_user)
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

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Nothing to update. Send at least one field."
        )

    return _save_user_profile(current_user, update_data)

    try:
        result = supabase.table("users") \
            .update(update_data) \
            .eq("id", user_id) \
            .execute()
    except Exception as exc:
        print(f"[USERS] Failed to update user profile {user_id}: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to update user profile: {str(exc)}"
        )

    if not result.data:
        return _save_user_profile(current_user, update_data)

    return result.data[0]


# ════════════════════════════════════════════════════════════
#  ROUTE 4 — DELETE /users/me
#
#  Deletes the user's row from your public.users table.
#  Useful for a future "delete my account" feature.
# ════════════════════════════════════════════════════════════

@router.delete("/me")
def delete_my_account(current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]

    supabase.table("users") \
        .delete() \
        .eq("id", user_id) \
        .execute()

    return {"message": "Account deleted successfully."}
