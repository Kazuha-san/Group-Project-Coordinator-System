import os
import sys
import uuid
from datetime import datetime
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.supabase import supabase

# Config
DEV_USER_ID = os.getenv('DEV_USER_ID', 'aed411fc-2fa5-4e82-b87f-f6179cf3e586')
PROJECT_NAME = os.getenv('SAMPLE_PROJECT_NAME', 'Demo Project')
PROJECT_DESC = os.getenv('SAMPLE_PROJECT_DESC', 'A sample project created for testing member dashboards.')


def main():
    project_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat() + 'Z'

    project = {
        'id': project_id,
        'name': PROJECT_NAME,
        'description': PROJECT_DESC,
        'leader_id': DEV_USER_ID,
        'github_repo_url': '',
        'deadline': None,
        'created_at': now,
    }

    print('Inserting project:', project_id)
    try:
        res = supabase.table('projects').insert(project).execute()
        print('Project insert result:', getattr(res, 'status_code', str(res)))
    except Exception as e:
        print('Project insert failed:', e)

    # Add project_members entry
    member = {
        'project_id': project_id,
        'user_id': DEV_USER_ID,
        'role': 'leader',
        'joined_at': now,
    }
    print('Adding project member for dev user:', DEV_USER_ID)
    try:
        res2 = supabase.table('project_members').insert(member).execute()
        print('Project member insert result:', getattr(res2, 'status_code', str(res2)))
    except Exception as e:
        print('Project member insert failed:', e)

    print('\nDone. Project ID:', project_id)

if __name__ == '__main__':
    main()
