import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import supabase

DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_NAME = os.getenv('DEV_USER_NAME', 'Developer')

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
    else:
        user_id = getattr(target, 'id', None) or (target.get('id') if isinstance(target, dict) else None)
        print('Found auth user id:', user_id)
        # Remove any existing conflicting profile rows for this email first
        try:
            delres = supabase.table('users').delete().eq('email', DEV_EMAIL).execute()
            print('Deleted existing profile rows for email:', getattr(delres, 'status_code', str(delres)))
        except Exception as e:
            print('Warning: could not delete existing profile rows:', e)

        profile = {'id': user_id, 'email': DEV_EMAIL, 'name': DEV_NAME, 'avatar_url': None}
        upsert = supabase.table('users').upsert(profile).execute()
        print('Upserted profile status:', getattr(upsert, 'status_code', str(upsert)))
except Exception as e:
    print('Failed to link auth user to profile:', e)
