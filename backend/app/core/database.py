"""
database.py — FastAPI dependency for async Supabase client

This module provides a centralized `get_db` dependency that all route handlers
should use to get access to the async Supabase client.
"""

from fastapi import Depends, Request


def get_db(request: Request):
    """FastAPI dependency that returns the async Supabase client from app state."""
    return request.app.state.db


# Re-export db for backwards compatibility with core modules
# This should be set by lifespan in main.py
from app.core.supabase import set_supabase_client, get_supabase_client
