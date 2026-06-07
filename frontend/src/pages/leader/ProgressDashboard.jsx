import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

// ─── Helpers ────────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'
}

function getDaysRemaining(deadline) {
  if (!deadline) return null
  const diff = new Date(deadline) - new Date()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function formatDate(dateStr) {
  if (!dateStr) return { month: '—', day: '—' }
  const d = new Date(dateStr)
  return {
    month: d.toLocaleString('default', { month: 'short' }).toUpperCase(),
    day: d.getDate()
  }
}

// ─── Mini Sparkline (pure divs, no lib) ─────────────────────────────────────
function Sparkline({ value = 0, color = '#4f46e5', count = 7 }) {
  const bars = useMemo(() => {
    const base = Math.max(2, Math.round(value / 12))
    return Array.from({ length: count }, (_, i) => {
      const wave = Math.sin((i / count) * Math.PI * 2) * 2
      return Math.max(1, Math.min(10, base + wave + (Math.random() * 2 - 1)))
    })
  }, [value, count])
  const max = Math.max(...bars)
  return (
    <div className="flex items-end gap-0.5 h-8">
      {bars.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-t-sm transition-all"
          style={{ height: `${(h / max) * 100}%`, backgroundColor: color, opacity: 0.15 + (i / count) * 0.85 }}
        />
      ))}
    </div>
  )
}

