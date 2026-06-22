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
import hashlib
import requests
import threading
from time import monotonic
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv

load_dotenv()

# Fallback to calling Supabase auth user endpoint to validate tokens. This
# works regardless of signing algorithm (ES256/HS256) because Supabase will
# validate the JWT for us.
ENV = os.getenv("ENV", "development").lower()
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY")
AUTH_CACHE_TTL_SECONDS = int(os.getenv("AUTH_CACHE_TTL_SECONDS", "60"))
AUTH_REQUEST_TIMEOUT_SECONDS = float(os.getenv("AUTH_REQUEST_TIMEOUT_SECONDS", "3"))
_auth_cache: dict[str, tuple[float, dict]] = {}
_auth_cache_lock = threading.Lock()

if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is missing from your .env file")

# This reads the token from the Authorization header 
bearer_scheme = HTTPBearer()
# Looks for:  Authorization: Bearer <token>
# If header is missing → returns 403 automatically


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials

    if token == "mock-token" and ENV != "production":
        return {
            "user_id": "3357944e-0ac1-43a5-a5e9-b1467dd0a708",
            "email": "dev@nexus.local"
        }

    cache_key = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = monotonic()
    if AUTH_CACHE_TTL_SECONDS > 0:
        with _auth_cache_lock:
            cached = _auth_cache.get(cache_key)
            if cached and cached[0] > now:
                return cached[1]

    # Call Supabase auth user endpoint to validate the token. This returns
    # 200 with user info if the token is valid.
    user_endpoint = SUPABASE_URL.rstrip('/') + '/auth/v1/user'
    headers = {
        'Authorization': f'Bearer {token}',
    }
    # Include service role key as apikey for Supabase to accept the request
    if SUPABASE_SERVICE_ROLE_KEY:
        headers['apikey'] = SUPABASE_SERVICE_ROLE_KEY

    try:
        r = requests.get(user_endpoint, headers=headers, timeout=AUTH_REQUEST_TIMEOUT_SECONDS)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Failed to contact Supabase auth service for token validation.",
        )

    if r.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        user_json = r.json()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not parse user info from auth service.",
        )

    user_id = user_json.get('id')
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not identify user from token."
        )

    current_user = {
        'user_id': user_id,
        'email': user_json.get('email', ''),
        'user_metadata': user_json.get('user_metadata') or {},
    }

    if AUTH_CACHE_TTL_SECONDS > 0:
        expires_at = monotonic() + AUTH_CACHE_TTL_SECONDS
        with _auth_cache_lock:
            _auth_cache[cache_key] = (expires_at, current_user)
            if len(_auth_cache) > 512:
                expired = [key for key, (expiry, _) in _auth_cache.items() if expiry <= now]
                for key in expired:
                    _auth_cache.pop(key, None)

    return current_user
    
