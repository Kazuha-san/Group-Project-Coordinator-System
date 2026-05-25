import os
import sys
from dotenv import load_dotenv
load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import db

project_id = os.getenv('TEST_PROJECT_ID', 'eb281f1c-0cfb-4252-ae65-22fb0f3c8666')
leader_id = os.getenv('DEV_USER_ID', 'aed411fc-2fa5-4e82-b87f-f6179cf3e586')

queries = [
    ('project_members leader lookup', lambda: db.table('project_members').select('role').eq('project_id', project_id).eq('user_id', leader_id).maybe_single().execute()),
    ('project fetch', lambda: db.table('projects').select('*, project_members(role, joined_at, users(id, name, email, avatar_url, github_username))').eq('id', project_id).maybe_single().execute()),
    ('member list', lambda: db.table('project_members').select('role, joined_at, users(id, name, email, avatar_url, github_username)').eq('project_id', project_id).execute()),
]

for label, fn in queries:
    try:
        res = fn()
        print(label, 'OK')
        print('data:', res.data)
    except Exception as e:
        print(label, 'EXC', repr(e))
