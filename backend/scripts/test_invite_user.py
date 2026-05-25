import os
import requests
from dotenv import load_dotenv

load_dotenv()
url = os.getenv('SUPABASE_URL').rstrip('/')
anon = os.getenv('SUPABASE_ANON_KEY')
email = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
pw = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
project_id = os.getenv('TEST_PROJECT_ID', 'eb281f1c-0cfb-4252-ae65-22fb0f3c8666')
target_user_id = os.getenv('TEST_USER_ID', 'fa08cb07-2d41-462d-b2f2-98811c9b87d1')

resp = requests.post(
    f"{url}/auth/v1/token?grant_type=password",
    json={'email': email, 'password': pw},
    headers={'apikey': anon, 'Content-Type': 'application/json'},
)
resp.raise_for_status()
token = resp.json()['access_token']

r = requests.post(
    f'http://localhost:8000/api/projects/{project_id}/members/add',
    json={'user_id': target_user_id},
    headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
)
print('status', r.status_code)
print(r.text)
