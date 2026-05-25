import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()
supabase_url = os.getenv('SUPABASE_URL')
anon = os.getenv('SUPABASE_ANON_KEY')
email = os.getenv('DEV_USER_EMAIL', 'dev2@nexus.local')
password = os.getenv('DEV_USER_PASSWORD', 'Dev2Pass123!')

resp = requests.post(
    supabase_url.rstrip('/') + '/auth/v1/token?grant_type=password',
    json={'email': email, 'password': password},
    headers={'apikey': anon, 'Content-Type': 'application/json'},
)
resp.raise_for_status()
token = resp.json()['access_token']

search = requests.get(
    'http://localhost:8000/api/users/search?query=dev2',
    headers={'Authorization': f'Bearer {token}'},
)
print(search.status_code)
print(search.text)
