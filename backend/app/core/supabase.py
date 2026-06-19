# ============================================================
#  supabase.py — Connects your backend to Supabase (ASYNC)
# ============================================================
#
#  WHAT IS THIS FILE?
#  This file creates ONE async connection to your Supabase database.
#  Every other file in your project will import 'supabase' or 'db'
#
#  HOW TO USE IN OTHER FILES:
#      from app.core.supabase import db
#      result = await db.table("tasks").select("*").execute()


# Imports 
import os
import logging
import httpx
from supabase import acreate_client, AsyncClient
from dotenv import load_dotenv

# Load .env file so we can read the secret keys
load_dotenv()

# Read your keys from .env file
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY")

# Safety check
if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is missing from your .env file")

if not SUPABASE_SERVICE_ROLE_KEY:
    raise ValueError("SUPABASE_SERVICE_ROLE_KEY or SUPABASE_KEY is missing from your environment")

# Module-level client references - set at runtime by lifespan in main.py
# Type is AsyncClient but starts as None
supabase: AsyncClient | None = None
db: AsyncClient | None = None

logger = logging.getLogger(__name__)


async def init_supabase() -> AsyncClient:
    """Create and return an async Supabase client."""
    return await acreate_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


def set_supabase_client(client: AsyncClient) -> None:
    """Set the supabase client from lifespan."""
    global supabase, db
    supabase = client
    db = client
    logger.info("Supabase async client initialized")


def get_supabase_client() -> AsyncClient:
    """Get the current supabase client (for modules that need it)."""
    if supabase is None:
        raise RuntimeError("Supabase client not initialized. Call set_supabase_client() first.")
    return supabase



