import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { taskApi } from '@/services/api'

function TaskBriefDisplay({ task }) {
  const aiContext = task?.ai_context || {}
  const hasAiContext = Object.keys(aiContext).length > 0 && (
    aiContext.expectedOutput || aiContext.prerequisites || aiContext.context || aiContext.deliverables
  )

  if (hasAiContext) {
    return (
      <div className="space-y-4">
        {aiContext.context && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">info</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Context</span>
            </div>
            <p className="text-[15px] leading-7 text-[#131b2e] whitespace-pre-wrap">{aiContext.context}</p>
          </div>
        )}
        {aiContext.prerequisites && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">checklist</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Prerequisites</span>
            </div>
            <p className="text-[15px] leading-7 text-[#131b2e] whitespace-pre-wrap">{aiContext.prerequisites}</p>
          </div>
        )}
        {aiContext.expectedOutput && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">target</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Expected Output</span>
            </div>
            <p className="text-[15px] leading-7 text-[#131b2e] whitespace-pre-wrap">{aiContext.expectedOutput}</p>
          </div>
        )}
        {aiContext.deliverables && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">inventory_2</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Deliverables</span>
            </div>
            <p className="text-[15px] leading-7 text-[#131b2e] whitespace-pre-wrap">{aiContext.deliverables}</p>
          </div>
        )}
      </div>
    )
  }

  return formatTaskDescriptionForDisplay(task?.description || task?.desc || 'No description was provided.')
}

function formatTaskDescriptionForDisplay(description) {
  if (!description) return null
  const parts = description.split('\n\n')
  const formattedParts = []
  let hasExpectedOutput = false
  let hasPrerequisites = false
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith('**Expected output:**')) {
      const content = trimmed.replace('**Expected output:**', '').trim()
      formattedParts.push(<div key={formattedParts.length} className="mt-2"><span className="font-semibold text-[#3525cd]">Expected output: </span><span className="text-[#464555]">{content}</span></div>)
      hasExpectedOutput = true
    } else if (trimmed.startsWith('**Prerequisites:**')) {
      const content = trimmed.replace('**Prerequisites:**', '').trim()
      formattedParts.push(<div key={formattedParts.length} className="mt-2"><span className="font-semibold text-[#3525cd]">Prerequisites: </span><span className="text-[#464555]">{content}</span></div>)
      hasPrerequisites = true
    } else if (trimmed) {
      formattedParts.push(<div key={formattedParts.length} className={formattedParts.length > 0 && (hasExpectedOutput || hasPrerequisites) ? 'mt-2' : ''}>{trimmed}</div>)
    }
  }
  if (formattedParts.length === 0) return <div>{description}</div>
  return <div>{formattedParts}</div>
}

