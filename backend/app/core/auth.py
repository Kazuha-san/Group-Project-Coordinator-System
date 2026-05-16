# ============================================================
#  auth.py — Checks if the user is logged in
# ============================================================
#
#  WHAT IS THIS FILE?
#  When a user logs in on the React frontend, Supabase gives
#  them a JWT token — like a digital ID card.
#
#  Every time the frontend calls your FastAPI backend, it
#  sends this token in the request header:
#      Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
#
#  This file:
#  1. Reads that token from the request header
#  2. Checks if it is real and not expired
#  3. Extracts the user's ID from inside the token
#  4. Passes the user's ID to your route function
#
#  Token fake/expired  →  request is blocked (401 error)
#  Token valid         →  route runs, you get the user's ID
#
#  HOW TO USE IN ANY ROUTE:
#      from auth import get_current_user
#
#      @app.get("/something")
#      def my_route(current_user = Depends(get_current_user)):
#          user_id = current_user["user_id"]
# ============================================================

import os
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from dotenv import load_dotenv

load_dotenv()

# ── Read the JWT secret from .env ───────────────────────────
JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")

if not JWT_SECRET:
    raise ValueError(
        "❌ SUPABASE_JWT_SECRET is missing from your .env file!\n"
        "Go to: Supabase Dashboard → Settings → API → JWT Settings"
    )

# ── This reads the token from the Authorization header ──────
bearer_scheme = HTTPBearer()
# Looks for:  Authorization: Bearer <token>
# If header is missing → returns 403 automatically


# ── Main function: verifies the token ───────────────────────
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials
    # The long string after "Bearer "

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=["HS256"],     # algorithm Supabase uses
            audience="authenticated"  # required by Supabase
        )
        # If valid, payload contains:
        # { "sub": "user-uuid", "email": "user@gmail.com", ... }

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user_id = payload.get("sub")
    # "sub" = subject = the user's UUID in Supabase

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not identify user from token."
        )

    return {
        "user_id": user_id,
        "email": payload.get("email", "")
    }
    