import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { taskApi } from '@/services/api'

function formatRelativeTime(timestamp) {
  if (!timestamp) return 'Unknown'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
}

function getTriageResultColor(triageResult) {
  if (!triageResult || !triageResult.suggested_action) return { color: 'bg-[#e2dfff] text-[#464555]', label: 'AI Analyzing...' }
  const action = triageResult.suggested_action.toLowerCase()
  if (action.includes('complete')) return { color: 'bg-[#e6f8ee] text-[#0f7a4b]', label: 'Looks Complete' }
  if (action.includes('clarification')) return { color: 'bg-[#ffdad6] text-[#93000a]', label: 'Needs Clarification' }
  return { color: 'bg-[#ffdbcc] text-[#7b2f00]', label: 'Needs Review' }
}

function linkify(text) {
  if (!text) return ''
  const urlRegex = /(https?:\/\/[^\s]+)/g
  return text.split(urlRegex).map((part, i) => {
    if (part.match(urlRegex)) {
      return (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#3525cd] hover:underline break-all">
          {part}
        </a>
      )
    }
    return part
  })
}

export default function ReviewPanel() {
  const navigate = useNavigate()
  const { getProjectById } = useApp()
  const { projectId } = useParams()
  const [queue, setQueue] = useState([])
  const [selectedTask, setSelectedTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')
  const [showChat, setShowChat] = useState(false)

  // Get project info
  const project = getProjectById(projectId)
  const projectName = project ? project.name : 'Project'

  useEffect(() => {
    fetchQueue()
  }, [projectId])

  const fetchQueue = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await taskApi.getReviewQueue(projectId)
      setQueue(data || [])
      if (data && data.length > 0 && !selectedTask) {
        setSelectedTask(data[0])
      }
    } catch (err) {
      console.error('Failed to fetch review queue:', err)
      setError(err.message || 'Failed to load review queue')
    } finally {
      setLoading(false)
    }
  }

  const handleTaskSelect = (task) => {
    setSelectedTask(task)
    if (task.completion?.id) {
      fetchMessages(task.completion.id)
    }
  }

  const fetchMessages = async (completionId) => {
    try {
      // We need to get messages via the task API, but the backend uses task_id
      // The task completion ID is different from task ID
      // For now, just use the task ID
      const data = await taskApi.getReviewMessages(selectedTask.id)
      setMessages(data || [])
    } catch (err) {
      console.error('Failed to fetch messages:', err)
    }
  }

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedTask?.id) return
    try {
      const data = await taskApi.sendReviewMessage(selectedTask.id, messageInput.trim())
      setMessages(prev => [...prev, data])
      setMessageInput('')
      setShowChat(true)
    } catch (err) {
      console.error('Failed to send message:', err)
    }
  }

  const handleApprove = async () => {
    try {
      await taskApi.approveTask(selectedTask.id)
      await fetchQueue()
      setSelectedTask(null)
    } catch (err) {
      console.error('Failed to approve:', err)
      alert(err.message || 'Failed to approve task')
    }
  }

  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [correctionDeadline, setCorrectionDeadline] = useState('')
  const [draftLoading, setDraftLoading] = useState(false)

  const handleRejectClick = () => {
    // Pre-fill correction deadline: today + 2 days
    const today = new Date()
    const deadline = new Date(today)
    deadline.setDate(deadline.getDate() + 2)
    setCorrectionDeadline(deadline.toISOString().split('T')[0])
    setRejectModalOpen(true)
    setRejectionReason('')
  }

  const handleDraftRejection = async () => {
    if (!selectedTask?.id) return
    try {
      setDraftLoading(true)
      // Call the draft-rejection endpoint
      const data = await taskApi.draftRejection(selectedTask.id)
      // Extract the draft reason from the response
      setRejectionReason(data.draft || '')
    } catch (err) {
      console.error('Failed to draft rejection:', err)
      setRejectionReason('')
    } finally {
      setDraftLoading(false)
    }
  }

  const handleSubmitRejection = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason')
      return
    }
    try {
      await taskApi.rejectTask(selectedTask.id, {
        rejection_reason: rejectionReason.trim(),
        correction_deadline: null // Let backend calculate via AI
      })
      await fetchQueue()
      setSelectedTask(null)
      setRejectModalOpen(false)
      setRejectionReason('')
    } catch (err) {
      console.error('Failed to reject:', err)
      alert(err.message || 'Failed to reject task')
    }
  }

  const handleClarify = async () => {
    try {
      setShowChat(true)
      setMessageInput('Can you please clarify this part?')
    } catch (err) {
      console.error('Failed to open clarification:', err)
    }
  }

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-[#c7c4d8] border-t-[#3525cd] rounded-full animate-spin" />
            <p className="text-[#464555]">Loading review queue...</p>
          </div>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
        <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-[#ffdad6] rounded-xl bg-[#fff5f5]">
          <div className="w-16 h-16 bg-[#ffdad6] text-[#93000a] rounded-full flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-3xl">error</span>
          </div>
          <h3 className="text-2xl font-semibold text-[#131b2e] mb-2">Error Loading Review Queue</h3>
          <p className="text-lg text-[#464555] mb-4">{error}</p>
          <button onClick={fetchQueue} className="px-6 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium transition-colors">
            Try Again
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-4xl font-bold text-[#131b2e] mb-1">Review Panel</h2>
            <p className="text-lg text-[#464555]">Review submitted tasks and provide feedback.</p>
          </div>
          {queue.length > 0 && (
            <div className="text-sm text-[#464555]">
              {queue.length} task{queue.length !== 1 ? 's' : ''} awaiting review
            </div>
          )}
        </div>

        {queue.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center border-2 border-dashed border-[#c7c4d8] rounded-xl bg-white">
            <div className="w-20 h-20 bg-[#e6f8ee] text-[#0f7a4b] rounded-full flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-4xl">task_alt</span>
            </div>
            <h3 className="text-2xl font-semibold text-[#131b2e] mb-2">All caught up!</h3>
            <p className="text-lg text-[#464555] max-w-md">No tasks awaiting review. You're all set to move forward.</p>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* LEFT: Queue List */}
            <div className="flex-1 lg:flex-none lg:w-96 space-y-4">
              <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#c7c4d8] bg-[#f8f9ff]">
                  <h3 className="text-sm font-semibold text-[#131b2e]">Review Queue</h3>
                </div>
                <div className="max-h-[600px] overflow-y-auto">
                  {queue.map((task) => {
                    const triage = getTriageResultColor(task.completion?.triage_result)
                    const submitter = task.completion?.submitter || {}
                    const assignee = task.assignee || {}

                    return (
                      <div
                        key={task.id}
                        onClick={() => handleTaskSelect(task)}
                        className={`p-4 border-b border-[#c7c4d8] cursor-pointer hover:bg-[#f2f3ff] transition-colors ${selectedTask?.id === task.id ? 'bg-[#e7e9ff]' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm font-semibold text-[#131b2e] truncate pr-2">{task.title}</p>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${triage.color}`}>
                                {triage.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#464555]">
                              <div className="flex items-center gap-1">
                                <div className="w-5 h-5 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-[10px] font-bold">
                                  {assignee.name ? assignee.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'}
                                </div>
                                <span className="truncate max-w-[80px]">{assignee.name || 'Unknown'}</span>
                              </div>
                              <span className="text-[#777587]">•</span>
                              <span>{formatRelativeTime(task.completion?.created_at)}</span>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleTaskSelect(task)
                            }}
                            className="shrink-0 px-3 py-1.5 bg-[#f2f3ff] hover:bg-[#e7e9ff] text-[#3525cd] rounded-lg text-sm font-medium transition-colors"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT: Detail Panel */}
            {selectedTask && (
              <div className="flex-1 space-y-6">
                {/* Task Info */}
                <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-[#131b2e] mb-2">{selectedTask.title}</h2>
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {selectedTask.priority && (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${selectedTask.priority === 'high' ? 'bg-[#ffdad6] text-[#93000a]' : selectedTask.priority === 'low' ? 'bg-[#e6f8ee] text-[#0f7a4b]' : 'bg-[#dae2fd] text-[#464555]'}`}>
                            {selectedTask.priority.charAt(0).toUpperCase() + selectedTask.priority.slice(1)} Priority
                          </span>
                        )}
                        {selectedTask.due_date && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#f8f9ff] text-[#464555]">
                            Due: {new Date(selectedTask.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-[#464555]">
                      <div className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">description</span>
                        <span className="text-xs">{selectedTask.status}</span>
                      </div>
                    </div>
                  </div>

                  {selectedTask.description && (
                    <p className="text-[#464555] mb-4 whitespace-pre-wrap">{selectedTask.description}</p>
                  )}

                  {/* Workspace Context */}
                  {project && (
                    <div className="bg-[#f8f9ff] rounded-lg border border-[#e2e7ff] p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-2">Workspace Context</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {project.tech_stack && (
                          <div>
                            <p className="text-xs font-semibold text-[#777587] mb-1">Tech Stack</p>
                            <p className="text-sm text-[#131b2e]">{project.tech_stack}</p>
                          </div>
                        )}
                        {project.deliverables && (
                          <div>
                            <p className="text-xs font-semibold text-[#777587] mb-1">Deliverables</p>
                            <p className="text-sm text-[#131b2e]">{project.deliverables}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Checklist Section */}
                {selectedTask.review_checklist?.length > 0 && (
                  <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="material-symbols-outlined text-[18px] text-[#3525cd]">sparkle</span>
                      <h3 className="text-lg font-semibold text-[#131b2e]">AI Checklist</h3>
                    </div>
                    <div className="space-y-3">
                      {selectedTask.review_checklist.map((item) => {
                        const triageResult = selectedTask.completion?.triage_result
                        const checklistResults = triageResult?.checklist_results || {}
                        const isChecked = checklistResults[item.id] === true
                        const isUnchecked = checklistResults[item.id] === false

                        return (
                          <div key={item.id} className="flex items-start gap-3">
                            <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${isChecked ? 'bg-[#e6f8ee] text-[#0f7a4b]' : isUnchecked ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#f2f3ff] text-[#777587]'}`}>
                              {isChecked ? (
                                <span className="material-symbols-outlined text-[14px]">check</span>
                              ) : isUnchecked ? (
                                <span className="material-symbols-outlined text-[14px]">close</span>
                              ) : (
                                <span className="material-symbols-outlined text-[14px]">radio_button_unchecked</span>
                              )}
                            </div>
                            <p className="text-[#464555]">{item.text}</p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Submission Section */}
                {selectedTask.completion && (
                  <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-[#131b2e]">Submission</h3>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e2dfff] text-[#3525cd]">
                        Attempt #{selectedTask.completion.attempt_number || 1}
                      </span>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-2">What they did</p>
                        <div className="bg-[#f8f9ff] rounded-lg border border-[#e2e7ff] p-4 max-h-40 overflow-y-auto">
                          <p className="text-[#464555] whitespace-pre-wrap">{selectedTask.completion.description}</p>
                        </div>
                      </div>

                      {selectedTask.completion.proof_of_work && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-2">Proof of Work</p>
                          <div className="bg-[#f8f9ff] rounded-lg border border-[#e2e7ff] p-4">
                            <p className="text-[#464555] whitespace-pre-wrap">{linkify(selectedTask.completion.proof_of_work)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions Section */}
                <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Actions</h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={handleApprove}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-[#0f7a4b] hover:bg-[#179c63] text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      Approve
                    </button>
                    <button
                      onClick={handleRejectClick}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-[#93000a] hover:bg-[#b8000d] text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">block</span>
                      Reject
                    </button>
                    <button
                      onClick={handleClarify}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">chat</span>
                      Ask for Clarification
                    </button>
                  </div>
                </div>

                {/* Clarification Chat Panel */}
                {showChat && (
                  <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-[#131b2e]">Clarification Chat</h3>
                      <button
                        onClick={() => setShowChat(false)}
                        className="text-[#464555] hover:text-[#131b2e]"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>

                    <div className="space-y-4 mb-4 max-h-60 overflow-y-auto">
                      {messages.length === 0 ? (
                        <p className="text-[#777587] text-center py-4">No messages yet</p>
                      ) : (
                        messages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex gap-3 ${msg.sender?.id === (selectedTask.assignee?.id || selectedTask.completion?.submitter?.id) ? 'flex-row-reverse' : ''}`}
                          >
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                                msg.sender?.id === (selectedTask.assignee?.id || selectedTask.completion?.submitter?.id)
                                  ? 'bg-[#4f46e5]'
                                  : 'bg-[#3525cd]'
                              }`}
                            >
                              {msg.sender?.name ? msg.sender.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : msg.is_ai ? 'AI' : '??'}
                            </div>
                            <div
                              className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                                msg.sender?.id === (selectedTask.assignee?.id || selectedTask.completion?.submitter?.id)
                                  ? 'bg-[#f2f3ff] text-[#131b2e]'
                                  : 'bg-[#e7e9ff] text-[#131b2e]'
                              }`}
                            >
                              {msg.content}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-2 border border-[#c7c4d8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3525cd] text-[#131b2e]"
                      />
                      <button
                        onClick={handleSendMessage}
                        className="px-4 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium transition-colors flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[18px]">send</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 bg-[#000000]/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-[#c7c4d8]">
              <h3 className="text-xl font-bold text-[#131b2e]">Reject Task</h3>
              <p className="text-sm text-[#464555] mt-1">Provide a reason for rejection. AI will calculate the correction deadline.</p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#131b2e] mb-2">Rejection Reason <span className="text-[#93000a]">*</span></label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Describe what needs to be fixed..."
                  className="w-full px-4 py-2 border border-[#c7c4d8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#93000a] text-[#131b2e] min-h-[100px]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#131b2e] mb-2">Correction Deadline</label>
                <input
                  type="date"
                  value={correctionDeadline}
                  readOnly
                  className="w-full px-4 py-2 bg-[#f8f9ff] border border-[#c7c4d8] rounded-lg text-[#464555] cursor-not-allowed"
                />
                <p className="text-xs text-[#777587] mt-1">AI will calculate the final deadline based on project context.</p>
              </div>

              <button
                onClick={handleDraftRejection}
                disabled={draftLoading}
                className="w-full px-4 py-2 bg-[#f2f3ff] hover:bg-[#e7e9ff] text-[#3525cd] rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {draftLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#c7c4d8] border-t-[#3525cd] rounded-full animate-spin" />
                    Drafting with AI...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">sparkle</span>
                    Draft with AI
                  </>
                )}
              </button>
            </div>

            <div className="p-6 border-t border-[#c7c4d8] flex gap-3">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="flex-1 px-4 py-2 border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#464555] rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitRejection}
                className="flex-1 px-4 py-2 bg-[#93000a] hover:bg-[#b8000d] text-white rounded-lg font-medium transition-colors"
              >
                Submit Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
