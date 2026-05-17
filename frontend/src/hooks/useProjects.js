import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * useProjects — fetches all projects the current user belongs to via secure backend.
 */
export function useProjects() {
  const { userId, session } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchProjects = useCallback(async () => {
    if (!userId) {
      setProjects([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${API_URL}/api/projects`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
      })

      if (!res.ok) {
        throw new Error('Failed to load projects')
      }

      const data = await res.json()
      setProjects(data || [])
    } catch (err) {
      setError(err.message || 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }, [userId, session])

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  return { projects, loading, error, refetch: fetchProjects }
}
