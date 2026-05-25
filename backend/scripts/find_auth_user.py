import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import supabase
DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')

try:
    res = supabase.auth.admin.list_users()
    users = getattr(res, 'data', None) or res
    print('Total users fetched:', len(users) if users else 0)
    for u in users:
        # print available attributes
        try:
            print('---')
            print('id:', getattr(u, 'id', None) or u.get('id'))
            print('email:', getattr(u, 'email', None) or u.get('email'))
            if (getattr(u, 'email', None) or u.get('email')) == DEV_EMAIL:
                print('Found dev user:')
                print(u)
                break
        except Exception as e:
            print('Err printing user:', e)
except Exception as e:
    print('Failed to list users via admin API:', e)
