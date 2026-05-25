import os
import sys

# Ensure backend package root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.core.supabase import supabase

# List of tables in dependency-safe order to delete from
TABLES = [
    'conflict_messages',
    'conflict_log',
    'ai_outputs',
    'conflicts',
    'tasks',
    'project_members',
    'projects',
    'notifications',
    'users'
]

def count(table):
    try:
        res = supabase.table(table).select('id', count='exact').limit(1).execute()
        if res and getattr(res, 'count', None) is not None:
            return res.count
    except Exception:
        try:
            # fallback to selecting any column
            data = supabase.table(table).select('*').limit(200).execute()
            return len(data.data) if data and data.data else 0
        except Exception:
            return None

if __name__ == '__main__':
    print('Starting DB cleanup. This will DELETE ALL ROWS from the selected tables.')
    for t in TABLES:
        c = count(t)
        print(f'Table {t}: approx {c} rows')

    # Fetch project ids to delete dependent rows by project
    proj_res = supabase.table('projects').select('id').execute()
    project_ids = [r['id'] for r in (proj_res.data or [])]
    print('Found project ids:', project_ids)

    # Delete dependent rows linked to projects
    dependent_by_project = ['ai_outputs', 'conflicts', 'tasks', 'project_members', 'conflict_messages', 'conflict_log']
    for table in dependent_by_project:
        try:
            if project_ids:
                print(f'Deleting rows in {table} for projects...')
                res = supabase.table(table).delete().in_('project_id', project_ids).execute()
                print(' ->', getattr(res, 'status_code', str(res)))
            else:
                print(f'No projects found — attempting to truncate {table} via wide delete')
                res = supabase.table(table).delete().execute()
                print(' ->', getattr(res, 'status_code', str(res)))
        except Exception as e:
            print('Failed to delete from', table, 'error:', e)

    # Delete projects
    try:
        if project_ids:
            print('Deleting projects...')
            res = supabase.table('projects').delete().in_('id', project_ids).execute()
            print(' ->', getattr(res, 'status_code', str(res)))
    except Exception as e:
        print('Failed to delete projects:', e)

    # Delete notifications if present
    try:
        print('Attempting to delete notifications...')
        res = supabase.table('notifications').delete().execute()
        print(' ->', getattr(res, 'status_code', str(res)))
    except Exception as e:
        print('Notifications table delete failed (may not exist):', e)

    # Delete user rows (public.users)
    try:
        users_res = supabase.table('users').select('id').execute()
        user_ids = [r['id'] for r in (users_res.data or [])]
        print('Found user ids:', user_ids)
        if user_ids:
            # delete in batches to avoid large requests
            for i in range(0, len(user_ids), 50):
                batch = user_ids[i:i+50]
                res = supabase.table('users').delete().in_('id', batch).execute()
                print('Deleted batch ->', getattr(res, 'status_code', str(res)))
    except Exception as e:
        print('Failed to delete users:', e)

    print('Done. Verify in Supabase console if needed.')
