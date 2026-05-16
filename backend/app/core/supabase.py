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
from supabase import create_client, Client
from dotenv import load_dotenv

# Load .env file so we can read the secret keys
load_dotenv()
#  Read your keys from .env file
SUPABASE_URL = os.getenv("SUPABASE_URL")
# print("SUPABASE_URL:", repr(SUPABASE_URL))

SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
# print("SUPABASE_SERVICE_ROLE_KEY:", repr(SUPABASE_SERVICE_ROLE_KEY))
# Safety Check 
if not SUPABASE_URL:
    raise ValueError("❌ SUPABASE_URL is missing from your .env file!")

if not SUPABASE_SERVICE_ROLE_KEY:
    raise ValueError("❌ SUPABASE_SERVICE_ROLE_KEY is missing from your .env file!")
#  Create the Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
# This line creates the actual connection to your database
# 'supabase' is now a client object you can use to:
#   - supabase.table("users").select("*")     → read data
#   - supabase.table("tasks").insert({...})   → add data
#   - supabase.table("tasks").update({...})   → edit data
#   - supabase.table("tasks").delete()        → remove data
print("✅ Supabase connected successfully!")


