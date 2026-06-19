import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { conflictApi } from '@/services/api'

const REGENERATE_COOLDOWN_MS = 15000

function formatTimeLabel(value) {
  if (!value) return 'Just now'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Just now'
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes} min ago`
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} hr ago`
  const days = Math.floor(diffMinutes / 1440)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

function formatFullDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch (err) {
    return `${date.getDate()} ${date.toLocaleString('en-GB', { month: 'short' })} ${date.getFullYear()}`
  }
}

function formatResolutionKind(kind) {
  if (kind === 'resolution') return 'Resolution'
  if (kind === 'accept') return 'Accepted'
  if (kind === 'send_back') return 'Sent Back'
  return 'Update'
}

function parseResolutionPayload(message) {
  try {
    const payload = JSON.parse(message)
    if (payload && typeof payload === 'object') {
      return {
        title: payload.title || '',
        body: payload.body || '',
      }
    }
  } catch (err) {}
  return { title: '', body: message }
}

function getLastAnalyzedAt(conflictId) {
  try {
    const raw = JSON.parse(localStorage.getItem('nexus_conflict_analyzed') || '{}')
    return raw[conflictId] || null
  } catch { return null }
}

function setLastAnalyzedAt(conflictId) {
  try {
    const raw = JSON.parse(localStorage.getItem('nexus_conflict_analyzed') || '{}')
    raw[conflictId] = Date.now()
    localStorage.setItem('nexus_conflict_analyzed', JSON.stringify(raw))
  } catch {}
}

