import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * useProject — fetches a single project with all its members via secure backend.
 */
export function useProject(projectId, currentUserId) {
  const { session } = useAuth()
  const [project, setProject] = useState(null)
  const [members, setMembers] = useState([])
  const [isLeader, setIsLeader] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchProject = useCallback(async () => {
    if (!projectId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${API_URL}/api/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
      })

      if (!res.ok) {
        throw new Error('Failed to load project')
      }

      const data = await res.json()

      // Flatten project_members into a clean member list
      const memberList = (data.project_members || []).map((pm) => ({
        ...pm.users,
        role: pm.role,
        joined_at: pm.joined_at,
      }))

      setProject(data)
      setMembers(memberList)
      setIsLeader(!!currentUserId && data.leader_id === currentUserId)
    } catch (err) {
      setError(err.message || 'Failed to load project')
    } finally {
      setLoading(false)
    }
  }, [projectId, currentUserId, session])

  useEffect(() => {
    fetchProject()
  }, [fetchProject])

  return { project, members, isLeader, loading, error, refetch: fetchProject }
}
