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

    if (userId === 'mock-dev-user-id' || userId === 'member-2') {
      const leaderId = 'mock-dev-user-id'
      setProjects([{
        id: 'demo-123',
        name: 'Nexus Alpha',
        description: 'AI-powered group coordination & project sync platform for high-performance student teams.',
        created_at: '2026-05-01T08:00:00Z',
        leader_id: leaderId,
        project_members: [
          { role: 'leader', users: { id: leaderId, name: 'Alex Rivera', avatar_url: '', github_username: 'alexr' } },
          { role: 'member', users: { id: 'member-2', name: 'Sarah Chen', avatar_url: '', github_username: 'sarahc' } },
          { role: 'member', users: { id: 'member-3', name: 'Marcus Vance', avatar_url: '', github_username: 'marcusv' } },
        ]
      }])
      setLoading(false)
      return
    }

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
