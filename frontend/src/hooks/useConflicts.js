import { useCallback, useEffect, useState } from 'react'
import { conflicts } from '../lib/api.js'

const STATUS_ORDER = {
  open: 0,
  in_discussion: 1,
  resolved: 2,
}

const SEVERITY_ORDER = {
  serious: 0,
  minor: 1,
}

function sortConflicts(items) {
  return [...items].sort((left, right) => {
    const leftStatus = STATUS_ORDER[left.status] ?? 99
    const rightStatus = STATUS_ORDER[right.status] ?? 99
    if (leftStatus !== rightStatus) return leftStatus - rightStatus

    const leftSeverity = SEVERITY_ORDER[left.severity] ?? 99
    const rightSeverity = SEVERITY_ORDER[right.severity] ?? 99
    if (leftSeverity !== rightSeverity) return leftSeverity - rightSeverity

    return new Date(right.created_at || 0) - new Date(left.created_at || 0)
  })
}

export function useConflicts(projectId, userId) {
  const [conflictsList, setConflictsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchConflicts = useCallback(async () => {
    if (!projectId) {
      setConflictsList([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await conflicts.list(projectId, userId)
      setConflictsList(sortConflicts(data || []))
    } catch (err) {
      setError(err.message || 'Failed to load conflicts')
    } finally {
      setLoading(false)
    }
  }, [projectId, userId])

  useEffect(() => {
    fetchConflicts()
  }, [fetchConflicts])

  return { conflicts: conflictsList, loading, error, refetch: fetchConflicts }
}
