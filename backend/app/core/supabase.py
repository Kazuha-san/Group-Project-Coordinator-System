# ============================================================
#  supabase.py — Connects your backend to Supabase
# ============================================================
#
#  WHAT IS THIS FILE?
#  This file creates ONE connection to your Supabase database.
#  Every other file in your project will import 'supabase'

#
#  HOW TO USE IN OTHER FILES:
#      from database import supabase
#      result = supabase.table("tasks").select("*").execute()


# Imports 
import os
import logging
import httpx
from supabase import create_client, Client
from supabase.lib.client_options import SyncClientOptions
from dotenv import load_dotenv

# Load .env file so we can read the secret keys
load_dotenv()
#  Read your keys from .env file
SUPABASE_URL = os.getenv("SUPABASE_URL")
# print("SUPABASE_URL:", repr(SUPABASE_URL))

SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY")
# Safety check
if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is missing from your .env file")

if not SUPABASE_SERVICE_ROLE_KEY:
    raise ValueError("SUPABASE_SERVICE_ROLE_KEY or SUPABASE_KEY is missing from your environment")

# Use an HTTPX client with HTTP/2 disabled to avoid intermittent RemoteProtocolError disconnects.
# Supabase Python uses httpx under the hood for PostgREST calls.
http_client = httpx.Client(http2=False, timeout=httpx.Timeout(120.0, connect=5.0))
client_options = SyncClientOptions(
    httpx_client=http_client,
    postgrest_client_timeout=120,
)

# Create the Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, options=client_options)

# Provide a compatibility alias used across the codebase
# Some modules import `db` while others import `supabase`.

db = supabase

# 'supabase' / 'db' can now be used to access the database client, for example:
#   supabase.table("users").select("*").execute()
logger = logging.getLogger(__name__)
logger.info("Supabase client initialized")



