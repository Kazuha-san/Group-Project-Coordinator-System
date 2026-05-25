import os
import sys
import uuid
from datetime import datetime
import requests
from dotenv import load_dotenv

load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import db

SUPABASE_URL = os.getenv('SUPABASE_URL').rstrip('/')
SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY')
DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_PASSWORD = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
DEV2_EMAIL = os.getenv('DEV2_USER_EMAIL', 'dev2@nexus.local')
DEV2_PASSWORD = os.getenv('DEV2_USER_PASSWORD', 'Dev2Pass123!')


def auth_token(email, password):
    resp = requests.post(
        f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
        json={'email': email, 'password': password},
        headers={'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json'},
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()['access_token']


def main():
    project_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat() + 'Z'

    project = {
        'id': project_id,
        'name': 'Demo Project 2',
        'description': 'A live project for testing leader/member dashboards and invite flow.',
        'leader_id': None,
        'github_repo_url': '',
        'deadline': None,
        'created_at': now,
    }

    # Create the project owned by dev1
    dev1_res = db.table('users').select('id').eq('email', DEV_EMAIL).limit(1).execute()
    dev1 = (dev1_res.data or [None])[0]
    if not dev1:
        raise RuntimeError('dev1 user not found in public.users')
    leader_id = dev1['id']
    project['leader_id'] = leader_id

    print('Creating project', project_id)
    db.table('projects').insert(project).execute()
    db.table('project_members').insert({'project_id': project_id, 'user_id': leader_id, 'role': 'leader'}).execute()

    # Invite dev2 through the real API path
    token = auth_token(DEV_EMAIL, DEV_PASSWORD)
    invite = requests.post(
        f'http://localhost:8000/api/projects/{project_id}/members/add',
        json={'user_id': (db.table('users').select('id').eq('email', DEV2_EMAIL).limit(1).execute().data or [None])[0]['id']},
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
        timeout=15,
    )
    print('invite status', invite.status_code)
    print(invite.text)
    print('project_id', project_id)


if __name__ == '__main__':
    main()
