import os
import sys
import json
import requests
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import supabase

DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_PASSWORD = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    print('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing in environment')
    sys.exit(1)

try:
    res = supabase.auth.admin.list_users()
    users = getattr(res, 'data', None) or res
    target = None
    for u in users:
        email = getattr(u, 'email', None) or (u.get('email') if isinstance(u, dict) else None)
        if email == DEV_EMAIL:
            target = u
            break
    if not target:
        print('Auth user for', DEV_EMAIL, 'not found')
        sys.exit(1)
    user_id = getattr(target, 'id', None) or (target.get('id') if isinstance(target, dict) else None)
    print('Found auth user id:', user_id)

    admin_url = SUPABASE_URL.rstrip('/') + f"/auth/v1/admin/users/{user_id}"
    headers = {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': f'Bearer {SUPABASE_SERVICE_ROLE_KEY}',
        'Content-Type': 'application/json'
    }
    body = {'password': DEV_PASSWORD}
    print('Patching', admin_url)
    r = requests.put(admin_url, headers=headers, data=json.dumps(body))
    print('Status:', r.status_code)
    try:
        print('Response:', r.json())
    except Exception:
        print('Response text:', r.text)
    if r.status_code in (200, 204):
        print('Password set successfully for', DEV_EMAIL)
    else:
        print('Failed to set password; check service role key and network')
except Exception as e:
    print('Error during admin password set:', e)
