import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * useTasks — fetches tasks for a project via secure backend and subscribes to realtime changes.
 *
 * @param {string} projectId  — Supabase UUID of the project
 * @returns {{ tasks, loading, error, refetch }}
 */
export function useTasks(projectId) {
  const { session } = useAuth()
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

    try {
      const res = await fetch(`${API_URL}/api/tasks/project/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
      })

      if (!res.ok) {
        throw new Error('Failed to load tasks')
      }

      const data = await res.json()
      setTasks(data || [])
    } catch (err) {
      setError(err.message || 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [projectId, session])

  useEffect(() => {
    if (!projectId) return

    fetchTasks()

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
