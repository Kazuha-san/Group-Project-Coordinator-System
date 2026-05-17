import { useCallback, useEffect, useState } from 'react'
import { conflicts } from '../lib/api.js'

export function useConflictDetail(conflictId, userId) {
  const [conflict, setConflict] = useState(null)
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [auditLog, setAuditLog] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDetail = useCallback(async () => {
    if (!conflictId) {
      setConflict(null)
      setAiSuggestion(null)
      setAuditLog([])
      setMessages([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await conflicts.detail(conflictId, userId)
      setConflict(data.conflict || null)
      setAiSuggestion(data.ai_suggestion || null)
      setAuditLog(data.audit_log || [])
      setMessages(data.messages || [])
    } catch (err) {
      setError(err.message || 'Failed to load conflict details')
    } finally {
      setLoading(false)
    }
  }, [conflictId, userId])

  useEffect(() => {
    fetchDetail()
  }, [fetchDetail])

  return {
    conflict,
    aiSuggestion,
    auditLog,
    messages,
    loading,
    error,
    refetch: fetchDetail,
  }
}