// ─── Donut chart (pure CSS, no lib) ─────────────────────────────────────────
function DonutChart({ segments, size = 120, strokeWidth = 14 }) {
  const r = (size - strokeWidth) / 2
  const circ = 2 * Math.PI * r
  const cx = size / 2
  const cy = size / 2
  let offset = 0
  const total = segments.reduce((s, seg) => s + seg.value, 0)

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      {/* Track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e9e9f0" strokeWidth={strokeWidth} />
      {segments.map((seg, i) => {
        const pct = total > 0 ? seg.value / total : 0
        const dash = pct * circ
        const gap = circ - dash
        const el = (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset * circ / (total || 1)}
            strokeLinecap="round"
          />
        )
        offset += seg.value
        return el
      })}
    </svg>
  )
}

// ─── Horizontal stacked bar ──────────────────────────────────────────────────
function StackedBar({ segments, height = 32 }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  return (
    <div className="flex w-full overflow-hidden rounded-full" style={{ height }}>
      {total === 0
        ? <div className="flex-1 bg-[#e9e9f0]" />
        : segments.map((seg, i) => {
            const w = (seg.value / total) * 100
            if (w === 0) return null
            return (
              <div
                key={i}
                style={{ width: `${w}%`, backgroundColor: seg.color }}
                className={`h-full ${i === 0 ? 'rounded-l-full' : ''} ${i === segments.length - 1 ? 'rounded-r-full' : ''}`}
              />
            )
          })
      }
    </div>
  )
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-[#f2f3ff] rounded-xl ${className}`} />
}

// ─── Health config ───────────────────────────────────────────────────────────
const HEALTH = {
  on_track:  { label: 'On Track',        bg: 'bg-[#f0fdf4]', border: 'border-[#bbf7d0]', color: '#059669' },
  behind:    { label: 'Behind Schedule', bg: 'bg-[#fffbeb]', border: 'border-[#fde68a]', color: '#92400e' },
  at_risk:   { label: 'At Risk',         bg: 'bg-[#fffbeb]', border: 'border-[#fde68a]', color: '#d97706' },
  critical:  { label: 'Critical',        bg: 'bg-[#fef2f2]', border: 'border-[#fecaca]', color: '#ba1a1a' },
  default:   { label: 'Loading…',        bg: 'bg-[#f2f3ff]', border: 'border-[#c7c4d8]', color: '#6b7280' },
}

// ────────────────────────────────────────────────────────────────────────────
export default function ProgressDashboard() {
  const {
    dashboardStats,
    upcomingDeadlines: dashboardDeadlines,
    activeProjectId,
    getProjectById,
    fetchProjectDashboard,
    fetchMemberProgress,
    memberProgress,
  } = useApp()

  const [loading, setLoading] = useState(true)

  const {
    tasksCompleted = 0,
    totalTasks = 0,
    activeBlockers = 0,
    overallProgress = 0,
    statusCounts = {},
  } = dashboardStats || {}

  const todo       = statusCounts.todo        || 0
  const inProgress = statusCounts.in_progress || 0
  const done       = statusCounts.done        || 0

  useEffect(() => {
    if (!activeProjectId) return
    setLoading(true)
    Promise.all([
      fetchProjectDashboard(activeProjectId),
      fetchMemberProgress(activeProjectId),
    ]).finally(() => setLoading(false))
  }, [activeProjectId, fetchProjectDashboard, fetchMemberProgress])

  const project      = getProjectById(activeProjectId) || {}
  const daysLeft     = getDaysRemaining(project.deadline)
  const deadlines    = dashboardDeadlines || []

  // Health
  const health = useMemo(() => {
    if (overallProgress < 40 || activeBlockers > 5) return 'critical'
    if ((daysLeft !== null && daysLeft < 7 && overallProgress < 50) || activeBlockers > 2) return 'at_risk'
    if (overallProgress < 60) return 'behind'
    return 'on_track'
  }, [overallProgress, activeBlockers, daysLeft])

  const hCfg = HEALTH[health] || HEALTH.default

  // Member rows
  const memberRows = useMemo(() => {
    if (!memberProgress?.members?.length) return []
    return memberProgress.members.map(m => ({
      name: m.name || 'Unknown',
      role: m.role || 'member',
      assigned: m.total || 0,
      done: m.completed || 0,
      overdue: m.overdue || 0,
      combined_score: m.combined_score || 0,
      task_completion_rate: m.task_completion_rate || 0,
      verification_health: m.verification_health || 0,
      github_activity_index: m.github_activity_index || null,
    }))
  }, [memberProgress])

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-5">
      <div><Skeleton className="h-9 w-36 mb-2" /><Skeleton className="h-4 w-56" /></div>
      <Skeleton className="h-20" />
      <Skeleton className="h-32" />
      <div className="grid grid-cols-4 gap-5"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
      <div className="grid grid-cols-2 gap-5"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
      <Skeleton className="h-72" />
    </div>
  )

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-5">

      {/* Page header */}
      <div>
        <h2 className="text-3xl font-bold text-[#131b2e]">Overview</h2>
        <p className="text-sm text-[#515f74] mt-1">Live project status and team workload</p>
      </div>

      {/* ── HERO: Overall Project Score bar ─────────────────────────────── */}
      <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
        <div className="flex justify-between items-center mb-3">
          <div>
            <span className="text-sm font-semibold text-[#131b2e]">Overall Project Score</span>
            <span className="ml-2 text-xs text-[#6b7280]">Weighted formula · GitHub + tasks + deadlines</span>
          </div>
          <span className="text-xl font-bold text-[#4f46e5]">{overallProgress}%</span>
        </div>
        {/* Bar */}
        <div className="relative w-full h-5 bg-[#e9e9f0] rounded-full overflow-visible mb-6">
          <div
            className="absolute left-0 top-0 h-full bg-[#4f46e5] rounded-full transition-all duration-700 flex items-center justify-end"
            style={{ width: `${Math.max(overallProgress, 2)}%` }}
          >
            {overallProgress > 8 && (
              <span className="text-[10px] font-bold text-white pr-2">{overallProgress}%</span>
            )}
          </div>
          {/* Tick marks */}
          {[
            { pct: 25, label: 'Quarter' },
            { pct: 50, label: 'Halfway' },
            { pct: 75, label: 'Final Stretch' },
          ].map(({ pct, label }) => (
            <div
              key={pct}
              className="absolute top-0 flex flex-col items-center pointer-events-none"
              style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-px h-5 bg-white/60" />
              <span className="text-[10px] text-[#6b7280] mt-1 whitespace-nowrap">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── HEALTH BANNER ────────────────────────────────────────────────── */}
      <div className={`rounded-xl border p-5 ${hCfg.bg} ${hCfg.border}`}>
        <div className="flex items-center gap-6">
          {/* Left: label */}
          <div className="min-w-[140px]">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: hCfg.color }} />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: hCfg.color }}>
                Health Status
              </span>
            </div>
            <p className="text-2xl font-bold text-[#131b2e]">{hCfg.label}</p>
            <p className="text-sm text-[#515f74] mt-0.5 truncate max-w-[130px]">{project.name || '—'}</p>
          </div>

          {/* Center: race-track bar */}
          <div className="flex-1">
            <div className="flex justify-between text-[10px] text-[#6b7280] mb-1.5">
              <span>Project Start</span>
              <span>Deadline</span>
            </div>
            <div className="relative w-full h-5 bg-white/60 rounded-full overflow-hidden border border-white/40">
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.max(overallProgress, 2)}%`, backgroundColor: hCfg.color, opacity: 0.85 }}
              />
              {[25, 50, 75].map(p => (
                <div key={p} className="absolute top-0 w-px h-full bg-white/50" style={{ left: `${p}%` }} />
              ))}
            </div>
            <div className="flex gap-6 mt-3">
              <div>
                <p className="text-[10px] text-[#6b7280]">Completed</p>
                <p className="text-sm font-bold text-[#059669]">{tasksCompleted} tasks</p>
              </div>
              <div>
                <p className="text-[10px] text-[#6b7280]">Remaining</p>
                <p className="text-sm font-bold text-[#131b2e]">{totalTasks - tasksCompleted} tasks</p>
              </div>
              <div>
                <p className="text-[10px] text-[#6b7280]">Blockers</p>
                <p className="text-sm font-bold" style={{ color: activeBlockers > 0 ? '#f59e0b' : '#059669' }}>
                  {activeBlockers}
                </p>
              </div>
            </div>
          </div>

          {/* Right: deadline */}
          <div className="text-right min-w-[110px]">
            {daysLeft !== null ? (
              <>
                <p
                  className="text-2xl font-bold"
                  style={{ color: daysLeft < 7 ? '#ba1a1a' : daysLeft < 14 ? '#d97706' : '#059669' }}
                >
                  {daysLeft}
                </p>
                <p className="text-xs text-[#6b7280]">days remaining</p>
              </>
            ) : (
              <p className="text-sm text-[#6b7280]">No deadline set</p>
            )}
          </div>
        </div>
      </div>

      {/* ── VITALS ROW ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Tasks Completed',
            value: `${tasksCompleted}/${totalTasks}`,
            sub: `${totalTasks - tasksCompleted} remaining`,
            accent: '#4f46e5',
            sparkVal: overallProgress,
          },
          {
            label: 'Overall Progress',
            value: `${overallProgress}%`,
            sub: overallProgress >= 75 ? 'Great pace!' : overallProgress >= 50 ? 'Halfway there' : 'Keep pushing',
            accent: '#059669',
            sparkVal: overallProgress,
          },
          {
            label: 'Active Blockers',
            value: activeBlockers,
            sub: activeBlockers === 0 ? 'All clear' : `${activeBlockers} need attention`,
            accent: activeBlockers > 0 ? '#f59e0b' : '#6b7280',
            sparkVal: activeBlockers,
          },
          {
            label: 'Days to Deadline',
            value: daysLeft ?? '—',
            sub: daysLeft === null ? 'No deadline' : daysLeft < 0 ? 'Overdue!' : daysLeft < 7 ? 'Due very soon' : 'On schedule',
            accent: daysLeft !== null && daysLeft < 7 ? '#ba1a1a' : daysLeft !== null && daysLeft < 14 ? '#f59e0b' : '#059669',
            sparkVal: Math.abs(daysLeft ?? 30),
          },
        ].map((card, i) => (
          <div key={i} className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-4 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ backgroundColor: card.accent }} />
            <p className="text-xs text-[#6b7280] mb-1 font-medium">{card.label}</p>
            <p className="text-3xl font-bold mb-0.5" style={{ color: card.accent }}>{card.value}</p>
            <p className="text-xs text-[#6b7280] mb-3">{card.sub}</p>
            <Sparkline value={card.sparkVal} color={card.accent} />
          </div>
        ))}
      </div>

      {/* ── TWO COLUMN ROW ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Task Distribution + Donut (3/5) */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
          <h3 className="text-sm font-semibold text-[#131b2e] mb-4">Task Distribution</h3>

          <div className="flex items-center gap-6">
            {/* Donut */}
            <div className="relative flex-shrink-0" style={{ width: 120, height: 120 }}>
              <DonutChart
                size={120}
                strokeWidth={14}
                segments={[
                  { value: todo,       color: '#c7c4d8' },
                  { value: inProgress, color: '#6750a4' },
                  { value: done,       color: '#4f46e5' },
                ]}
              />
              {/* Center label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-[#131b2e]">{totalTasks}</span>
                <span className="text-[10px] text-[#6b7280]">tasks</span>
              </div>
            </div>

            {/* Right side: stacked bar + legend */}
            <div className="flex-1">
              <StackedBar
                height={28}
                segments={[
                  { value: todo,       color: '#e9e9f0' },
                  { value: inProgress, color: '#6750a4' },
                  { value: done,       color: '#4f46e5' },
                ]}
              />
              <div className="flex flex-col gap-2 mt-4">
                {[
                  { label: 'To Do',       val: todo,       color: '#c7c4d8', textColor: '#6b7280' },
                  { label: 'In Progress', val: inProgress, color: '#6750a4', textColor: '#6750a4' },
                  { label: 'Done',        val: done,       color: '#4f46e5', textColor: '#4f46e5' },
                ].map(seg => (
                  <div key={seg.label} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="text-xs text-[#515f74] flex-1">{seg.label}</span>
                    <span className="text-xs font-bold" style={{ color: seg.textColor }}>{seg.val}</span>
                    <span className="text-[10px] text-[#6b7280] w-8 text-right">
                      {totalTasks > 0 ? `${Math.round((seg.val / totalTasks) * 100)}%` : '0%'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Velocity */}
          <div className="mt-4 pt-4 border-t border-[#e9e9f0]">
            <span className="text-[10px] uppercase tracking-widest font-semibold text-[#6b7280]">Team Velocity</span>
            <p className="text-sm text-[#515f74] mt-1">
              {done > 0
                ? `${done} tasks completed · ~${Math.max(1, Math.round(done / 4))} per week average`
                : 'No tasks completed yet · project just getting started'}
            </p>
          </div>
        </div>

        {/* Upcoming Deadlines (2/5) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-[#131b2e]">Upcoming Deadlines</h3>
            {deadlines.length > 0 && (
              <span className="text-xs font-bold bg-[#fef2f2] text-[#ba1a1a] border border-[#fecaca] px-2 py-0.5 rounded-lg">
                {deadlines.length} due
              </span>
            )}
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {deadlines.length > 0 ? deadlines.slice(0, 6).map((d, i) => {
              const days = d.days_remaining
              const { month, day } = formatDate(d.due_date || d.date)
              const isOverdue = days < 0
              const isUrgent  = days >= 0 && days <= 3
              const isWarning = days > 3 && days <= 7
              return (
                <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#f9fafb] border border-[#e9e9f0]">
                  <div className={`rounded-lg p-2 text-center min-w-[48px] ${isOverdue ? 'bg-[#fef2f2]' : isUrgent ? 'bg-[#fffbeb]' : 'bg-[#f2f3ff]'}`}>
                    <p className="text-[9px] font-bold uppercase text-[#6b7280]">{month}</p>
                    <p className={`text-lg font-bold leading-none ${isOverdue ? 'text-[#ba1a1a]' : 'text-[#4f46e5]'}`}>{day}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#131b2e] truncate">{d.title}</p>
                    <p className="text-[10px] text-[#6b7280] truncate">{d.team || 'Project milestone'}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg whitespace-nowrap ${
                    isOverdue ? 'bg-[#fef2f2] text-[#ba1a1a]' :
                    isUrgent  ? 'bg-[#fffbeb] text-[#92400e]' :
                    isWarning ? 'bg-[#fffbeb] text-[#92400e]' :
                                'bg-[#f0fdf4] text-[#059669]'
                  }`}>
                    {isOverdue ? 'Overdue' : days === 0 ? 'Today' : `${days}d`}
                  </span>
                </div>
              )
            }) : (
              <p className="text-sm text-[#6b7280] text-center py-8">No upcoming deadlines</p>
            )}
          </div>
        </div>
      </div>

      {/* ── MEMBER WORKLOAD ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[#131b2e]">Member Workload</h3>
          <p className="text-xs text-[#6b7280] mt-0.5">Task distribution across the team</p>
        </div>

        {memberRows.length > 0 ? (
          <div className="space-y-2">
            {memberRows.map((m, i) => {
              const pct      = m.combined_score || (m.assigned > 0 ? Math.round((m.done / m.assigned) * 100) : 0)
              const isLeader = m.role === 'leader'
              const status   = m.assigned === 0 ? { label: 'No Tasks',    bg: 'bg-[#f9fafb]',   text: 'text-[#6b7280]',  border: 'border-[#e9e9f0]' }
                             : m.done === m.assigned && m.assigned > 0
                                                  ? { label: 'Complete',   bg: 'bg-[#f0fdf4]',   text: 'text-[#059669]',  border: 'border-[#bbf7d0]' }
                             : m.overdue > 0      ? { label: 'Behind',     bg: 'bg-[#fef2f2]',   text: 'text-[#ba1a1a]',  border: 'border-[#fecaca]' }
                             : m.done > 0         ? { label: 'Active',     bg: 'bg-[#f2f3ff]',   text: 'text-[#4f46e5]',  border: 'border-[#c7c4d8]' }
                             :                      { label: 'Not Started', bg: 'bg-[#f9fafb]',   text: 'text-[#6b7280]',  border: 'border-[#e9e9f0]' }

              return (
                <div key={i} className="flex items-center gap-4 bg-[#f9fafb] rounded-lg px-4 py-3 border border-[#e9e9f0]">
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-[#f2f3ff] flex items-center justify-center text-xs font-bold text-[#4f46e5] flex-shrink-0">
                    {getInitials(m.name)}
                  </div>

                  {/* Name */}
                  <div className="min-w-[130px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#131b2e]">{m.name}</span>
                      {isLeader && (
                        <span className="text-[9px] font-bold bg-[#f2f3ff] text-[#4f46e5] px-1.5 py-0.5 rounded border border-[#c7c4d8]">
                          LEADER
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#6b7280] capitalize">{m.role}</span>
                  </div>

                  {/* Bar */}
                  <div className="flex-1">
                    <div className="flex justify-between text-[10px] text-[#6b7280] mb-1">
                      <span>{m.done}/{m.assigned} tasks</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#e9e9f0] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-[#4f46e5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Overdue */}
                  <div className="min-w-[60px] text-right">
                    {m.overdue > 0 && (
                      <span className="text-[10px] font-bold text-[#ba1a1a]">{m.overdue} overdue</span>
                    )}
                  </div>

                  {/* Status badge */}
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border ${status.bg} ${status.text} ${status.border}`}>
                    {status.label}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-[#6b7280] text-center py-8">No team members assigned yet</p>
        )}
      </div>

    </div>
  )
}
