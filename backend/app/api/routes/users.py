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

@router.post("/sync", response_model=UserProfile)
def sync_user_after_login(response: Response, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    email   = current_user["email"]

    # Check if this user already has a row in your users table
    existing = supabase.table("users") \
        .select("*") \
        .eq("id", user_id) \
        .execute()

    if existing.data:
        # Already exists — just return the profile
        return existing.data[0]

    # Does not exist — create the row now (fallback)
    new_user = supabase.table("users").insert({
        "id":    user_id,
        "email": email,
        "name":  email.split("@")[0],
        # Use email prefix as a temporary display name
        # e.g. "john.doe@gmail.com" → name becomes "john.doe"
    }).execute()

    if not new_user.data:
        raise HTTPException(
            status_code=500,
            detail="Failed to create user profile. Please try again."
        )

    # Signal to the frontend that a new user row was created during sync
    response.headers["x-user-created"] = "true"
    return new_user.data[0]


# ════════════════════════════════════════════════════════════
#  ROUTE — POST /users/check-email
#
#  Public endpoint used by the frontend to check whether an
#  email address already has a user profile in the database.
#  Returns `{ "exists": true }` when a user row is present.
#════════════════════════════════════════════════════════════


@router.post("/check-email")
def check_email(payload: dict):
    email = (payload or {}).get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Missing email in request body")

    result = supabase.table("users").select("id").eq("email", email).limit(1).execute()
    exists = bool(result and result.data)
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

    return result.data or []


# ════════════════════════════════════════════════════════════
#  ROUTE 2 — GET /users/me
#
#  Frontend calls this on every app load and profile page.
#  Returns the full user profile from your users table.
#  The JWT token tells us exactly WHO is asking.
# ════════════════════════════════════════════════════════════

@router.get("/me", response_model=UserProfile)
def get_my_profile(current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]

    result = supabase.table("users") \
        .select("*") \
        .eq("id", user_id) \
        .single() \
        .execute()
    # .single() → expects exactly 1 row back (not a list)
    # If 0 rows found → Supabase raises an error

    if not result.data:
        raise HTTPException(
            status_code=404,
            detail="User not found. Try calling POST /users/sync first."
        )

    return result.data


# ════════════════════════════════════════════════════════════
#  ROUTE 3 — PUT /users/me
#
#  Lets a user update their own profile.
#  Only the fields that are actually sent will be updated.
#  Other fields stay untouched in the database.
# ════════════════════════════════════════════════════════════

@router.put("/me", response_model=UserProfile)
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

    result = supabase.table("users") \
        .update(update_data) \
        .eq("id", user_id) \
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="User not found.")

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