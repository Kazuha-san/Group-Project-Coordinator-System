import { useCallback, useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi, taskApi } from '@/services/api'
import { setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'
import { isTaskComplete, isTaskOverdue } from '@/lib/taskStatus'
import { getCache, setCache } from '@/lib/cache'

// ─── Helpers ────────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'
}

function formatRelativeTime(dateStr) {
  if (!dateStr) return '—'
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff}m ago`
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
  return `${Math.floor(diff / 1440)}d ago`
}

function getDaysUntil(dateStr) {
  if (!dateStr) return null
  return Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24))
}

// ─── Radial progress (SVG) ───────────────────────────────────────────────────
function RadialProgress({ pct = 0, size = 140, stroke = 10, color = '#4f46e5' }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e9e9f0" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
    </svg>
  )
}

// ─── Mini sparkline ──────────────────────────────────────────────────────────
function Sparkline({ value = 0, color = '#4f46e5', count = 7 }) {
  const bars = useMemo(() => {
    const base = Math.max(2, Math.round(value / 12))
    return Array.from({ length: count }, (_, i) => {
      const wave = Math.sin((i / count) * Math.PI * 1.5) * 2
      return Math.max(1, Math.min(10, base + wave + (i % 2 === 0 ? 1 : -0.5)))
    })
  }, [value, count])
  const max = Math.max(...bars, 1)
  return (
    <div className="flex items-end gap-0.5 h-6">
      {bars.map((h, i) => (
        <div key={i} className="flex-1 rounded-t-sm"
          style={{ height: `${(h / max) * 100}%`, backgroundColor: color, opacity: 0.2 + (i / count) * 0.8 }} />
      ))}
    </div>
  )
}

// ─── Score bar ───────────────────────────────────────────────────────────────
function ScoreBar({ label, value = 0, color = '#4f46e5', hint = '' }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs font-semibold text-[#515f74] uppercase tracking-wide">{label}</span>
        <span className="text-sm font-bold" style={{ color }}>{value}%</span>
      </div>
      <div className="h-2 bg-[#e9e9f0] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
      {hint && <p className="text-[10px] text-[#6b7280]">{hint}</p>}
    </div>
  )
}

// ─── Priority badge ──────────────────────────────────────────────────────────
function PriorityBadge({ priority = '' }) {
  const p = priority.toLowerCase()
  const cfg = p === 'high'   ? { bg: 'bg-[#fef2f2]', text: 'text-[#ba1a1a]',  border: 'border-[#fecaca]',  label: 'High' }
            : p === 'medium' ? { bg: 'bg-[#fffbeb]', text: 'text-[#92400e]',  border: 'border-[#fde68a]',  label: 'Med' }
            :                  { bg: 'bg-[#f0fdf4]', text: 'text-[#059669]',  border: 'border-[#bbf7d0]',  label: 'Low' }
  return (
    <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      {cfg.label}
    </span>
  )
}

// ─── Status dot ─────────────────────────────────────────────────────────────
function StatusDot({ status = '' }) {
  const s = (status || '').toLowerCase()
  const color = s === 'done' || s === 'completed' ? '#059669'
              : s === 'in_progress' || s === 'in progress' ? '#4f46e5'
              : '#6b7280'
  const label = s === 'done' || s === 'completed' ? 'Done'
              : s === 'in_progress' || s === 'in progress' ? 'In Progress'
              : 'To Do'
  return (
    <div className="flex items-center gap-1">
      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-[10px] font-semibold" style={{ color }}>{label}</span>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
const MEMBER_SUMMARY_TTL = 10 * 60 * 1000 // 10 minutes
const getMemberSummaryKey = (projectId) => `nexus_summary_member_${projectId}`

// ────────────────────────────────────────────────────────────────────────────
export default function TeamOverview() {
  const {
    user,
    assignedTasksList,
    dashboardStats,
    memberProgress,
    conflictList,
    unreadWhisperCount,
    fetchTasksForProject,
  } = useApp()

  const { projectId } = useParams()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [taskSummaries, setTaskSummaries]     = useState(() => {
    if (!projectId) return []
    return getCache(getMemberSummaryKey(projectId)) || []
  })
  const [loadingSummary, setLoadingSummary]   = useState(false)
  const [cooldownLeft, setCooldownLeft]       = useState(0)
  const { tokenUsage, fetchTokenUsage } = useApp()
  const dailyRemaining = tokenUsage?.usage?.task_summary?.remaining ?? 0

  // ── Derived task stats ───────────────────────────────────────────────────
  const tasks     = assignedTasksList || []
  const done      = tasks.filter(isTaskComplete).length
  const inProg    = tasks.filter(t => (t.status || '').toLowerCase().includes('progress')).length
  const todo      = tasks.filter(t => (t.status || '').toLowerCase() === 'todo' || t.status === 'To Do').length
  const total     = tasks.length
  const pct       = total > 0 ? Math.round((done / total) * 100) : 0

  // Overdue tasks
  const overdue = tasks.filter(t => isTaskOverdue(t)).length

  // ── My conflicts ─────────────────────────────────────────────────────────
  const myConflicts = (conflictList || []).filter(c =>
    c.raised_by === user?.id || c.against === user?.id
  )
  const openConflicts = myConflicts.filter(c => c.status !== 'resolved').length

  // ── User progress scores ─────────────────────────────────────────────────
  const userProgress = useMemo(() => {
    if (!memberProgress) return null
    const arr = Array.isArray(memberProgress) ? memberProgress : (memberProgress.members || [])
    return arr.find(m => m.user_id === user?.id || m.id === user?.id) || null
  }, [memberProgress, user])

  // ── Upcoming deadlines (my tasks) ────────────────────────────────────────
  const upcomingTasks = useMemo(() => {
    return tasks
      .filter(t => t.due_date && !isTaskComplete(t))
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 4)
  }, [tasks])

  // ── Cooldown timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!projectId) return
    const update = () => setCooldownLeft(timeRemaining('member_summary', projectId, user?.id))
    update()
    const t = setInterval(update, 1000)
    return () => clearInterval(t)
  }, [projectId, user?.id])
  // ── Load cached summary when projectId changes ────────────────────────────
  useEffect(() => {
    if (!projectId) return
    const cached = getCache(getMemberSummaryKey(projectId))
    setTaskSummaries(cached || [])
  }, [projectId])
  // ── Generate personal summary ────────────────────────────────────────────
  const handleGenerateSummary = useCallback(async () => {
    if (!projectId || loadingSummary || cooldownLeft > 0) return
    if (dailyRemaining === 0) {
      showToast('Daily AI call limit reached for today.', 'error')
      return
    }
    setLoadingSummary(true)
    setCooldown('member_summary', projectId, user?.id)
    setCooldownLeft(timeRemaining('member_summary', projectId, user?.id))
    try {
      const res = await aiApi.getSummary(projectId, { summaryType: 'member' })
      setTaskSummaries(res.task_summaries || [])
      setCache(getMemberSummaryKey(projectId), res.task_summaries || [], MEMBER_SUMMARY_TTL)
      showToast('Personal summary generated!', 'success')
      
      // Refresh token usage after AI call
      fetchTokenUsage(projectId).catch(() => {})
    } catch (err) {
      const message = err?.message || 'Failed to generate summary.'
      showToast(message, 'error')
    } finally {
      setLoadingSummary(false)
    }
  }, [projectId, loadingSummary, cooldownLeft, showToast, fetchTokenUsage])

  const handleActiveTaskClick = useCallback(async (task) => {
    try {
      if (task?.status === 'todo') {
        await taskApi.updateStatus(task.id, 'in_progress')
        // Refresh global task list so leader views update immediately
        try { await fetchTasksForProject(projectId) } catch (e) { /* ignore */ }
      }
    } catch (err) {
      console.warn('Failed to auto-transition task to in_progress from overview:', err)
    } finally {
      navigate('../tasks')
    }
  }, [navigate, fetchTasksForProject, projectId])

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-[#f2f3ff] border-2 border-[#c7c4d8] flex items-center justify-center text-lg font-bold text-[#4f46e5]">
          {getInitials(user?.name || '')}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-[#131b2e]">{user?.name || 'Member'}</h2>
          <p className="text-sm text-[#515f74]">Personal progress &amp; activity overview</p>
        </div>
        {/* Notification pills */}
        <div className="ml-auto flex gap-2">
          {openConflicts > 0 && (
            <span className="text-xs font-bold bg-[#fef2f2] text-[#ba1a1a] border border-[#fecaca] px-3 py-1 rounded-full">
              {openConflicts} open conflict{openConflicts > 1 ? 's' : ''}
            </span>
          )}
          {unreadWhisperCount > 0 && (
            <span className="text-xs font-bold bg-[#f2f3ff] text-[#4f46e5] border border-[#c7c4d8] px-3 py-1 rounded-full">
              {unreadWhisperCount} unread
            </span>
          )}
          {overdue > 0 && (
            <span className="text-xs font-bold bg-[#fffbeb] text-[#92400e] border border-[#fde68a] px-3 py-1 rounded-full">
              {overdue} overdue
            </span>
          )}
        </div>
      </div>

      {/* ── ROW 1: Progress hero + stat cards ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Radial progress hero */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#f2f3ff] rounded-full opacity-60" />
          <div className="relative flex items-center justify-center mb-4">
            <RadialProgress pct={pct} size={140} stroke={12} color="#4f46e5" />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-[#131b2e]">{pct}%</span>
              <span className="text-xs text-[#6b7280]">complete</span>
            </div>
          </div>
          <p className="text-sm font-semibold text-[#131b2e] mb-1">My Task Progress</p>
          <p className="text-xs text-[#6b7280]">{done} of {total} tasks done</p>

          {/* Mini task breakdown bar */}
          {total > 0 && (
            <div className="w-full mt-4">
              <div className="flex w-full h-2 rounded-full overflow-hidden">
                <div className="bg-[#4f46e5]" style={{ width: `${(done / total) * 100}%` }} />
                <div className="bg-[#6750a4]" style={{ width: `${(inProg / total) * 100}%` }} />
                <div className="bg-[#e9e9f0]" style={{ width: `${(todo / total) * 100}%` }} />
              </div>
              <div className="flex justify-between text-[9px] text-[#6b7280] mt-1">
                <span>{done} done</span>
                <span>{inProg} in progress</span>
                <span>{todo} todo</span>
              </div>
            </div>
          )}
        </div>

        {/* Stat cards grid */}
        <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              label: 'Tasks Assigned',
              value: total,
              sub: `${total - done} remaining`,
              accent: '#4f46e5',
              icon: 'assignment',
            },
            {
              label: 'Completed',
              value: done,
              sub: `${pct}% done`,
              accent: '#059669',
              icon: 'task_alt',
            },
            {
              label: 'Overdue',
              value: overdue,
              sub: overdue === 0 ? 'All on track' : 'Needs attention',
              accent: overdue > 0 ? '#ba1a1a' : '#6b7280',
              icon: 'schedule',
            },
          ].map((card, i) => (
            <div key={i} className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-4 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ backgroundColor: card.accent }} />
              <div className="flex justify-between items-start mb-2">
                <span className="material-symbols-outlined text-base" style={{ color: card.accent }}>{card.icon}</span>
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: card.accent }}>{card.value}</p>
                <p className="text-xs font-medium text-[#131b2e] mt-0.5">{card.label}</p>
                <p className="text-[10px] text-[#6b7280] mt-0.5">{card.sub}</p>
              </div>
              <div className="mt-2">
                <Sparkline value={card.value} color={card.accent} />
              </div>
            </div>
          ))}

          {/* Upcoming deadlines mini-list */}
          <div className="col-span-2 md:col-span-3 lg:col-span-3 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-4">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-semibold text-[#131b2e] uppercase tracking-wide">My Upcoming Deadlines</span>
              <button onClick={() => navigate('../tasks')} className="text-[10px] font-bold text-[#4f46e5] hover:underline">
                View Tasks →
              </button>
            </div>
            {upcomingTasks.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {upcomingTasks.map((t, i) => {
                  const days = getDaysUntil(t.due_date)
                  const isOverdue = days !== null && days < 0
                  const isUrgent  = days !== null && days >= 0 && days <= 3
                  return (
                    <div key={i} className={`rounded-lg p-3 border text-center ${
                      isOverdue ? 'bg-[#fef2f2] border-[#fecaca]' :
                      isUrgent  ? 'bg-[#fffbeb] border-[#fde68a]' :
                                  'bg-[#f9fafb] border-[#e9e9f0]'
                    }`}>
                      <p className="text-xs font-medium text-[#131b2e] truncate mb-1">{t.title}</p>
                      <p className={`text-sm font-bold ${isOverdue ? 'text-[#ba1a1a]' : isUrgent ? 'text-[#92400e]' : 'text-[#4f46e5]'}`}>
                        {isOverdue ? `${Math.abs(days)}d late` : days === 0 ? 'Today' : `${days}d left`}
                      </p>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-[#6b7280] text-center py-2">No upcoming deadlines — you're clear!</p>
            )}
          </div>
        </div>
      </div>

      {/* ── ROW 2: Score breakdown + Active tasks ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Score breakdown */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
          <h3 className="text-sm font-semibold text-[#131b2e] mb-4">Performance Scores</h3>
          {userProgress ? (
            <div className="space-y-4">
              <ScoreBar
                label="Task Completion"
                value={userProgress.task_completion_rate || 0}
                color="#4f46e5"
                hint="Tasks completed vs assigned"
              />
              <ScoreBar
                label="Verification Health"
                value={userProgress.verification_health || 0}
                color="#6750a4"
                hint="Quality of verified work"
              />
              {/* Combined score */}
              <div className="pt-3 border-t border-[#e9e9f0]">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold text-[#131b2e] uppercase tracking-wide">Combined Score</span>
                  <span className="text-xl font-bold text-[#4f46e5]">{userProgress.combined_score || 0}%</span>
                </div>
                <div className="h-3 bg-[#e9e9f0] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${userProgress.combined_score || 0}%`,
                      background: 'linear-gradient(90deg, #6750a4, #4f46e5)'
                    }}
                  />
                </div>
                <p className="text-[10px] text-[#6b7280] mt-1">Weighted blend of all scores</p>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#e9e9f0]">
                <span className="text-xs text-[#6b7280]">Tasks</span>
                <span className="text-xs font-bold text-[#131b2e]">
                  {userProgress.completed || done} / {userProgress.total || total}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Placeholder bars */}
              {['Task Completion', 'Verification Health', 'GitHub Activity'].map(l => (
                <div key={l} className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs text-[#6b7280] uppercase tracking-wide">{l}</span>
                    <span className="text-xs text-[#6b7280]">—</span>
                  </div>
                  <div className="h-2 bg-[#e9e9f0] rounded-full" />
                </div>
              ))}
              <p className="text-xs text-[#6b7280] text-center pt-2">
                Generate a summary to see your scores
              </p>
            </div>
          )}
        </div>

        {/* Active tasks */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-[#131b2e]">Active Tasks</h3>
            <button onClick={() => navigate('../tasks')} className="text-xs font-bold text-[#4f46e5] hover:underline">
              Open Task Board →
            </button>
          </div>
          {tasks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {tasks.map((t, i) => {
                const days = getDaysUntil(t.due_date)
                const isOverdue = days !== null && days < 0 && (t.status || '').toLowerCase() !== 'done'
                return (
                  <div
                      key={i}
                      onClick={() => handleActiveTaskClick(t)}
                      className={`p-3 rounded-lg border cursor-pointer hover:shadow-sm transition-all group ${
                      isOverdue ? 'border-[#fecaca] bg-[#fef2f2]' : 'border-[#e9e9f0] bg-[#f9fafb] hover:border-[#c7c4d8]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <PriorityBadge priority={t.priority || 'low'} />
                      <StatusDot status={t.status || ''} />
                    </div>
                    <p className="text-sm font-semibold text-[#131b2e] mb-1 group-hover:text-[#4f46e5] transition-colors line-clamp-1">
                      {t.title}
                    </p>
                    {t.description && (
                      <p className="text-xs text-[#6b7280] line-clamp-1 mb-2">{t.description}</p>
                    )}
                    {t.due_date && (
                      <div className="flex items-center gap-1 mt-1">
                        <span className="material-symbols-outlined text-[10px] text-[#6b7280]">calendar_today</span>
                        <span className={`text-[10px] font-medium ${isOverdue ? 'text-[#ba1a1a]' : 'text-[#6b7280]'}`}>
                          {isOverdue ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d left`}
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="material-symbols-outlined text-3xl text-[#c7c4d8] mb-2">assignment</span>
              <p className="text-sm text-[#6b7280]">No tasks assigned to you yet</p>
            </div>
          )}
        </div>
      </div>

      {/* ── ROW 3: AI Personal Summariser ───────────────────────────────── */}
      <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-base text-[#4f46e5]">auto_awesome</span>
              <h3 className="text-sm font-semibold text-[#131b2e]">Personal Task Summariser</h3>
              <span className="text-[10px] font-bold bg-[#f2f3ff] text-[#4f46e5] border border-[#c7c4d8] px-2 py-0.5 rounded-full">
                AI
              </span>
            </div>
            <p className="text-xs text-[#6b7280]">
              AI-generated status notes for every task assigned to you
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <button
              onClick={handleGenerateSummary}
              disabled={loadingSummary || cooldownLeft > 0 || dailyRemaining === 0}
              className="flex items-center gap-2 px-4 py-2 bg-[#4f46e5] text-white rounded-xl text-sm font-semibold hover:bg-[#4338ca] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span className={`material-symbols-outlined text-base ${loadingSummary ? 'animate-spin' : ''}`}>
                {loadingSummary ? 'progress_activity' : 'summarize'}
              </span>
              {loadingSummary ? 'Generating…' : cooldownLeft > 0 ? formatCooldown(cooldownLeft) : 'Generate Summary'}
            </button>
          </div>
        </div>

        {taskSummaries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {taskSummaries.map((task, i) => (
              <div key={task.task_id || i} className="rounded-lg border border-[#e9e9f0] bg-[#f9fafb] p-4">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-semibold text-[#131b2e] flex-1 pr-2">{task.title}</p>
                  <span className="text-[9px] font-bold bg-[#f2f3ff] text-[#4f46e5] border border-[#c7c4d8] px-1.5 py-0.5 rounded flex-shrink-0">
                    AI
                  </span>
                </div>
                {task.summary && (
                  <p className="text-xs text-[#515f74] leading-relaxed mb-2">{task.summary}</p>
                )}
                {task.status && (
                  <p className="text-xs text-[#131b2e] leading-relaxed border-t border-[#e9e9f0] pt-2 mt-2">
                    {task.status}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-[#f9fafb] p-8 text-center">
            <span className="material-symbols-outlined text-3xl text-[#c7c4d8] mb-2 block">summarize</span>
            <p className="text-sm text-[#6b7280]">
              Hit "Generate Summary" to get AI-written status notes for each of your tasks
            </p>
          </div>
        )}
      </div>

    </div>
  )
}
