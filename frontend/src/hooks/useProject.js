import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase.js'

/**
 * useProject — fetches a single project with all its members.
 *
 * @param {string} projectId    — UUID of the project
 * @param {string} currentUserId — UUID of the logged-in user
 * @returns {{ project, members, isLeader, loading, error, refetch }}
 */
export function useProject(projectId, currentUserId) {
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
      const { data, error: sbError } = await supabase
        .from('projects')
        .select(
          '*, project_members(role, joined_at, users(id, name, email, avatar_url, github_username))'
        )
        .eq('id', projectId)
        .single()

      if (sbError) throw sbError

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
  }, [projectId, currentUserId])

  useEffect(() => {
    fetchProject()
  }, [fetchProject])

  return { project, members, isLeader, loading, error, refetch: fetchProject }
}
