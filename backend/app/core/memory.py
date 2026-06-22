import asyncio
from datetime import datetime, timezone
import logging
from typing import Dict, List, Any
from app.core.db_utils import maybe_single_data


async def _get_db():
    """Get an async Supabase client for use in scheduled jobs."""
    from dotenv import load_dotenv
    load_dotenv()
    from supabase import acreate_client
    from app.core.supabase import SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
    return await acreate_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

logger = logging.getLogger(__name__)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _calculate_health(completion_rate: float, expected_rate: float, overdue_count: int) -> str:
    if overdue_count > 3 or (expected_rate - completion_rate) > 20:
        return "critical"
    if overdue_count > 0 or (expected_rate - completion_rate) > 10:
        return "at_risk"
    if (expected_rate - completion_rate) > 5:
        return "behind"
    return "on_track"


def _calculate_expected_rate(project: dict) -> float:
    try:
        created = datetime.fromisoformat(str(project.get("created_at")).replace("Z", "+00:00"))
        deadline = datetime.fromisoformat(str(project.get("deadline")).replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        
        if not created.tzinfo:
            created = created.replace(tzinfo=timezone.utc)
        if not deadline.tzinfo:
            deadline = deadline.replace(tzinfo=timezone.utc)

        total_days = (deadline - created).days
        if total_days <= 0:
            return 100.0
        
        elapsed = (now - created).days
        if elapsed < 0:
            return 0.0
        if elapsed >= total_days:
            return 100.0
            
        return (elapsed / total_days) * 100.0
    except (ValueError, TypeError):
        return 0.0


async def get_project_memory(project_id: str) -> dict:
    """
    Main function called by every agent before doing anything.
    Returns the full merged context — realtime + periodic combined.
    Creates an empty memory row if one doesn't exist yet.
    Never raises exceptions — returns empty dict on failure.
    """
    try:
        db_client = await _get_db()
        result = await db_client.table('project_memory')\
            .select('*')\
            .eq('project_id', project_id)\
            .maybe_single()\
            .execute()
        
        if not result.data:
            # First time — initialize empty memory for this project
            await initialize_project_memory(project_id)
            return {}
        
        # Merge realtime and periodic into one context object for agents
        return {
            "realtime": result.data.get('realtime_context', {}),
            "periodic": result.data.get('periodic_context', {}),
            "realtime_updated_at": result.data.get('realtime_updated_at'),
            "periodic_updated_at": result.data.get('periodic_updated_at')
        }
    except Exception as e:
        logger.warning(f"Failed to fetch project memory for {project_id}: {e}")
        return {}


async def initialize_project_memory(project_id: str) -> None:
    """
    Called when a project is first created.
    Creates an empty memory row and immediately runs first build.
    """
    try:
        db_client = await _get_db()
        await db_client.table('project_memory').insert({
            'project_id': project_id,
            'realtime_context': {},
            'periodic_context': {}
        }).execute()
        
        # Immediately build first context from existing project data
        await rebuild_realtime_context(project_id)
    except Exception as e:
        logger.warning(f"Failed to initialize project memory for {project_id}: {e}")


async def rebuild_realtime_context(project_id: str) -> None:
    """
    Builds the full realtime context from scratch by querying
    current project state. Called on initialization and as fallback.
    """
    try:
        db_client = await _get_db()
        # Fetch everything needed
        project_res = await db_client.table('projects').select('*').eq('id', project_id).maybe_single().execute()
        project = maybe_single_data(project_res) or {}
        
        try:
            tasks_res = await db_client.table('tasks').select(
                'id, title, status, due_date, assigned_to, created_at, depends_on, users(name)'
            ).eq('project_id', project_id).execute()
        except Exception:
            tasks_res = await db_client.table('tasks').select(
                'id, title, status, due_date, assigned_to, created_at, users(name)'
            ).eq('project_id', project_id).execute()
        tasks = tasks_res.data or []
        
        members_res = await db_client.table('project_members').select('user_id, users(name)').eq('project_id', project_id).execute()
        members = members_res.data or []
        
        conflicts_res = await db_client.table('conflicts').select('*').eq('project_id', project_id).execute()
        conflicts = conflicts_res.data or []
        
        # Process tasks
        completed_tasks = [t for t in tasks if t.get('status') in ('done', 'completed')]
        in_progress_tasks = [t for t in tasks if t.get('status') == 'in_progress']
        todo_tasks = [t for t in tasks if t.get('status') not in ('done', 'completed', 'in_progress')]
        
        now = datetime.now(timezone.utc)
        overdue_tasks = []
        for t in tasks:
            due_str = t.get('due_date')
            status = t.get('status')
            if due_str and status not in ('done', 'completed'):
                try:
                    due = datetime.fromisoformat(due_str.replace("Z", "+00:00"))
                    if not due.tzinfo:
                        due = due.replace(tzinfo=timezone.utc)
                    if due < now:
                        overdue_tasks.append(t)
                except ValueError:
                    pass
                    
        total = len(tasks)
        completion_rate = (len(completed_tasks) / total * 100.0) if total > 0 else 0.0
        expected_rate = _calculate_expected_rate(project)
        health = _calculate_health(completion_rate, expected_rate, len(overdue_tasks))
        
        # Build task relationships (using depends_on)
        task_relationships = []
        for t in tasks:
            assignee_name = (t.get('users') or {}).get('name', 'Unknown')
            task_relationships.append({
                "task_id": t['id'],
                "title": t.get('title', ''),
                "status": t.get('status', ''),
                "assigned_to": assignee_name,
                "due_date": t.get('due_date'),
                "depends_on": t.get('depends_on') or []
            })
            
        # Recently completed
        recently_completed = sorted(completed_tasks, key=lambda x: x.get('created_at', ''), reverse=True)[:10]
        recently_completed_formatted = []
        for t in recently_completed:
            assignee_name = (t.get('users') or {}).get('name', 'Unknown')
            # Find what tasks are unlocked by this task (tasks that depend on this task)
            unlocks = [ot['id'] for ot in tasks if t['id'] in (ot.get('depends_on') or [])]
            recently_completed_formatted.append({
                "task_id": t['id'],
                "title": t.get('title', ''),
                "assigned_to": assignee_name,
                "completed_at": _utc_now_iso(), # Fallback if we don't track completion time specifically
                "unlocks": unlocks
            })
            
        # Currently blocked (in progress or todo, and missing dependency)
        blocked_tasks = []
        for t in in_progress_tasks + todo_tasks:
            deps = t.get('depends_on') or []
            if deps:
                # Check if all deps are done
                incomplete_deps = [dep_id for dep_id in deps if not any(ct['id'] == dep_id for ct in completed_tasks)]
                if incomplete_deps:
                    assignee_name = (t.get('users') or {}).get('name', 'Unknown')
                    blocked_tasks.append({
                        "task_id": t['id'],
                        "title": t.get('title', ''),
                        "blocked_reason": f"Depends on {len(incomplete_deps)} incomplete tasks",
                        "assigned_to": assignee_name
                    })
                    
        # Process members
        member_activity = []
        for m in members:
            u_id = m.get('user_id')
            u_name = (m.get('users') or {}).get('name', 'Unknown')
            u_tasks = [t for t in tasks if t.get('assigned_to') == u_id]
            u_done = [t for t in u_tasks if t.get('status') in ('done', 'completed')]
            u_overdue = [t for t in overdue_tasks if t.get('assigned_to') == u_id]
            u_load = len([t for t in u_tasks if t.get('status') == 'in_progress'])
            member_activity.append({
                "member_id": u_id,
                "name": u_name,
                "tasks_assigned": len(u_tasks),
                "tasks_done": len(u_done),
                "tasks_overdue": len(u_overdue),
                "current_load": u_load,
                "velocity": "normal", # Default
                "last_active": _utc_now_iso() # Placeholder
            })
            
        open_conflicts = [c for c in conflicts if c.get('status') != 'resolved']
        
        # Calculate days
        try:
            created = datetime.fromisoformat(str(project.get("created_at")).replace("Z", "+00:00"))
            deadline = datetime.fromisoformat(str(project.get("deadline")).replace("Z", "+00:00"))
            if not created.tzinfo:
                created = created.replace(tzinfo=timezone.utc)
            if not deadline.tzinfo:
                deadline = deadline.replace(tzinfo=timezone.utc)
            days_elapsed = (now - created).days
            days_remaining = (deadline - now).days
        except (ValueError, TypeError):
            days_elapsed = 0
            days_remaining = 0
            
        realtime_context = {
            "tasks": {
                "total": total,
                "completed": len(completed_tasks),
                "in_progress": len(in_progress_tasks),
                "todo": len(todo_tasks),
                "overdue": len(overdue_tasks),
                "completion_rate": completion_rate,
                "recently_completed": recently_completed_formatted,
                "currently_blocked": blocked_tasks,
                "task_relationships": task_relationships
            },
            "members": {
                "total": len(members),
                "activity": member_activity
            },
            "conflicts": {
                "open": len(open_conflicts),
                "resolved_recently": len(conflicts) - len(open_conflicts),
                "members_involved": list(set([c.get('raised_by') for c in open_conflicts] + [c.get('against') for c in open_conflicts if c.get('against')]))
            },
            "project": {
                "days_remaining": days_remaining,
                "days_elapsed": days_elapsed,
                "health": health,
                "last_event": "Project memory rebuilt",
                "last_event_at": _utc_now_iso()
            }
        }
        
        # Write to DB
        await db_client.table('project_memory')\
            .update({
                'realtime_context': realtime_context,
                'realtime_updated_at': _utc_now_iso()
            })\
            .eq('project_id', project_id)\
            .execute()
            
    except Exception as e:
        logger.warning(f"Failed to rebuild realtime context for {project_id}: {e}")


async def update_realtime_event(project_id: str, event: dict) -> None:
    """
    Called instantly when something important happens.
    Patches only the relevant part of realtime_context.
    Much faster than full rebuild — just updates what changed.
    
    event shape:
    {
        "type": "task_completed | task_assigned | task_status_changed | task_created |
                 conflict_raised | conflict_resolved | member_joined | member_left",
        "data": { ... event specific data ... },
        "triggered_by": "member name/email",
        "timestamp": "ISO timestamp"
    }
    """
    try:
        # Fetch current memory
        current = await get_project_memory(project_id)
        if not current:
            # Memory might not exist yet, fallback to rebuild
            await rebuild_realtime_context(project_id)
            return
            
        realtime = current.get('realtime', {})
        if not realtime:
            await rebuild_realtime_context(project_id)
            # Re-fetch after rebuild instead of returning — don't drop the event
            current = await get_project_memory(project_id)
            realtime = current.get('realtime', {})
            if not realtime:
                return  # rebuild also failed, nothing more we can do

        event_type = event.get('type')
        data = event.get('data', {})
        
        if event_type == 'task_completed':
            old_s = data.get('old_status', 'in_progress')
            if old_s == 'todo':
                realtime['tasks']['todo'] = max(0, realtime['tasks'].get('todo', 0) - 1)
            elif old_s == 'in_progress':
                realtime['tasks']['in_progress'] = max(0, realtime['tasks'].get('in_progress', 0) - 1)
            
            realtime['tasks']['completed'] = realtime['tasks'].get('completed', 0) + 1
            
            total = realtime['tasks'].get('total', 1)
            realtime['tasks']['completion_rate'] = (realtime['tasks']['completed'] / total) * 100.0 if total > 0 else 0.0
            
            # Find unlocks (from existing relationships)
            unlocks = []
            for t in realtime['tasks'].get('task_relationships', []):
                if data.get('task_id') in t.get('depends_on', []):
                    unlocks.append(t['task_id'])
                    
            if 'recently_completed' not in realtime['tasks']:
                realtime['tasks']['recently_completed'] = []
                
            realtime['tasks']['recently_completed'].insert(0, {
                'task_id': data.get('task_id'),
                'title': data.get('title'),
                'assigned_to': data.get('assigned_to'),
                'completed_at': event.get('timestamp', _utc_now_iso()),
                'unlocks': unlocks
            })
            realtime['tasks']['recently_completed'] = realtime['tasks']['recently_completed'][:10]
            
            realtime['project']['last_event'] = f"Task '{data.get('title')}' completed by {data.get('assigned_to')}"
            realtime['project']['last_event_at'] = event.get('timestamp')

        elif event_type == 'task_status_changed':
            old_s = data.get('old_status')
            new_s = data.get('new_status')
            
            if old_s == 'todo': realtime['tasks']['todo'] = max(0, realtime['tasks'].get('todo', 0) - 1)
            elif old_s == 'in_progress': realtime['tasks']['in_progress'] = max(0, realtime['tasks'].get('in_progress', 0) - 1)
            elif old_s in ('done', 'completed'): realtime['tasks']['completed'] = max(0, realtime['tasks'].get('completed', 0) - 1)
            
            if new_s == 'todo': realtime['tasks']['todo'] = realtime['tasks'].get('todo', 0) + 1
            elif new_s == 'in_progress': realtime['tasks']['in_progress'] = realtime['tasks'].get('in_progress', 0) + 1
            elif new_s in ('done', 'completed'): realtime['tasks']['completed'] = realtime['tasks'].get('completed', 0) + 1
            
            total = realtime['tasks'].get('total', 1)
            realtime['tasks']['completion_rate'] = (realtime['tasks']['completed'] / total) * 100.0 if total > 0 else 0.0
            
            realtime['project']['last_event'] = f"Task '{data.get('title')}' moved to {new_s}"
            realtime['project']['last_event_at'] = event.get('timestamp')
            
        elif event_type == 'task_created':
            realtime['tasks']['total'] = realtime['tasks'].get('total', 0) + 1
            realtime['tasks']['todo'] = realtime['tasks'].get('todo', 0) + 1
            total = realtime['tasks']['total']
            realtime['tasks']['completion_rate'] = (realtime['tasks'].get('completed', 0) / total) * 100.0 if total > 0 else 0.0
            realtime['project']['last_event'] = f"New task '{data.get('title')}' created"
            realtime['project']['last_event_at'] = event.get('timestamp')

        elif event_type == 'conflict_raised':
            realtime['conflicts']['open'] = realtime['conflicts'].get('open', 0) + 1
            if 'members_involved' not in realtime['conflicts']:
                realtime['conflicts']['members_involved'] = []
            if data.get('against') and data.get('against') not in realtime['conflicts']['members_involved']:
                realtime['conflicts']['members_involved'].append(data.get('against'))
                
            realtime['project']['last_event'] = f"Conflict raised by {event.get('triggered_by')}"
            realtime['project']['last_event_at'] = event.get('timestamp')

        elif event_type == 'conflict_resolved':
            realtime['conflicts']['open'] = max(0, realtime['conflicts'].get('open', 0) - 1)
            realtime['conflicts']['resolved_recently'] = realtime['conflicts'].get('resolved_recently', 0) + 1
            realtime['project']['last_event'] = f"Conflict resolved by {event.get('triggered_by')}"
            realtime['project']['last_event_at'] = event.get('timestamp')

        elif event_type == 'member_joined':
            realtime['members']['total'] = realtime['members'].get('total', 0) + 1
            realtime['project']['last_event'] = f"Member joined: {data.get('name')}"
            realtime['project']['last_event_at'] = event.get('timestamp')

        elif event_type == 'member_left':
            realtime['members']['total'] = max(0, realtime['members'].get('total', 0) - 1)
            realtime['project']['last_event'] = f"Member left: {event.get('triggered_by')}"
            realtime['project']['last_event_at'] = event.get('timestamp')

        # Recalculate health (simplified fetch of project deadline for expected rate)
        db_client = await _get_db()
        project_res = await db_client.table('projects').select('created_at, deadline').eq('id', project_id).maybe_single().execute()
        project_row = maybe_single_data(project_res)
        if project_row:
            expected_rate = _calculate_expected_rate(project_row)
            realtime['project']['health'] = _calculate_health(
                realtime['tasks'].get('completion_rate', 0.0),
                expected_rate,
                realtime['tasks'].get('overdue', 0)
            )
        
        # Write patched context back
        await db_client.table('project_memory')\
            .update({
                'realtime_context': realtime,
                'realtime_updated_at': _utc_now_iso()
            })\
            .eq('project_id', project_id)\
            .execute()
            
    except Exception as e:
        logger.warning(f"Failed to update realtime event for {project_id}: {e}")


async def update_periodic_context(project_id: str, update_type: str, data: dict) -> None:
    """
    Called by agents after they run to store their findings in memory.
    update_type: 'bottleneck' | 'summary' | 'timeline' | 'external'
    """
    try:
        current = await get_project_memory(project_id)
        if not current:
            await initialize_project_memory(project_id)
            current = await get_project_memory(project_id)
            
        periodic = current.get('periodic', {})
        
        if 'agent_history' not in periodic:
            periodic['agent_history'] = {}
        
        if update_type == 'bottleneck':
            periodic['agent_history']['last_bottleneck'] = {
                'ran_at': _utc_now_iso(),
                'findings': data.get('findings', []),
                'severity': data.get('severity', 'low')
            }
        
        elif update_type == 'summary':
            periodic['agent_history']['last_summary'] = {
                'ran_at': _utc_now_iso(),
                'highlights': data.get('highlights', []),
                'summary_text': data.get('summary', '')
            }
        
        elif update_type == 'timeline':
            periodic['agent_history']['last_timeline'] = {
                'ran_at': _utc_now_iso(),
                'health': data.get('health', 'on_track'),
                'warnings': data.get('warnings', []),
                'recommendations': data.get('recommendations', [])
            }
        
        elif update_type == 'external':
            periodic['external_activity'] = {
                'github_commits_7d': data.get('commits', 0),
                'drive_files_modified_7d': data.get('drive_files', 0),
                'most_active_contributor': data.get('top_contributor', None)
            }
        
        db_client = await _get_db()
        await db_client.table('project_memory')\
            .update({
                'periodic_context': periodic,
                'periodic_updated_at': _utc_now_iso()
            })\
            .eq('project_id', project_id)\
            .execute()
            
    except Exception as e:
        logger.warning(f"Failed to update periodic context for {project_id}: {e}")


def build_memory_context_string(realtime: dict, periodic: dict) -> str:
    """
    Converts project memory into a clean readable string for Gemini prompts.
    Keeps it concise — agents don't need every field, just the narrative.
    """
    if not realtime and not periodic:
        return "No project history available yet."
    
    lines = []
    
    tasks = realtime.get('tasks', {})
    if tasks:
        lines.append(f"Task progress: {tasks.get('completed', 0)}/{tasks.get('total', 0)} complete ({tasks.get('completion_rate', 0):.1f}%)")
        
        recently_completed = tasks.get('recently_completed', [])
        if recently_completed:
            lines.append("Recently completed:")
            for t in recently_completed[:3]:
                unlocks = t.get('unlocks', [])
                unlock_note = f" — this unblocks {len(unlocks)} other task(s)" if unlocks else ""
                lines.append(f"  - '{t.get('title', '')}' by {t.get('assigned_to', 'Unknown')}{unlock_note}")
        
        blocked = tasks.get('currently_blocked', [])
        if blocked:
            lines.append("Currently blocked tasks:")
            for t in blocked[:3]:
                lines.append(f"  - '{t.get('title', '')}' ({t.get('blocked_reason', '')})")
    
    project = realtime.get('project', {})
    if project:
        lines.append(f"Project health: {project.get('health', 'unknown')}")
        lines.append(f"Days remaining: {project.get('days_remaining', 'unknown')}")
        if project.get('last_event'):
            lines.append(f"Last event: {project.get('last_event')}")
    
    agent_history = periodic.get('agent_history', {})
    
    last_bottleneck = agent_history.get('last_bottleneck', {})
    if last_bottleneck.get('findings'):
        lines.append(f"Last bottleneck analysis found: {', '.join(last_bottleneck['findings'][:2])}")
    
    last_summary = agent_history.get('last_summary', {})
    if last_summary.get('summary_text'):
        # truncate summary
        summary = last_summary.get('summary_text', '')
        summary = summary[:150] + "..." if len(summary) > 150 else summary
        lines.append(f"Recent project summary: {summary}")
    
    trends = periodic.get('trends', {})
    if trends.get('projected_completion_date'):
        on_time = "on time" if trends.get('is_projected_on_time') else "LATE"
        lines.append(f"Projected completion: {trends['projected_completion_date']} ({on_time})")
    
    return "\n".join(lines)