function formatDateGroup(timestamp) {
  if (!timestamp) return 'Unknown'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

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

function getTriageConfig(triage) {
  if (!triage?.suggested_action) return { color: 'bg-[#e2dfff] text-[#464555]', label: 'AI Analyzing...', action: null }
  const a = triage.suggested_action.toLowerCase()
  if (a === 'approve') return { color: 'bg-[#e6f8ee] text-[#0f7a4b]', label: 'Looks Complete', action: 'approve' }
  if (a === 'clarify') return { color: 'bg-[#fff4e0] text-[#92400e]', label: 'Needs Clarification', action: 'clarify' }
  return { color: 'bg-[#ffdbcc] text-[#7b2f00]', label: 'Needs Manual Review', action: 'review' }
}

function linkify(text) {
  if (!text) return ''
  const urlRegex = /(https?:\/\/[^\s]+)/g
  return text.split(urlRegex).map((part, i) => {
    if (part.match(urlRegex)) {
      return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#3525cd] hover:underline break-all">{part}</a>
    }
    return part
  })
}

// ── AI Triage Panel ───────────────────────────────────────────────────────────
function AITriagePanel({ triage, task, onSendClarification }) {
  const [expanded, setExpanded] = useState(true)

  if (!triage) {
    return (
      <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 mb-6">
        <div className="flex items-center gap-2 text-[#777587]">
          <span className="material-symbols-outlined text-[18px]">psychology</span>
          <span className="text-sm">AI analysis pending...</span>
        </div>
      </div>
    )
  }

  const cfg = getTriageConfig(triage)
  const checklist = triage.checklist_results || []
  const taskChecklist = task?.review_checklist || []

  // Map checklist results back to their label text
  const checklistWithLabels = checklist.map(item => {
    const sourceItem = taskChecklist.find(c => c.id === item.id)
    return { ...item, label: sourceItem?.text || item.id }
  })

  const proofBadge = {
    strong: { color: 'bg-[#e6f8ee] text-[#0f7a4b]', label: 'Strong Evidence' },
    weak:   { color: 'bg-[#fff4e0] text-[#92400e]', label: 'Weak Evidence' },
    vague:  { color: 'bg-[#ffdad6] text-[#93000a]', label: 'Vague / No Proof' },
  }[triage.proof_quality] || { color: 'bg-[#e2dfff] text-[#464555]', label: triage.proof_quality }

  return (
    <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm mb-6 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between p-5 hover:bg-[#f8f9ff] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#4f46e5] text-[20px]">psychology</span>
          <span className="text-base font-semibold text-[#131b2e]">AI Analysis</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.color}`}>
            {cfg.label}
          </span>
          <span className="material-symbols-outlined text-[#777587] text-[18px] transition-transform" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
            expand_more
          </span>
        </div>
      </button>

      {/* Body */}
      {expanded && (
        <div className="px-5 pb-5 space-y-5 border-t border-[#e2e7ff]">

          {/* Checklist Breakdown */}
          <div className="pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-3">Checklist Breakdown</p>
            {checklistWithLabels.length === 0 ? (
              <p className="text-sm text-[#777587]">No checklist items found.</p>
            ) : (
              <div className="space-y-2">
                {checklistWithLabels.map((item, i) => (
                  <div key={item.id || i} className="flex items-start gap-2.5 p-3 rounded-lg bg-[#f8f9ff] border border-[#e2e7ff]">
                    <span className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${item.addressed ? 'text-[#0f7a4b]' : 'text-[#93000a]'}`}>
                      {item.addressed ? 'check_circle' : 'cancel'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#131b2e]">{item.label}</p>
                      {item.note && <p className="text-xs text-[#777587] mt-0.5">{item.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Proof Quality */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-3">Proof Quality</p>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-[#f8f9ff] border border-[#e2e7ff]">
              <span className="material-symbols-outlined text-[#4f46e5] text-[18px]">verified_user</span>
              <span className="text-sm font-medium text-[#131b2e] flex-1">Submitted Evidence</span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${proofBadge.color}`}>
                {proofBadge.label}
              </span>
            </div>
          </div>

          {/* Clarifying Question */}
          {triage.suggested_action === 'clarify' && triage.clarifying_question && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-3">Suggested Question</p>
              <div className="p-4 rounded-lg bg-[#eef2ff] border border-[#c7d2fe]">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[#4f46e5] text-[18px] mt-0.5 shrink-0">chat_bubble</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#131b2e] leading-relaxed">{triage.clarifying_question}</p>
                    <button
                      onClick={() => onSendClarification(triage.clarifying_question)}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#4f46e5] hover:bg-[#3525cd] text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">send</span>
                      Send to Member
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function DoneSection({ tasks }) {
  if (tasks.length === 0) return null
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#777587] px-1">Done</h3>
      {tasks.map((task) => {
        const completion = task.completion
        const isApproved = completion?.status === 'approved'
        return (
          <div key={task.id} className="p-4 border border-[#c7c4d8] rounded-xl bg-[#f2f3ff]/50">
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-sm font-bold ${isApproved ? 'text-[#0f7a4b]' : 'text-[#93000a]'}`}>{isApproved ? '✓' : '✗'}</span>
              <span className={`text-sm ${isApproved ? 'text-[#0f7a4b]' : 'text-[#93000a]'}`}>{isApproved ? 'Approved' : 'Rejected'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#777587]">
              <span className="line-through text-[#464555]">{task.title}</span>
              <span className="text-[#777587]">•</span>
              <span className="text-[#999]">{formatRelativeTime(completion?.created_at)}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ReviewQueueList({ queue, onTaskSelect }) {
  const groups = { today: [], yesterday: [], older: [] }
  queue.forEach(task => {
    const completion = task.completion
    if (!completion || completion.status === 'approved' || completion.status === 'rejected') return
    const dateStr = formatDateGroup(completion.created_at)
    if (dateStr === 'Today') groups.today.push(task)
    else if (dateStr === 'Yesterday') groups.yesterday.push(task)
    else groups.older.push(task)
  })

  const allQueuedTasks = [...groups.today, ...groups.yesterday, ...groups.older]
  const doneTasks = queue.filter(t => t.completion?.status === 'approved' || t.completion?.status === 'rejected')

  if (allQueuedTasks.length === 0 && doneTasks.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-center border-2 border-dashed border-[#c7c4d8] rounded-xl bg-white">
        <div className="w-20 h-20 bg-[#e6f8ee] text-[#0f7a4b] rounded-full flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-4xl">task_alt</span>
        </div>
        <h3 className="text-2xl font-semibold text-[#131b2e] mb-2">All caught up!</h3>
        <p className="text-lg text-[#464555] max-w-md">No tasks awaiting review.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {[groups.today, groups.yesterday, groups.older].map((tasks, idx) => {
        if (tasks.length === 0) return null
        const labels = ['Today', 'Yesterday', 'Earlier']
        return (
          <div key={idx} className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777587] px-1">{labels[idx]}</h3>
            {tasks.map((task) => {
              const cfg = getTriageConfig(task.completion?.triage_result)
              return (
                <div key={task.id} onClick={() => onTaskSelect(task)} className="p-4 border border-[#c7c4d8] rounded-xl cursor-pointer hover:bg-[#f2f3ff] transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-[#131b2e] truncate pr-2">{task.title}</p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${cfg.color}`}>{cfg.label}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#464555]">
                        <div className="flex items-center gap-1">
                          <div className="w-5 h-5 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-[10px] font-bold">
                            {task.assignee?.name ? task.assignee.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'}
                          </div>
                          <span className="truncate max-w-[80px]">{task.assignee?.name || 'Unknown'}</span>
                        </div>
                        <span className="text-[#777587]">•</span>
                        <span>{formatRelativeTime(task.completion?.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
      {doneTasks.length > 0 && <DoneSection tasks={doneTasks} />}
    </div>
  )
}

const MAX_DAILY_DRAFTS = 10

function getDraftRejectionCount(projectId) {
  try {
    const raw = JSON.parse(localStorage.getItem(`nexus_draft_rejection_${projectId}`) || '{}')
    const today = new Date().toDateString()
    if (raw.date !== today) return 0
    return raw.count || 0
  } catch { return 0 }
}

function incrementDraftRejectionCount(projectId) {
  try {
    const today = new Date().toDateString()
    const count = getDraftRejectionCount(projectId) + 1
    localStorage.setItem(`nexus_draft_rejection_${projectId}`, JSON.stringify({ date: today, count }))
  } catch {}
}

export default function ReviewPanel() {
  const navigate = useNavigate()
  const { getProjectById } = useApp()
  const { projectId, taskId } = useParams()
  const [queue, setQueue] = useState([])
  const [selectedTask, setSelectedTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')

  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [correctionDeadline, setCorrectionDeadline] = useState('')
  const [draftLoading, setDraftLoading] = useState(false)
  const [draftsUsedToday, setDraftsUsedToday] = useState(() => getDraftRejectionCount(projectId))

  const project = getProjectById(projectId)

  useEffect(() => { fetchQueue() }, [projectId])

  useEffect(() => {
    if (taskId && selectedTask && selectedTask.id !== taskId) fetchTaskDetail(taskId)
  }, [taskId])

  const fetchQueue = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await taskApi.getReviewQueue(projectId)
      setQueue(data || [])
    } catch (err) {
      console.error('Failed to fetch review queue:', err)
      setError(err.message || 'Failed to load review queue')
    } finally {
      setLoading(false)
    }
  }

  const fetchTaskDetail = async (taskIds) => {
    try {
      const task = queue.find(t => t.id === taskIds)
      if (task) {
        setSelectedTask(task)
        fetchMessages(taskIds)
      } else {
        const data = await taskApi.getReviewQueue(projectId)
        const found = data.find(t => t.id === taskIds)
        if (found) { setSelectedTask(found); setQueue(data); fetchMessages(taskIds) }
        else setError('Task not found in review queue')
      }
    } catch (err) {
      console.error('Failed to fetch task detail:', err)
      setError(err.message || 'Failed to load task')
    }
  }

  const fetchMessages = async (taskIds) => {
    try {
      const data = await taskApi.getReviewMessages(taskIds)
      setMessages(data || [])
    } catch (err) {
      console.error('Failed to fetch messages:', err)
    }
  }

  const handleTaskSelect = (task) => {
    setSelectedTask(task)
    navigate(`/project/${projectId}/leader/review/${task.id}`)
  }

  const handleSendMessage = async (text) => {
    const content = text || messageInput.trim()
    if (!content || !selectedTask?.id) return
    try {
      const data = await taskApi.sendReviewMessage(selectedTask.id, content)
      setMessages(prev => [...prev, data])
      if (!text) setMessageInput('')
    } catch (err) {
      console.error('Failed to send message:', err)
    }
  }

  const handleApprove = async () => {
    try {
      await taskApi.approveTask(selectedTask.id)
      setShowApproveModal(false)
      await fetchQueue()
      const nextTask = queue.find(t => t.id !== selectedTask.id)
      navigate(nextTask ? `/project/${projectId}/leader/review/${nextTask.id}` : `/project/${projectId}/leader/review`)
    } catch (err) {
      console.error('Failed to approve:', err)
      alert(err.message || 'Failed to approve task')
    }
  }

  const handleRejectClick = () => {
    const deadline = new Date()
    deadline.setDate(deadline.getDate() + 2)
    setCorrectionDeadline(deadline.toISOString().split('T')[0])
    setShowRejectModal(true)
    setRejectionReason('')
  }

  const handleDraftRejection = async () => {
    if (!selectedTask?.id) return
    const used = getDraftRejectionCount(projectId)
    if (used >= MAX_DAILY_DRAFTS) {
      alert(`Daily AI draft limit reached (${MAX_DAILY_DRAFTS}/day). Try again tomorrow.`)
      return
    }
    try {
      setDraftLoading(true)
      const data = await taskApi.draftRejection(selectedTask.id)
      setRejectionReason(data.draft || '')
      incrementDraftRejectionCount(projectId)
      setDraftsUsedToday(getDraftRejectionCount(projectId))
    } catch (err) {
      console.error('Failed to draft rejection:', err)
      setRejectionReason('')
    } finally {
      setDraftLoading(false)
    }
  }

  const handleSubmitRejection = async () => {
    if (!rejectionReason.trim()) { alert('Please provide a rejection reason'); return }
    try {
      await taskApi.rejectTask(selectedTask.id, { rejection_reason: rejectionReason.trim(), correction_deadline: null })
      setShowRejectModal(false)
      await fetchQueue()
      const nextTask = queue.find(t => t.id !== selectedTask.id)
      navigate(nextTask ? `/project/${projectId}/leader/review/${nextTask.id}` : `/project/${projectId}/leader/review`)
    } catch (err) {
      console.error('Failed to reject:', err)
      alert(err.message || 'Failed to reject task')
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
          <button onClick={() => { setError(null); fetchQueue() }} className="px-6 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium transition-colors">Try Again</button>
        </div>
      </main>
    )
  }

  // ── Detail View ─────────────────────────────────────────────────────────────
  if (taskId && selectedTask) {
    const triage = selectedTask.completion?.triage_result || null
    const cfg = getTriageConfig(triage)

    return (
      <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb */}
          <div className="mb-6">
            <button onClick={() => navigate(`/project/${projectId}/leader/review`)} className="text-[#3525cd] hover:text-[#4f46e5] text-sm font-medium flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to Review Queue
            </button>
          </div>

          {/* Task Info */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 mb-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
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
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.color}`}>{cfg.label}</span>
                </div>
              </div>
            </div>
            {selectedTask.description && <p className="text-[#464555] mb-4 whitespace-pre-wrap">{selectedTask.description}</p>}
            <TaskBriefDisplay task={selectedTask} />
          </div>

          {/* Submission */}
          {selectedTask.completion && (
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 mb-6">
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

          {/* ── AI Triage Panel ── */}
          <AITriagePanel
            triage={triage}
            task={selectedTask}
            onSendClarification={(question) => handleSendMessage(question)}
          />

          {/* Actions */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 mb-6">
            <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Actions</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={() => setShowApproveModal(true)} className="flex-1 sm:flex-none px-6 py-2.5 bg-[#bbf7d0] hover:bg-[#86efac] text-[#166534] rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                Approve
              </button>
              <button onClick={handleRejectClick} className="flex-1 sm:flex-none px-6 py-2.5 bg-[#fecaca] hover:bg-[#fca5a5] text-[#991b1b] rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[18px]">block</span>
                Reject
              </button>
            </div>
          </div>

          {/* Clarification Chat */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Clarification Chat</h3>
            <div className="space-y-4 mb-4 max-h-[400px] overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-[#777587] text-center py-4">No messages yet</p>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-3 ${msg.sender?.id === selectedTask.assignee?.id ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${msg.sender?.id === selectedTask.assignee?.id ? 'bg-[#4f46e5]' : msg.is_ai ? 'bg-[#7c3aed]' : 'bg-[#3525cd]'}`}>
                      {msg.is_ai ? 'AI' : msg.sender?.name ? msg.sender.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'}
                    </div>
                    <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.is_ai ? 'bg-[#eef2ff] text-[#131b2e] border border-[#c7d2fe]' : msg.sender?.id === selectedTask.assignee?.id ? 'bg-[#f2f3ff] text-[#131b2e]' : 'bg-[#e7e9ff] text-[#131b2e]'}`}>
                      {msg.is_ai && <p className="text-[10px] font-bold text-[#4f46e5] mb-1 uppercase tracking-wider">AI Suggestion</p>}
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
                placeholder={`Ask ${selectedTask.assignee?.name || 'the member'} for clarification`}
                className="flex-1 px-4 py-2 border border-[#c7c4d8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3525cd] text-[#131b2e]"
              />
              <button onClick={() => handleSendMessage()} className="px-4 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
          </div>
        </div>

        {/* Approve Modal */}
        {showApproveModal && (
          <div className="fixed inset-0 bg-[#000000]/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
              <div className="p-6 border-b border-[#c7c4d8]">
                <h3 className="text-xl font-bold text-[#131b2e]">Approve Task</h3>
                <p className="text-sm text-[#464555] mt-1">Are you sure? This action cannot be undone.</p>
              </div>
              <div className="p-6 border-t border-[#c7c4d8] flex gap-3">
                <button onClick={() => setShowApproveModal(false)} className="flex-1 px-4 py-2 border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#464555] rounded-lg font-medium transition-colors">Cancel</button>
                <button onClick={handleApprove} className="flex-1 px-4 py-2 bg-[#bbf7d0] hover:bg-[#86efac] text-[#166534] rounded-lg font-medium transition-colors">Confirm Approve</button>
              </div>
            </div>
          </div>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-[#000000]/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-[#c7c4d8]">
                <h3 className="text-xl font-bold text-[#131b2e]">Reject Task</h3>
                <p className="text-sm text-[#464555] mt-1">Provide a reason. AI can draft one based on the triage analysis.</p>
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
                  <input type="date" value={correctionDeadline} readOnly className="w-full px-4 py-2 bg-[#f8f9ff] border border-[#c7c4d8] rounded-lg text-[#464555] cursor-not-allowed" />
                </div>
                <button onClick={handleDraftRejection} disabled={draftLoading} className="w-full px-4 py-2 bg-[#eef2ff] hover:bg-[#e0e7ff] text-[#3525cd] rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                  {draftLoading ? (
                    <><span className="w-4 h-4 border-2 border-[#c7c4d8] border-t-[#3525cd] rounded-full animate-spin" />Drafting from AI analysis...</>
                  ) : (
                    <><span className="material-symbols-outlined text-[16px]">psychology</span>Draft from AI Analysis</>
                  )}
                </button>
                <p className="text-xs text-[#777587] mt-1">{draftsUsedToday}/{MAX_DAILY_DRAFTS} AI drafts used today</p>
              </div>
              <div className="p-6 border-t border-[#c7c4d8] flex gap-3">
                <button onClick={() => setShowRejectModal(false)} className="flex-1 px-4 py-2 border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#464555] rounded-lg font-medium transition-colors">Cancel</button>
                <button onClick={handleSubmitRejection} className="flex-1 px-4 py-2 bg-[#fecaca] hover:bg-[#fca5a5] text-[#991b1b] rounded-lg font-medium transition-colors">Submit Rejection</button>
              </div>
            </div>
          </div>
        )}
      </main>
    )
  }

  // ── List View ───────────────────────────────────────────────────────────────
  return (
    <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-4xl font-bold text-[#131b2e] mb-1">Review Panel</h2>
            <p className="text-lg text-[#464555]">Review submitted tasks and provide feedback.</p>
          </div>
          {queue.filter(t => t.completion?.status !== 'approved' && t.completion?.status !== 'rejected').length > 0 && (
            <div className="text-sm text-[#464555]">
              {queue.filter(t => t.completion?.status !== 'approved' && t.completion?.status !== 'rejected').length} task{queue.length !== 1 ? 's' : ''} awaiting review
            </div>
          )}
        </div>
        <ReviewQueueList queue={queue} onTaskSelect={handleTaskSelect} />
      </div>
    </main>
  )
}
