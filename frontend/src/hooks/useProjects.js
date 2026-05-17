import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase.js'

/**
 * useProjects — fetches all projects the current user belongs to.
 *
 * @param {string} userId  — UUID of the current user
 * @returns {{ projects, loading, error, refetch }}
 */
export function useProjects(userId) {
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
      // Step 1: get all project_ids this user belongs to
      const { data: memberships, error: mErr } = await supabase
        .from('project_members')
        .select('project_id, role')
        .eq('user_id', userId)

      if (mErr) throw mErr

      if (!memberships?.length) {
        setProjects([])
        setLoading(false)
        return
      }

      const projectIds = memberships.map((m) => m.project_id)

      // Step 2: fetch full project data with members
      const { data, error: pErr } = await supabase
        .from('projects')
        .select(
          '*, project_members(role, users(id, name, avatar_url))'
        )
        .in('id', projectIds)
        .order('created_at', { ascending: false })

      if (pErr) throw pErr
      setProjects(data || [])
    } catch (err) {
      setError(err.message || 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  return { projects, loading, error, refetch: fetchProjects }
}
