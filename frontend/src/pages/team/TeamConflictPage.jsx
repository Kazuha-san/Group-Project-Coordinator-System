import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { conflictApi } from '@/services/api'

function formatTimeLabel(value) {
  if (!value) return 'Just now'
  const diffMinutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000)
  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes} min ago`
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} hr ago`
  return `${Math.floor(diffMinutes / 1440)} day${Math.floor(diffMinutes / 1440) > 1 ? 's' : ''} ago`
}

export default function TeamConflictPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { getProjectById, kanbanColumns, user: currentUser, members } = useApp()
  const { showToast } = useToast()

  const project = getProjectById(projectId)
  const leader = useMemo(() => {
    const leaderMember = project?.project_members?.find(member => member.role === 'leader')
    return leaderMember?.users || null
  }, [project])

  const [conflicts, setConflicts] = useState([])
  const [selectedConflictId, setSelectedConflictId] = useState(null)
  const [selectedConflictDetail, setSelectedConflictDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [creating, setCreating] = useState(false)
  const [showRequestForm, setShowRequestForm] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [replyText, setReplyText] = useState('')
  const [requestForm, setRequestForm] = useState({
    type: 'task_conflict',
    severity: 'minor',
    taskId: '',
    againstId: leader?.id || '',
    description: '',
  })

  const selectedConflict = selectedConflictDetail || conflicts.find(conflict => conflict.id === selectedConflictId) || conflicts[0] || null
  const isConflictRaiser = selectedConflict?.raised_by === currentUser?.id
  const latestResolution = useMemo(() => {
    const resolutionMessages = (selectedConflict?.messages || []).filter(message => message.kind === 'resolution')
    return resolutionMessages[resolutionMessages.length - 1] || null
  }, [selectedConflict])

  const taskOptions = useMemo(() => {
    return kanbanColumns.flatMap(column => column.tasks.map(task => ({
      id: task.id,
      title: task.title,
    })))
  }, [kanbanColumns])

  const memberOptions = useMemo(() => {
    return (members || [])
      .filter(member => member?.id && member.id !== currentUser?.id)
      .filter(member => member.role !== 'leader')
  }, [members, currentUser?.id])

  const fetchConflicts = async () => {
    if (!projectId) return
    setLoading(true)
    try {
      const data = await conflictApi.getByProject(projectId)
      const mine = (data || []).filter(conflict => conflict.raised_by === currentUser?.id || conflict.against === currentUser?.id)
      setConflicts(mine)
      setSelectedConflictId(currentUser ? (mine[0]?.id || null) : null)
    } catch (err) {
      console.error('Failed to load conflicts:', err)
      showToast('Failed to load conflict requests.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const fetchSelectedConflictDetail = async (conflictId) => {
    if (!conflictId) {
      setSelectedConflictDetail(null)
      return
    }

    setDetailLoading(true)
    try {
      const detail = await conflictApi.getById(conflictId)
      const mergedConflict = detail?.conflict
        ? {
            ...detail.conflict,
            messages: detail.messages || [],
            audit_log: detail.audit_log || [],
            ai_suggestion: detail.ai_suggestion || null,
          }
        : null
      setSelectedConflictDetail(mergedConflict)
    } catch (err) {
      console.error('Failed to load conflict detail:', err)
      setSelectedConflictDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    fetchConflicts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, currentUser?.id])

  useEffect(() => {
    fetchSelectedConflictDetail(selectedConflictId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConflictId, currentUser?.id])

  useEffect(() => {
    setRequestForm(prev => ({
      ...prev,
      againstId: leader?.id || '',
    }))
  }, [leader?.id])

  useEffect(() => {
    if (requestForm.type === 'task_conflict') {
      setRequestForm(prev => ({ ...prev, againstId: leader?.id || '' }))
    }
  }, [requestForm.type, leader?.id])

  const handleCreateRequest = async () => {
    if (!projectId || !currentUser?.id) return
    if (!requestForm.description.trim() || requestForm.description.trim().length < 10) {
      showToast('Please write a longer conflict request message.', 'error')
      return
    }

    setCreating(true)
    try {
      const payload = {
        project_id: projectId,
        raised_by: currentUser.id,
        type: requestForm.type,
        against: requestForm.againstId || leader?.id || null,
        task_id: requestForm.taskId || null,
        description: requestForm.description.trim(),
        severity: requestForm.severity,
      }

      await conflictApi.raise(payload)
      showToast('Conflict request sent to the leader.', 'success')
      setRequestForm(prev => ({
        ...prev,
        taskId: '',
        description: '',
      }))
      await fetchConflicts()
    } catch (err) {
      console.error('Failed to raise conflict:', err)
      showToast(err?.message || 'Failed to send conflict request.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!selectedConflict || !newMessage.trim()) return

    setSending(true)
    try {
      await conflictApi.addMessage(selectedConflict.id, currentUser.id, newMessage.trim())
      setNewMessage('')
      await fetchSelectedConflictDetail(selectedConflict.id)
      showToast('Message sent to the leader.', 'success')
    } catch (err) {
      console.error('Failed to send conflict message:', err)
      showToast(err?.message || 'Failed to send message.', 'error')
    } finally {
      setSending(false)
    }
  }

  const handleAcceptResolution = async () => {
    if (!selectedConflict) return

    setSending(true)
    try {
      await conflictApi.addMessage(selectedConflict.id, currentUser.id, 'Accept', 'accept')
      await fetchSelectedConflictDetail(selectedConflict.id)
      showToast('Acceptance sent to the leader.', 'success')
    } catch (err) {
      console.error('Failed to accept resolution:', err)
      showToast(err?.message || 'Failed to accept the resolution.', 'error')
    } finally {
      setSending(false)
    }
  }

  const handleSendBack = async (e) => {
    e.preventDefault()
    if (!selectedConflict || !replyText.trim()) return

    setSending(true)
    try {
      await conflictApi.addMessage(selectedConflict.id, currentUser.id, replyText.trim(), 'send_back')
      setReplyText('')
      await fetchSelectedConflictDetail(selectedConflict.id)
      showToast('Follow-up issue sent back to the leader.', 'success')
    } catch (err) {
      console.error('Failed to send back resolution:', err)
      showToast(err?.message || 'Failed to send the issue back.', 'error')
    } finally {
      setSending(false)
    }
  }

  if (!project) {
    return (
      <div className="flex-1 p-6 md:p-8 flex items-center justify-center">
        <div className="bg-white border border-[#c7c4d8] rounded-2xl p-8 text-center shadow-sm max-w-lg">
          <h2 className="text-2xl font-semibold text-[#131b2e] mb-2">Project not found</h2>
          <p className="text-[#515f74] mb-4">Open a project first, then come back to submit conflict requests.</p>
          <button onClick={() => navigate('/projects')} className="px-4 py-2 rounded-lg bg-[#3525cd] text-white font-semibold">Go to Projects</button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-4xl font-bold text-[#131b2e] mb-1">Conflict Requests</h2>
            <p className="text-lg text-[#464555]">Send issues, blockers, and collaboration requests directly to the leader.</p>
            <p className="text-sm text-[#777587] mt-1">Leader: {leader?.name || 'Not assigned'}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#464555] bg-white border border-[#c7c4d8] rounded-full px-4 py-2 shadow-sm">
            <span className="material-symbols-outlined text-lg text-[#3525cd]">campaign</span>
            {conflicts.length} request{conflicts.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <section className="xl:col-span-5 bg-white border border-[#c7c4d8] rounded-2xl shadow-sm p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-[#131b2e]">New Request</h3>
                <p className="text-sm text-[#515f74] mt-1">Write directly to the leader and explain the conflict clearly.</p>
              </div>
              <button
                onClick={() => setShowRequestForm(v => !v)}
                className="px-5 py-2 rounded-lg bg-[#3525cd] text-white font-semibold hover:bg-[#4f46e5] transition-colors text-sm md:text-base"
              >
                {showRequestForm ? 'Hide' : 'Create'}
              </button>
            </div>

            {showRequestForm && (
              <div className="grid grid-cols-1 gap-4 animate-fade-in">
                <div>
                  <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Type</label>
                  <select
                    value={requestForm.type}
                    onChange={e => setRequestForm(prev => ({ ...prev, type: e.target.value, againstId: e.target.value === 'task_conflict' ? (leader?.id || '') : prev.againstId }))}
                    className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none bg-white"
                  >
                    <option value="task_conflict">Task Conflict</option>
                    <option value="member_conflict">Member Conflict</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Severity</label>
                  <select
                    value={requestForm.severity}
                    onChange={e => setRequestForm(prev => ({ ...prev, severity: e.target.value }))}
                    className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none bg-white"
                  >
                    <option value="minor">Minor</option>
                    <option value="serious">Serious</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Task</label>
                  <select
                    value={requestForm.taskId}
                    onChange={e => setRequestForm(prev => ({ ...prev, taskId: e.target.value }))}
                    className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none bg-white"
                  >
                    <option value="">Select a task (optional)</option>
                    {taskOptions.map(task => (
                      <option key={task.id} value={task.id}>{task.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Against</label>
                  <select
                    value={requestForm.againstId}
                    onChange={e => setRequestForm(prev => ({ ...prev, againstId: e.target.value }))}
                    disabled={requestForm.type === 'task_conflict'}
                    className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none bg-white"
                  >
                    <option value={leader?.id || ''}>{leader?.name ? `Leader: ${leader.name}` : 'Project Leader'}</option>
                    {requestForm.type !== 'task_conflict' && memberOptions.map(member => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </select>
                  {requestForm.type === 'task_conflict' && (
                    <p className="text-xs text-[#777587] mt-2">Task conflicts are sent to the leader only.</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Message to leader</label>
                  <textarea
                    rows={5}
                    value={requestForm.description}
                    onChange={e => setRequestForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what is blocking you and what you need from the leader..."
                    className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none resize-none"
                  />
                </div>

                <button
                  onClick={handleCreateRequest}
                  disabled={creating}
                  className="w-full px-4 py-3 rounded-lg bg-[#3525cd] text-white font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-50"
                >
                  {creating ? 'Sending Request...' : 'Send Request to Leader'}
                </button>
              </div>
            )}
          </section>

          <section className="xl:col-span-7 bg-white border border-[#c7c4d8] rounded-2xl shadow-sm p-6 flex flex-col min-h-[600px]">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-xl font-semibold text-[#131b2e]">Your Requests</h3>
                <p className="text-sm text-[#515f74]">Track replies and keep the leader updated here.</p>
              </div>
              {loading && <span className="text-sm text-[#777587]">Loading...</span>}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0">
              <div className="border border-[#e2e7ff] rounded-xl p-3 overflow-y-auto space-y-3 max-h-[520px]">
                {conflicts.length > 0 ? conflicts.map(conflict => (
                  <button
                    key={conflict.id}
                    onClick={() => setSelectedConflictId(conflict.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${selectedConflict?.id === conflict.id ? 'bg-[#f2f3ff] border-[#3525cd]' : 'bg-white border-[#c7c4d8] hover:bg-[#faf8ff]'}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${conflict.severityColor}`}>{conflict.severity}</span>
                      <span className="text-xs text-[#777587]">{formatTimeLabel(conflict.created_at)}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#131b2e] mb-1 line-clamp-1">{conflict.title || 'Conflict request'}</div>
                    <div className="text-xs text-[#515f74] line-clamp-2">{conflict.desc || conflict.description}</div>
                  </button>
                )) : (
                  <div className="h-full flex items-center justify-center text-center text-[#777587] py-16">
                    No conflict requests yet.
                  </div>
                )}
              </div>

              <div className="border border-[#e2e7ff] rounded-xl p-4 flex flex-col min-h-[420px]">
                {selectedConflict ? (
                  <>
                    <div className="pb-4 border-b border-[#e2e7ff] mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${selectedConflict.severityColor}`}>{selectedConflict.severity}</span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#dae2fd] text-[#131b2e]">{selectedConflict.tag}</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${selectedConflict.status === 'resolved' ? 'bg-[#e6f8ee] text-[#0f7a4b]' : 'bg-[#f2f3ff] text-[#3525cd]'}`}>
                          {selectedConflict.status === 'resolved' ? 'Resolved' : selectedConflict.status === 'in_discussion' ? 'In discussion' : 'Open'}
                        </span>
                      </div>
                      <h4 className="text-lg font-semibold text-[#131b2e]">{selectedConflict.title || 'Conflict request'}</h4>
                      <p className="text-sm text-[#515f74] mt-1">Status: {selectedConflict.status}</p>
                    </div>

                    {latestResolution ? (
                      <div className="mb-4 rounded-xl border border-[#c7c4d8] bg-[#f8f9ff] p-4">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div>
                            <h5 className="text-base font-semibold text-[#131b2e]">Leader's resolution</h5>
                            <p className="text-xs text-[#777587]">Review this before you accept or send it back.</p>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#dae2fd] text-[#131b2e]">
                            {formatTimeLabel(latestResolution.created_at)}
                          </span>
                        </div>
                        {latestResolution.resolution_title ? (
                          <p className="text-sm font-semibold text-[#131b2e] mb-1">{latestResolution.resolution_title}</p>
                        ) : null}
                        <p className="text-sm text-[#464555] whitespace-pre-wrap">{latestResolution.resolution_body || latestResolution.message}</p>
                      </div>
                    ) : null}

                    {isConflictRaiser && selectedConflict.status !== 'resolved' ? (
                      latestResolution ? (
                        <div className="mb-4 rounded-xl border border-[#c7c4d8] bg-[#f8f9ff] p-4">
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                              <h5 className="text-base font-semibold text-[#131b2e]">Respond to the leader's resolution</h5>
                              <p className="text-sm text-[#515f74]">Accept it if it's good, or send it back with the new issue.</p>
                            </div>
                            <button
                              type="button"
                              onClick={handleAcceptResolution}
                              disabled={sending}
                              className="shrink-0 px-4 py-2 rounded-lg bg-[#0f7a4b] text-white font-semibold hover:bg-[#0d6a42] transition-colors disabled:opacity-50"
                            >
                              Accept
                            </button>
                          </div>
                          <form onSubmit={handleSendBack} className="space-y-3">
                            <textarea
                              rows={3}
                              value={replyText}
                              onChange={e => setReplyText(e.target.value)}
                              placeholder="Send it back with the new issue or extra context..."
                              className="w-full border border-[#c7c4d8] rounded-lg px-3 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none bg-white resize-none"
                            />
                            <div className="flex justify-end">
                              <button
                                type="submit"
                                disabled={sending}
                                className="px-4 py-2 rounded-lg bg-[#3525cd] text-white font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-50"
                              >
                                Send Back
                              </button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <div className="mb-4 rounded-xl border border-[#c7c4d8] bg-[#f8f9ff] p-4">
                          <h5 className="text-base font-semibold text-[#131b2e]">Waiting for the leader's resolution</h5>
                          <p className="text-sm text-[#515f74] mt-1">The accept and send-back controls will appear here once the leader posts a resolution.</p>
                        </div>
                      )
                    ) : null}

                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                      {detailLoading && <div className="text-sm text-[#777587]">Loading thread...</div>}
                      <div className="bg-[#f2f3ff] rounded-lg p-3 border border-[#e2e7ff]">
                        <div className="text-xs font-bold text-[#777587] uppercase tracking-wider mb-1">Your request</div>
                        <p className="text-sm text-[#131b2e]">{selectedConflict.description || selectedConflict.desc}</p>
                      </div>

                      {(selectedConflict.messages || []).map(message => (
                        <div key={message.id} className={`flex gap-3 ${message.sender_id === currentUser?.id ? 'flex-row-reverse' : ''}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${message.sender_id === currentUser?.id ? 'bg-[#3525cd]' : 'bg-[#4f46e5]'}`}>
                            {(message.sender?.name || '??').split(' ').map(part => part[0]).join('').toUpperCase().slice(0, 2)}
                          </div>
                          <div className={`p-3 rounded-lg max-w-[80%] ${message.sender_id === currentUser?.id ? 'bg-[#4f46e5] text-white rounded-tr-none' : 'bg-[#f8f9ff] text-[#131b2e] rounded-tl-none border border-[#e2e7ff]'}`}>
                            <div className="text-xs font-semibold opacity-80 mb-1">{message.sender?.name || 'Leader'}</div>
                            <p className="text-sm">{message.message}</p>
                            <div className="text-[11px] opacity-70 mt-2">{formatTimeLabel(message.created_at)}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendMessage} className="mt-4 pt-4 border-t border-[#e2e7ff] flex gap-2">
                      <input
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        placeholder="Add a follow-up message for the leader..."
                        className="flex-1 border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending}
                        className="px-4 py-2 rounded-lg bg-[#3525cd] text-white font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-50"
                      >
                        {sending ? 'Sending...' : 'Send'}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-center text-[#777587]">
                    Select a request to view the conversation thread.
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
