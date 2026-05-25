import os
import requests
from dotenv import load_dotenv

load_dotenv()
supabase_url = os.getenv('SUPABASE_URL').rstrip('/')
anon = os.getenv('SUPABASE_ANON_KEY')
leader_email = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
leader_pw = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
project_id = os.getenv('TEST_PROJECT_ID', 'eb281f1c-0cfb-4252-ae65-22fb0f3c8666')
target_user_id = os.getenv('TEST_USER_ID', 'fa08cb07-2d41-462d-b2f2-98811c9b87d1')

resp = requests.post(
    f"{supabase_url}/auth/v1/token?grant_type=password",
    json={'email': leader_email, 'password': leader_pw},
    headers={'apikey': anon, 'Content-Type': 'application/json'},
)
resp.raise_for_status()
token = resp.json()['access_token']
headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}

for label, method, url, payload in [
    ('requester', 'get', f'http://localhost:8000/api/projects/{project_id}', None),
    ('add_member', 'post', f'http://localhost:8000/api/projects/{project_id}/members/add', {'user_id': target_user_id}),
]:
    try:
        if method == 'get':
            r = requests.get(url, headers=headers)
        else:
            r = requests.post(url, json=payload, headers=headers)
        print(label, 'status', r.status_code)
        print(r.text)
    except Exception as e:
        print(label, 'EXC', repr(e))