export default function ConflictDetailsPage() {
  const navigate = useNavigate()
  const { conflictId } = useParams()
  const { getConflictById, getProjectById, resolveConflict, updateConflictStatus, dashboardStats, sendConflictMessage, user: currentUser } = useApp()
  const { showToast } = useToast()

  const contextConflict = getConflictById(conflictId)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [resolutionDraft, setResolutionDraft] = useState('')
  const [resolutionTitle, setResolutionTitle] = useState('')
  const [memberResponse, setMemberResponse] = useState('')
  const [showResolveModal, setShowResolveModal] = useState(false)
  const [finalResolutionTitle, setFinalResolutionTitle] = useState('')
  const [finalResolutionDetails, setFinalResolutionDetails] = useState('')
  const [auditEditMode, setAuditEditMode] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [regenerateError, setRegenerateError] = useState(null)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const cooldownTimerRef = useRef(null)

  const conflict = contextConflict || detail?.conflict || null
  const isTaskConflict = conflict?.type === 'task_conflict'
  const projectId = conflict?.project_id || detail?.conflict?.project_id || null
  const project = getProjectById(projectId)
  const isRaiser = currentUser?.id && conflict?.raised_by === currentUser.id
  const isLeaderView = currentUser?.id ? currentUser.id === project?.leader_id : !isRaiser

  const aiSuggestion = detail?.ai_suggestion || conflict?.latest_ai_output?.content || null
  const messages = detail?.messages || []
  const auditLog = detail?.audit_log || []
  const resolutionLog = useMemo(() => {
    return messages.filter(message => ['resolution', 'accept', 'send_back'].includes(message.kind))
  }, [messages])
  const parsedResolutionLog = useMemo(() => {
    return resolutionLog.map(entry => {
      const parsed = entry.kind === 'resolution' ? parseResolutionPayload(entry.message || '') : { title: '', body: entry.message || '' }
      return {
        ...entry,
        parsedTitle: parsed.title,
        parsedBody: parsed.body,
      }
    })
  }, [resolutionLog])
  const aiSuggestions = useMemo(() => {
    if (Array.isArray(aiSuggestion?.suggestions) && aiSuggestion.suggestions.length > 0) {
      return aiSuggestion.suggestions
    }
    return []
  }, [aiSuggestion])

  const conflictNumber = useMemo(() => {
    if (!conflict) return null
    if (conflict.title) {
      const m = conflict.title.match(/^Conflict\s+(\d+)/i)
      if (m) return m[1]
    }
    if (conflict.ticketNumber) {
      const m2 = conflict.ticketNumber.match(/CF-(\d+)/i)
      if (m2) return String(Number(m2[1]))
    }
    return null
  }, [conflict])

  const conflictDateText = useMemo(() => {
    if (!conflict) return ''
    if (conflict.created_at) return formatFullDate(conflict.created_at)
    if (detail?.conflict?.created_at) return formatFullDate(detail.conflict.created_at)
    // Fallback: try to extract remainder of title after the number (e.g. "Conflict 2 May 2026")
    if (conflict.title) {
      const parts = conflict.title.split(' ')
      if (parts.length >= 3) return parts.slice(2).join(' ')
    }
    return ''
  }, [conflict, detail])

  useEffect(() => {
    let cancelled = false

    const loadDetail = async () => {
      if (!conflictId) {
        setDetail(null)
        setDetailLoading(false)
        return
      }

      setDetailLoading(true)
      try {
        const response = await conflictApi.getById(conflictId)
        if (cancelled) return
        setDetail(response || null)
      } catch (err) {
        console.error('Failed to load conflict detail:', err)
        if (!cancelled) setDetail(null)
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    }

    loadDetail()

    return () => {
      cancelled = true
    }
  }, [conflictId])

  const startCooldown = useCallback(() => {
    if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current)
    setCooldownRemaining(Math.ceil(REGENERATE_COOLDOWN_MS / 1000))
    cooldownTimerRef.current = setInterval(() => {
      setCooldownRemaining(prev => {
        if (prev <= 1) {
          clearInterval(cooldownTimerRef.current)
          cooldownTimerRef.current = null
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [])

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current)
    }
  }, [])

  const handleRegenerateAI = useCallback(async () => {
    if (!conflict?.id || !isTaskConflict || regenerating || cooldownRemaining > 0) return
    setRegenerating(true)
    setRegenerateError(null)
    try {
      const response = await conflictApi.regenerate(conflict.id)
      if (response?.ai_suggestion) {
        setDetail(prev => prev ? { ...prev, ai_suggestion: response.ai_suggestion } : prev)
        setLastAnalyzedAt(conflict.id)
      }
    } catch (err) {
      setRegenerateError(err.message || 'Failed to generate AI analysis. Please try again.')
    } finally {
      setRegenerating(false)
      startCooldown()
    }
  }, [conflict?.id, isTaskConflict, regenerating, cooldownRemaining, startCooldown])

  useEffect(() => {
    if (!detail || !conflictId || !conflict?.id) return
    // AI mediation is intentionally not generated for member-to-member conflicts —
    // these need direct leader judgment, not an automated suggestion.
    if (!isTaskConflict) return

    const suggestion = detail?.ai_suggestion || null
    const log = detail?.audit_log || []

    // Case 1: No AI analysis exists at all — generate immediately
    if (!suggestion) {
      handleRegenerateAI()
      return
    }

    // Case 2: Audit log has entries newer than last known AI generation
    const lastAnalyzed = getLastAnalyzedAt(conflictId)
    if (!lastAnalyzed) {
      // No record of ever generating — set it now and don't re-trigger
      // (suggestion already exists from when the conflict was raised)
      setLastAnalyzedAt(conflictId)
      return
    }

    const latestLogEntry = log
      .filter(e => e.created_at)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]

    if (latestLogEntry && new Date(latestLogEntry.created_at).getTime() > lastAnalyzed) {
      handleRegenerateAI()
    }
  }, [detail, conflictId, isTaskConflict, handleRegenerateAI])

  if (!conflict && detailLoading) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-12 text-center">
        <span className="material-symbols-outlined text-6xl text-[#3525cd] mb-4 animate-pulse">progress_activity</span>
        <h3 className="text-2xl font-bold text-[#131b2e] mb-2">Loading conflict details</h3>
        <p className="text-base text-[#464555] mb-6">Fetching the latest and AI analysis from the backend.</p>
      </div>
    )
  }

  if (!conflict) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-12 text-center">
        <span className="material-symbols-outlined text-6xl text-[#ba1a1a] mb-4">error</span>
        <h3 className="text-2xl font-bold text-[#131b2e] mb-2">Conflict Ticket Not Found</h3>
        <p className="text-base text-[#464555] mb-6">The conflict ticket you are trying to view does not exist or has been deleted.</p>
        <button onClick={() => navigate(-1)} className="px-6 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium text-sm">
          Go Back
        </button>
      </div>
    )
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return
    setNewMessage('')

    try {
      await sendConflictMessage(conflict.id, newMessage)
      const response = await conflictApi.getById(conflict.id)
      setDetail(response || null)
      showToast('Message sent to the thread!', 'success')
    } catch {
      showToast('Failed to send message. Shown locally only.', 'error')
    }
  }

  const handleSendResolution = async (e) => {
    e.preventDefault()
    if (!resolutionTitle.trim() || !resolutionDraft.trim()) return

    try {
      await sendConflictMessage(conflict.id, resolutionDraft.trim(), 'resolution', resolutionTitle.trim())
      const response = await conflictApi.getById(conflict.id)
      setDetail(response || null)
      setResolutionDraft('')
      setResolutionTitle('')
      showToast('Resolution sent to the conflict raiser.', 'success')
    } catch {
      showToast('Failed to send the resolution.', 'error')
    }
  }

  const handleAcceptResolution = async () => {
    try {
      await sendConflictMessage(conflict.id, 'Accept', 'accept')
      const response = await conflictApi.getById(conflict.id)
      setDetail(response || null)
      showToast('Acceptance sent to the leader.', 'success')
    } catch {
      showToast('Failed to send acceptance.', 'error')
    }
  }

  const handleSendBack = async (e) => {
    e.preventDefault()
    if (!memberResponse.trim()) return

    try {
      await sendConflictMessage(conflict.id, memberResponse.trim(), 'send_back')
      const response = await conflictApi.getById(conflict.id)
      setDetail(response || null)
      setMemberResponse('')
      showToast('Your new issue was sent back to the leader.', 'success')
    } catch {
      showToast('Failed to send the issue back.', 'error')
    }
  }

  const handleConfirmResolve = async () => {
    if (!finalResolutionTitle.trim()) {
      showToast('Please enter the proposed solution before resolving.', 'error')
      return
    }
    if (!finalResolutionDetails.trim()) {
      showToast('Please add the final resolution details before closing the conflict.', 'error')
      return
    }

    try {
      await resolveConflict(conflict.id, finalResolutionTitle.trim(), finalResolutionDetails.trim())
      showToast('Conflict marked as resolved!', 'success')
      setShowResolveModal(false)
      navigate(-1)
    } catch (err) {
      showToast('Failed to mark conflict as resolved.', 'error')
    }
  }

  const handleMarkResolved = () => {
    setShowResolveModal(true)
  }

  const handleDeleteAuditEntry = async (logId) => {
    try {
      await conflictApi.deleteAuditLog(conflict.id, logId)
      // Optimistically remove from local state immediately
      setDetail(prev => prev ? {
        ...prev,
        audit_log: (prev.audit_log || []).filter(e => e.id !== logId)
      } : prev)
      showToast('Audit trail entry removed.', 'success')
      // Then sync with server in background
      conflictApi.getById(conflict.id).then(response => {
        if (response) setDetail(response)
      }).catch(() => {})
    } catch (err) {
      showToast(err?.message || 'Failed to remove audit trail entry.', 'error')
    }
  }

  const goBackToFeed = () => {
    if (projectId) {
      navigate(`/project/${projectId}/leader/conflicts`)
      return
    }
    navigate(-1)
  }

  return (
    <div className="flex-1 p-4 md:p-8 max-w-[1440px] mx-auto w-full animate-fade-in font-['Inter']">
      {/* Breadcrumbs & Header */}
      <div className="mb-6">
        <nav aria-label="Breadcrumb" className="flex text-[#464555] text-sm mb-2">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <button onClick={goBackToFeed} className="inline-flex items-center hover:text-[#3525cd] transition-colors">Conflict Feed</button>
            </li>
            <li>
              <div className="flex items-center">
                <span className="material-symbols-outlined text-sm mx-1">chevron_right</span>
                <span className="text-[#131b2e]">{conflict.ticketNumber || conflict.title || 'Conflict'}</span>
              </div>
            </li>
          </ol>
        </nav>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h2 className="text-[36px] leading-[44px] tracking-[-0.02em] font-bold text-[#131b2e] mb-2">
              {`Conflict ${conflictNumber || ''}`}
              {conflictDateText ? (
                <span className="text-[14px] text-[#777587] font-normal ml-4 align-middle">{conflictDateText}</span>
              ) : null}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[12px] leading-[16px] tracking-[0.05em] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${conflict.severityColor}`}>
                <span className="material-symbols-outlined text-[14px]">{conflict.severityIcon}</span> {conflict.severity}
              </span>
              <span className="bg-[#dae2fd] text-[#131b2e] text-[12px] leading-[16px] tracking-[0.05em] font-semibold px-2.5 py-0.5 rounded-full">{conflict.tag}</span>
              <span className="text-[#464555] text-[14px]">Reported {conflict.time}</span>
              <span className={`text-[12px] leading-[16px] tracking-[0.05em] font-semibold px-2.5 py-0.5 rounded-full ${conflict.status === 'resolved' ? 'bg-[#e6f8ee] text-[#0f7a4b]' : 'bg-[#f2f3ff] text-[#3525cd]'}`}>
                {conflict.status === 'resolved' ? 'Resolved' : conflict.status === 'in_discussion' ? 'In discussion' : 'Open'}
              </span>
            </div>
          </div>
          <button onClick={goBackToFeed} className="bg-[#eaedff] text-[#3525cd] hover:bg-[#e2e7ff] text-[14px] font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors border border-[#c7c4d8]">
            <span className="material-symbols-outlined">arrow_back</span>
            Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Column */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* People Involved & Original Complaint */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4">Involved Parties</h3>
            <div className="flex flex-wrap gap-6 mb-6">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-2 border-[#faf8ff] bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                    {conflict.person1.initials}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-[#dae2fd] rounded-full p-0.5 border border-[#faf8ff]">
                    <span className="material-symbols-outlined text-[12px] text-[#515f74]">record_voice_over</span>
                  </div>
                </div>
                <div>
                  <p className="text-[14px] font-medium text-[#131b2e]">{conflict.person1.name}</p>
                  <p className="text-[14px] text-[#464555]">Reporter • Developer</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full border-2 border-[#faf8ff] bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                  {conflict.person2.initials}
                </div>
                <div>
                  <p className="text-[14px] font-medium text-[#131b2e]">{conflict.person2.name}</p>
                  <p className="text-[14px] text-[#464555]">{isTaskConflict ? 'Project Leader' : 'Collaborator'}</p>
                </div>
              </div>
            </div>
            
            <h3 className="text-[14px] font-medium text-[#131b2e] mb-2">Original Complaint</h3>
            <blockquote className="bg-[#f2f3ff] border-l-4 border-[#515f74] p-4 rounded-r-lg text-[16px] text-[#464555] italic">
              "{conflict.desc}"
            </blockquote>
          </div>

          {/* AI Resolution Hub — only generated for task_conflict. Member-to-member
              conflicts are interpersonal and intentionally skip AI mediation. */}
          {isTaskConflict ? (
            <div className="bg-[#eaedff] rounded-xl border border-[#c3c0ff] p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[#3525cd]">
                  <span className="material-symbols-outlined fill" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
                  <h3 className="text-[20px] font-semibold">AI Resolution Hub</h3>
                </div>
                {aiSuggestion && (
                  <button
                    onClick={handleRegenerateAI}
                    disabled={regenerating || cooldownRemaining > 0}
                    title={cooldownRemaining > 0 ? `Wait ${cooldownRemaining}s before refreshing again` : 'Refresh AI analysis'}
                    className="flex items-center gap-1 px-3 py-1.5 text-[13px] font-medium text-[#3525cd] bg-white hover:bg-[#dae2fd] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg border border-[#c3c0ff] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">refresh</span>
                    {regenerating ? 'Refreshing…' : cooldownRemaining > 0 ? `Refresh (${cooldownRemaining}s)` : 'Refresh'}
                  </button>
                )}
              </div>
              {detailLoading ? (
                <p className="text-[16px] text-[#464555] italic">Loading AI analysis from the backend...</p>
              ) : aiSuggestion ? (
                <>
                  <p className="text-[16px] text-[#464555] mb-6 italic">
                    {aiSuggestion.neutral_summary || 'The backend returned AI analysis for this conflict, but no summary text was provided.'}
                  </p>
                  {aiSuggestions.length > 0 ? (
                    <ol className="space-y-4">
                      {aiSuggestions.map((suggestion, index) => (
                        <li key={`${suggestion.action || 'suggestion'}-${index}`} className="bg-[#ffffff] p-4 rounded-lg border border-[#c7c4d8] shadow-sm">
                          <div className="flex justify-between items-start gap-3 mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#dae2fd] text-[#131b2e] text-[12px] font-semibold shrink-0">{index + 1}</span>
                              <h4 className="text-[14px] font-medium text-[#131b2e] truncate">{suggestion.action || `Suggestion ${index + 1}`}</h4>
                            </div>
                            <span className="material-symbols-outlined text-[#3525cd]">lightbulb</span>
                          </div>
                          <p className="text-[14px] text-[#464555] mb-2">{suggestion.rationale || 'No rationale was returned for this suggestion.'}</p>
                          <p className="text-[12px] text-[#777587]">Impact: {suggestion.impact || 'No impact was returned for this suggestion.'}</p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="bg-[#ffffff] p-4 rounded-lg border border-[#c7c4d8] shadow-sm">
                      <p className="text-[14px] text-[#464555]">The backend created an AI analysis, but no structured suggestions were returned.</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-[16px] text-[#464555] italic">No AI analysis is available for this conflict yet.</p>
                  {regenerateError && (
                    <p className="text-[13px] text-red-600">{regenerateError}</p>
                  )}
                  <button
                    onClick={handleRegenerateAI}
                    disabled={regenerating || cooldownRemaining > 0}
                    className="flex items-center gap-2 px-4 py-2 text-[14px] font-semibold text-white bg-[#3525cd] hover:bg-[#3323cc] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
                    {regenerating ? 'Generating analysis…' : cooldownRemaining > 0 ? `Try again in ${cooldownRemaining}s` : 'Generate AI Analysis'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#f4f4f6] rounded-xl border border-[#c7c4d8] p-6">
              <div className="flex items-center gap-2 text-[#464555] mb-3">
                <span className="material-symbols-outlined">groups</span>
                <h3 className="text-[20px] font-semibold text-[#131b2e]">AI Resolution Hub</h3>
              </div>
              <p className="text-[15px] text-[#464555]">
                AI suggestions aren't generated for member-to-member conflicts. This is an
                interpersonal matter between teammates, and it deserves your direct judgment
                as the project leader rather than an automated recommendation. Use the
                discussion thread and audit trail below to work it through with both people involved.
              </p>
            </div>
          )}

          {isLeaderView ? (
            <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-[20px] font-semibold text-[#131b2e] mb-2">Write Resolution</h3>
              <form onSubmit={handleSendResolution} className="space-y-3">
                <input
                  type="text"
                  value={resolutionTitle}
                  onChange={(e) => setResolutionTitle(e.target.value)}
                  placeholder="Resolution title"
                  className="w-full bg-[#ffffff] border border-[#c7c4d8] rounded-lg px-3 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] placeholder:text-[#464555] outline-none"
                />
                <textarea
                  rows="4"
                  value={resolutionDraft}
                  onChange={(e) => setResolutionDraft(e.target.value)}
                  placeholder="Write the resolution you want the conflict raiser to review..."
                  className="w-full bg-[#ffffff] border border-[#c7c4d8] rounded-lg px-3 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] placeholder:text-[#464555] outline-none resize-none"
                />
                <div className="flex justify-end">
                  <button type="submit" className="w-full px-4 py-3 text-[15px] font-semibold text-white bg-[#3525cd] hover:bg-[#3323cc] rounded-lg transition-colors">
                    Send Resolution
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-[20px] font-semibold text-[#131b2e] mb-2">Respond to Resolution</h3>
              <p className="text-[14px] text-[#464555] mb-4">If the leader's proposal works, accept it. Otherwise, send it back with the new issue.</p>
              <div className="flex gap-2 mb-4">
                <button onClick={handleAcceptResolution} className="px-4 py-2 text-[14px] font-medium text-white bg-[#0f7a4b] hover:bg-[#0d6a42] rounded-lg transition-colors">Accept</button>
              </div>
              <form onSubmit={handleSendBack} className="space-y-3">
                <textarea
                  rows="3"
                  value={memberResponse}
                  onChange={(e) => setMemberResponse(e.target.value)}
                  placeholder="Send it back with the new issue or anything that still needs fixing..."
                  className="w-full bg-[#ffffff] border border-[#c7c4d8] rounded-lg px-3 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] placeholder:text-[#464555] outline-none resize-none"
                />
                <div className="flex justify-end">
                  <button type="submit" className="px-4 py-2 text-[14px] font-medium text-white bg-[#3525cd] hover:bg-[#3323cc] rounded-lg transition-colors">Send Back</button>
                </div>
              </form>
            </div>
          )}


          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm flex flex-col h-[400px]">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4">Discussion</h3>
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
              {detailLoading ? (
                <div className="text-sm text-[#777587]">Loading discussion from the backend...</div>
              ) : messages.length > 0 ? messages.map(msg => {
                const senderName = msg.sender?.name || (msg.sender_id === currentUser?.id ? currentUser?.name : 'Team Member') || 'Team Member';
                const isMe = msg.sender_id === currentUser?.id;
                const initials = senderName.split(' ').map(part => part[0]).join('').toUpperCase().slice(0, 2) || '??';

                // Determine content based on kind
                let content;
                if (msg.kind === 'resolution') {
                  const parsed = parseResolutionPayload(msg.message || '');
                  content = (
                    <div className="space-y-2">
                      <span className="inline-block px-2.5 py-0.5 bg-[#e0f7fa] text-[#006064] rounded-full text-xs font-bold">Resolution Proposal</span>
                      <p className="font-semibold text-[#131b2e]">{parsed.title}</p>
                      <p className="text-[#464555] whitespace-pre-wrap">{parsed.body}</p>
                    </div>
                  );
                } else if (msg.kind === 'accept' || msg.kind === 'send_back') {
                  const label = msg.kind === 'accept' ? 'Accepted' : 'Sent Back';
                  const badgeColor = msg.kind === 'accept' ? 'bg-[#e6f8ee] text-[#0f7a4b]' : 'bg-[#ffdad6] text-[#93000a]';
                  content = (
                    <div className="space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 ${badgeColor} rounded-full text-xs font-bold`}>{label}</span>
                      {msg.message && <p className="text-[#464555] whitespace-pre-wrap">{msg.message}</p>}
                    </div>
                  );
                } else {
                  content = <p className={`text-[14px] ${isMe ? 'text-white' : 'text-[#464555]'}`}>{msg.message}</p>;
                }

                return (
                  <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm ${isMe ? 'bg-[#3525cd]' : 'bg-[#4f46e5]'}`}>
                      {initials}
                    </div>
                    <div className={`p-3 rounded-lg rounded-tl-none max-w-[80%] ${isMe ? 'bg-[#4f46e5] text-[#dad7ff]' : 'bg-[#f2f3ff]'}`}>
                      <div className={`flex justify-between items-baseline mb-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                        <span className={`text-[12px] font-semibold tracking-[0.05em] ${isMe ? 'text-white' : 'text-[#131b2e]'}`}>{senderName}</span>
                        <span className={`text-[10px] text-xs ${isMe ? 'text-white/80 mr-2' : 'text-[#464555] ml-2'}`}>{formatTimeLabel(msg.created_at)}</span>
                      </div>
                      {content}
                    </div>
                  </div>
                )
              }) : (
                <div className="text-sm text-[#777587]">No discussion messages have been sent yet.</div>
              )}
            </div>
            <form onSubmit={handleSendMessage} className="relative mt-auto">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={isLeaderView ? 'Add a follow-up message...' : 'Reply with a follow-up message...'}
                className="w-full bg-[#eaedff] border border-[#c7c4d8] rounded-full pl-4 pr-12 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] outline-none"
              />
              <button type="submit" className="absolute right-2 top-1/2 transform -translate-y-1/2 text-[#3525cd] hover:text-[#3323cc] p-1 rounded-full">
                <span className="material-symbols-outlined">send</span>
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* Audit Trail */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-[20px] font-semibold text-[#131b2e] flex items-center gap-2">
                <span className="material-symbols-outlined">history</span>
                Audit Trail
              </h3>
              {isLeaderView ? (
                  <button
                    type="button"
                    onClick={() => setAuditEditMode(v => !v)}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors ${auditEditMode ? 'bg-[#3525cd] text-white border-[#3525cd]' : 'bg-[#faf8ff] text-[#464555] border-[#c7c4d8] hover:bg-[#f2f3ff]'}`}
                    aria-label="Edit audit trail"
                    title="Edit audit trail"
                  >
                    <span className="material-symbols-outlined text-[16px]">settings</span>
                  </button>
              ) : null}
            </div>
            {detailLoading ? (
              <div className="text-sm text-[#777587]">Loading audit trail...</div>
            ) : auditLog.length > 0 ? (
              <div className="relative border-l border-[#c7c4d8] ml-3 space-y-6">
                {auditLog.map((entry, idx) => (
                  <div key={entry.id || `audit-${idx}`} className="relative pl-6">
                    <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-[#515f74] ring-4 ring-[#faf8ff]"></span>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[14px] font-medium text-[#131b2e]">{entry.action_taken || 'Audit event'}</div>
                        <div className="text-[14px] text-[#464555]">{entry.action_by_user?.name || 'System'} • {formatTimeLabel(entry.created_at)}</div>
                      </div>
                      {auditEditMode && entry.action_taken && entry.action_taken !== 'Conflict Created' ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteAuditEntry(entry.id)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#ffe8e8] text-[#ba1a1a] hover:bg-[#ffd8d8] transition-colors"
                          aria-label="Remove audit trail entry"
                          title="Remove audit trail entry"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#777587]">No audit events have been recorded yet.</p>
            )}
            {isLeaderView ? (
              <div className="mt-4 pt-4 border-t border-[#c7c4d8]">
                <div className="bg-[#f8f9ff] border border-[#e2e7ff] rounded-xl p-0">
                  <button
                    onClick={handleMarkResolved}
                    disabled={conflict.status === 'resolved'}
                    className={`w-full min-h-[52px] px-4 py-0 rounded-lg text-base font-semibold transition-colors flex items-center justify-center text-center ${conflict.status === 'resolved' ? 'bg-[#e6f8ee] text-[#0f7a4b] cursor-not-allowed' : 'bg-[#0f7a4b] hover:bg-[#0d6a42] text-white'}`}
                  >
                    {conflict.status === 'resolved' ? 'Resolved' : 'Mark Conflict as Resolved'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Resolution Log */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">list_alt</span>
              Resolution Log
            </h3>
            {parsedResolutionLog.length > 0 ? (
              <div className="space-y-4">
                {parsedResolutionLog.map(entry => (
                  <div key={entry.id} className="rounded-lg border border-[#e2e7ff] bg-[#f8f9ff] p-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-[12px] font-semibold tracking-[0.05em] px-2.5 py-0.5 rounded-full bg-[#dae2fd] text-[#131b2e]">
                        {formatResolutionKind(entry.kind)}
                      </span>
                      <span className="text-[12px] text-[#777587]">{formatTimeLabel(entry.created_at)}</span>
                    </div>
                    {entry.kind === 'resolution' && entry.parsedTitle ? (
                      <p className="text-[14px] text-[#131b2e] font-semibold mb-1">{entry.parsedTitle}</p>
                    ) : null}
                    <p className="text-[14px] text-[#131b2e] font-medium mb-1">{entry.sender?.name || 'System'}</p>
                    <p className="text-[14px] text-[#464555] whitespace-pre-wrap">{entry.parsedBody}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#777587]">No resolutions have been logged yet.</p>
            )}
          </div>

        </div>
      </div>

      {showResolveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-[28px] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e8eaf6] px-6 py-4">
              <div>
                <h3 className="text-[22px] font-semibold text-[#131b2e]">Finalize Resolution</h3>
                <p className="text-sm text-[#52525b] mt-1">Complete the final action taken and close this conflict.</p>
              </div>
              <button type="button" onClick={() => setShowResolveModal(false)} className="text-[#475569] hover:text-[#111827] rounded-full p-2">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-5 p-6">
              <div>
                <label className="block text-[12px] font-semibold tracking-[0.05em] text-[#131b2e] mb-2" htmlFor="final-solution">Proposed Solution</label>
                <input
                  id="final-solution"
                  type="text"
                  value={finalResolutionTitle}
                  onChange={(e) => setFinalResolutionTitle(e.target.value)}
                  placeholder="Summarize the final action taken"
                  className="w-full bg-[#f8f9ff] border border-[#c7c4d8] rounded-2xl px-4 py-3 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold tracking-[0.05em] text-[#131b2e] mb-2" htmlFor="final-details">Details</label>
                <textarea
                  id="final-details"
                  rows="5"
                  value={finalResolutionDetails}
                  onChange={(e) => setFinalResolutionDetails(e.target.value)}
                  placeholder="Record the final resolution details that close this conflict."
                  className="w-full bg-[#f8f9ff] border border-[#c7c4d8] rounded-2xl px-4 py-3 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] outline-none resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-[#e8eaf6] bg-[#fafbff] px-6 py-4">
              <button type="button" onClick={() => setShowResolveModal(false)} className="px-4 py-2 text-sm font-medium text-[#475569] bg-[#f8fafc] border border-[#e5e7eb] rounded-2xl hover:bg-[#eef2ff] transition-colors">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmResolve} className="px-4 py-2 text-sm font-semibold text-white bg-[#3525cd] rounded-2xl hover:bg-[#2b31b2] transition-colors">
                Close Conflict
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}