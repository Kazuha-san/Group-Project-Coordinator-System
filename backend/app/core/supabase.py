"""
supabase.py — Shared Supabase client
Use the service key (not anon key) on the backend — it bypasses Row Level Security
which is what you want for server-side agent operations.

Usage:
    from app.core.supabase import db

    data = db.table("tasks").select("*").eq("project_id", project_id).execute()
"""

import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

db: Client = create_client(
    supabase_url=os.environ["SUPABASE_URL"],
    supabase_key=os.environ["SUPABASE_SERVICE_KEY"],  # Service key for backend
)
