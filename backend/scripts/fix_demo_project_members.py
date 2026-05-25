import os
import sys
from dotenv import load_dotenv
load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import db

project_id = os.getenv('TEST_PROJECT_ID', 'eb281f1c-0cfb-4252-ae65-22fb0f3c8666')
leader_id = os.getenv('DEV_USER_ID', 'aed411fc-2fa5-4e82-b87f-f6179cf3e586')
member_id = os.getenv('DEV2_USER_ID', 'fa08cb07-2d41-462d-b2f2-98811c9b87d1')

rows = [
    {'project_id': project_id, 'user_id': leader_id, 'role': 'leader'},
    {'project_id': project_id, 'user_id': member_id, 'role': 'member'},
]

for row in rows:
    try:
        res = db.table('project_members').upsert(row).execute()
        print('upsert', row['user_id'], getattr(res, 'data', res))
    except Exception as e:
        print('error', row['user_id'], repr(e))
