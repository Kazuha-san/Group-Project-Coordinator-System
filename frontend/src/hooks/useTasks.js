import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase.js'

/**
 * useTasks — fetches tasks for a project and subscribes to realtime changes.
 *
 * @param {string} projectId  — Supabase UUID of the project
 * @returns {{ tasks, loading, error, refetch }}
 */
export function useTasks(projectId) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchTasks = useCallback(async () => {
    if (!projectId) {
      setTasks([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    if (projectId.startsWith('demo')) {
      const mockTasks = [
        {
          id: 'task-1',
          project_id: projectId,
          assigned_to: 'mock-dev-user-id',
          title: 'Design and implement Luminous dashboard layouts',
          description: 'Refined visual architecture with harmonious, high-contrast HSL light theme',
          status: 'done',
          due_date: '2026-05-20',
          created_at: '2026-05-15T09:00:00Z',
          users: { id: 'mock-dev-user-id', name: 'Alex Rivera (You)', avatar_url: '' },
        },
        {
          id: 'task-2',
          project_id: projectId,
          assigned_to: 'member-2',
          title: 'Sync Supabase integration & authentication hooks',
          description: 'Enable real-time updates and guest developer mock session gates',
          status: 'in_progress',
          due_date: '2026-05-25',
          created_at: '2026-05-16T10:00:00Z',
          users: { id: 'member-2', name: 'Sarah Chen', avatar_url: '' },
        },
        {
          id: 'task-3',
          project_id: projectId,
          assigned_to: 'member-3',
          title: 'Verify Vercel serverless functions deployment',
          description: 'Confirm route resolvers, CORS access matrices, and build pipelines',
          status: 'todo',
          due_date: '2026-05-30',
          created_at: '2026-05-17T11:00:00Z',
          users: { id: 'member-3', name: 'Marcus Vance', avatar_url: '' },
        },
      ]
      setTasks(mockTasks)
      setLoading(false)
      return
    }

    try {
      const { data, error: sbError } = await supabase
        .from('tasks')
        .select('*, users(id, name, avatar_url)')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true })

      if (sbError) throw sbError
      setTasks(data || [])
    } catch (err) {
      setError(err.message || 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (!projectId) return

    fetchTasks()

    // Demo projects use local mock data, so there is no live task table to subscribe to.
    if (projectId.startsWith('demo')) return

    // Realtime subscription — re-fetches on any change to tasks in this project
    const channel = supabase.channel(`tasks:project:${projectId}`)

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'tasks',
        filter: `project_id=eq.${projectId}`,
      },
      () => fetchTasks()
    )

    channel.subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [projectId, fetchTasks])

  return { tasks, loading, error, refetch: fetchTasks }
}
