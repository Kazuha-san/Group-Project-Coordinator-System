import os
import sys
from dotenv import load_dotenv
load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import db

project_id = os.getenv('TEST_PROJECT_ID', '0435c0be-8707-4f8a-b43c-e75086a8a2c2')
res = db.table('project_members').select('role, joined_at, users(id, name, email, avatar_url, github_username)').eq('project_id', project_id).execute()
print(res.data)
