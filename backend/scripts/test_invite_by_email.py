import os
import requests
from dotenv import load_dotenv

load_dotenv()
supabase_url = os.getenv('SUPABASE_URL').rstrip('/')
anon = os.getenv('SUPABASE_ANON_KEY')
leader_email = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
leader_pw = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
project_id = os.getenv('TEST_PROJECT_ID', '0435c0be-8707-4f8a-b43c-e75086a8a2c2')
invite_email = os.getenv('INVITE_EMAIL', 'dev3@nexus.local')

resp = requests.post(
    f"{supabase_url}/auth/v1/token?grant_type=password",
    json={'email': leader_email, 'password': leader_pw},
    headers={'apikey': anon, 'Content-Type': 'application/json'},
)
resp.raise_for_status()
token = resp.json()['access_token']

r = requests.post(
    f'http://localhost:8000/api/projects/{project_id}/members/add',
    json={'email': invite_email},
    headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
)
print('status', r.status_code)
print(r.text)
