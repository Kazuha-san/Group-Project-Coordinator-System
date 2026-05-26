import os
import sys
import uuid

# Ensure backend package root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.core.supabase import supabase

DEV_EMAIL = os.getenv('DEV_USER_EMAIL', 'dev@nexus.local')
DEV_PASSWORD = os.getenv('DEV_USER_PASSWORD', 'DevPass123!')
DEV_NAME = os.getenv('DEV_USER_NAME', 'Developer')


def main():
    print('Creating developer user for:', DEV_EMAIL)

    try:
        # Try to create auth user via admin API (requires service role key)
        print('Attempting to create auth user via admin API...')
        try:
            user_res = supabase.auth.admin.create_user({
                'email': DEV_EMAIL,
                'password': DEV_PASSWORD,
                'email_confirm': True,
            })
        except Exception as e:
            # Some versions of supabase-py return an object with method call pattern
            try:
                user_res = supabase.auth.admin.create_user(email=DEV_EMAIL, password=DEV_PASSWORD, email_confirm=True)
            except Exception as e2:
                print('Admin create_user call failed:', e)
                print('Second attempt failed:', e2)
                user_res = None

        user_id = None
        if user_res:
            # supabase-py may return a dict-like or object with 'data' attribute
            try:
                data = getattr(user_res, 'data', None) or user_res
                if isinstance(data, dict) and 'user' in data:
                    user_id = data['user'].get('id')
                elif isinstance(data, dict) and 'id' in data:
                    user_id = data.get('id')
                elif isinstance(data, list) and len(data) and isinstance(data[0], dict) and 'id' in data[0]:
                    user_id = data[0]['id']
            except Exception:
                user_id = None

        # If we couldn't create or parse auth user, try to find existing user in auth via list_users
        if not user_id:
            print('Falling back to searching existing auth users by email...')
            try:
                list_res = supabase.auth.admin.list_users()
                users = getattr(list_res, 'data', []) or list_res
                for u in users:
                    if u.get('email') == DEV_EMAIL:
                        user_id = u.get('id')
                        break
            except Exception as e:
                print('Could not list users via admin API:', e)

        # If still no user_id, try to create a local UUID and upsert a profile only (auth user not created)
        if not user_id:
            print('Unable to create/find auth user. Creating profile-only dev user (won\'t authenticate).')
            user_id = str(uuid.UUID(int=0))

        # Ensure profile exists in public.users
        print('Upserting profile row in public.users for id:', user_id)
        profile = {
            'id': user_id,
            'email': DEV_EMAIL,
            'name': DEV_NAME,
            'avatar_url': None,
        }
        upsert_res = supabase.table('users').upsert(profile).execute()
        print('Profile upsert result:', getattr(upsert_res, 'status_code', str(upsert_res)))

        print('\nDeveloper account created or ensured:')
        print('  email:', DEV_EMAIL)
        print('  password:', DEV_PASSWORD)
        print('  profile id:', user_id)
        print('\nIf you need a true Supabase Auth user, create one in the Supabase console or ensure your service role supports admin.create_user().')

    except Exception as e:
        print('Failed to create dev user:', e)


if __name__ == '__main__':
    main()
