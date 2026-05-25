import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import supabase

DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_PASSWORD = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')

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
        # Try update_user via admin API
        try:
            print('Attempting admin update_user with dict arg...')
            upd = supabase.auth.admin.update_user(user_id, {'password': DEV_PASSWORD})
            print('Result:', getattr(upd, 'data', upd))
        except Exception as e:
            try:
                print('Attempting admin update_user with kwargs...')
                upd = supabase.auth.admin.update_user(user_id=user_id, password=DEV_PASSWORD)
                print('Result:', getattr(upd, 'data', upd))
            except Exception as e2:
                print('Failed to update password via admin API:', e, e2)
except Exception as e:
    print('Failed to list users or update password:', e)
