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

    if (projectId.startsWith('demo')) {
      // Return high-fidelity demo mock data
      const mockProject = {
        id: projectId,
        name: 'Nexus Alpha',
        description: 'AI-powered group coordination & project sync platform for high-performance student teams.',
        github_repo_url: 'https://github.com/Kazuha-san/Group-Project-Coordinator-System',
        deadline: '2026-06-30',
        leader_id: 'mock-dev-user-id',
        created_at: '2026-05-01T08:00:00Z',
      }
      const mockMembers = [
        {
          id: 'mock-dev-user-id',
          name: 'Alex Rivera (You)',
          email: 'alex@nexus.edu',
          avatar_url: '',
          github_username: 'Kazuha-san',
          role: 'leader',
          joined_at: '2026-05-01T08:00:00Z',
        },
        {
          id: 'member-2',
          name: 'Sarah Chen',
          email: 'sarah@nexus.edu',
          avatar_url: '',
          github_username: 'sarahchen',
          role: 'member',
          joined_at: '2026-05-01T08:30:00Z',
        },
        {
          id: 'member-3',
          name: 'Marcus Vance',
          email: 'marcus@nexus.edu',
          avatar_url: '',
          github_username: 'marcusv',
          role: 'member',
          joined_at: '2026-05-02T10:00:00Z',
        },
      ]
      setProject(mockProject)
      setMembers(mockMembers)
      setIsLeader(true)
      setLoading(false)
      return
    }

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
