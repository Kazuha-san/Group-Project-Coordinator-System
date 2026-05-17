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

    // Realtime subscription — re-fetches on any change to tasks in this project
    const channel = supabase
      .channel(`tasks:project:${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `project_id=eq.${projectId}`,
        },
        () => fetchTasks()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [projectId, fetchTasks])

  return { tasks, loading, error, refetch: fetchTasks }
}
