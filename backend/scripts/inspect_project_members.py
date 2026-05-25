import os
import sys
from dotenv import load_dotenv
load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import db

project_id = os.getenv('TEST_PROJECT_ID', 'eb281f1c-0cfb-4252-ae65-22fb0f3c8666')
res = db.table('project_members').select('project_id, user_id, role').eq('project_id', project_id).execute()
print(res.data)
