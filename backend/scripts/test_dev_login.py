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

if not SUPABASE_URL:
    print('SUPABASE_URL missing')
    sys.exit(1)

token_url = SUPABASE_URL.rstrip('/') + '/auth/v1/token?grant_type=password'
headers = {'apikey': ANON_KEY, 'Content-Type': 'application/json'}

payload = {
    'grant_type': 'password',
    'email': DEV_EMAIL,
    'password': DEV_PASSWORD,
}

r = requests.post(token_url, json=payload, headers=headers)
print('Status:', r.status_code)
try:
    print('Response:', r.json())
except Exception:
    print('Response text:', r.text)
