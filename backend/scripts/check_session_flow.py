import os
import sys
import json
import requests
from dotenv import load_dotenv

load_dotenv()
SUPABASE_URL = os.getenv('SUPABASE_URL')
ANON_KEY = os.getenv('SUPABASE_ANON_KEY')
DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_PASSWORD = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
API_BASE = os.getenv('VITE_API_URL', 'http://localhost:8000')

if not SUPABASE_URL or not ANON_KEY:
    print('Missing SUPABASE_URL or ANON_KEY in environment')
    sys.exit(1)

# Get token
token_url = SUPABASE_URL.rstrip('/') + '/auth/v1/token?grant_type=password'
headers = {'apikey': ANON_KEY, 'Content-Type': 'application/json'}
resp = requests.post(token_url, json={'email': DEV_EMAIL, 'password': DEV_PASSWORD}, headers=headers)
print('token status', resp.status_code)
try:
    token_json = resp.json()
    print(json.dumps(token_json, indent=2))
except Exception:
    print('token parse failed')
    print(resp.text)
    sys.exit(1)

access_token = token_json.get('access_token')
if not access_token:
    print('no access token')
    sys.exit(1)

# Call sync endpoint
sync_url = API_BASE.rstrip('/') + '/api/users/sync'
print('\nPOST', sync_url)
sync_res = requests.post(sync_url, headers={'Authorization': f'Bearer {access_token}', 'Content-Type': 'application/json'})
print('sync status', sync_res.status_code)
try:
    print(sync_res.text)
except Exception:
    pass

# Call me endpoint
me_url = API_BASE.rstrip('/') + '/api/users/me'
print('\nGET', me_url)
me_res = requests.get(me_url, headers={'Authorization': f'Bearer {access_token}'})
print('me status', me_res.status_code)
try:
    print(me_res.text)
except Exception:
    pass
