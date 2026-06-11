import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'
import { getCache, setCache } from '@/lib/cache'
import { isTaskComplete } from '@/lib/taskStatus'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function getHealthStatus(overallProgress, expectedProgress, openConflicts) {
  if (openConflicts > 0 || (expectedProgress && overallProgress < expectedProgress - 20)) return 'critical'
  if (overallProgress < expectedProgress - 10) return 'at_risk'
  if (overallProgress < expectedProgress) return 'behind'
  return 'on_track'
}

function getHealthBadge(healthStatus) {
  const configs = {
    on_track:  { bg: '#f0fdf4', text: '#059669', label: 'On Track' },
    behind:    { bg: '#fffbeb', text: '#92400e', label: 'Behind Schedule' },
    at_risk:   { bg: '#fffbeb', text: '#92400e', label: 'At Risk' },
    critical:  { bg: '#fef2f2', text: '#ba1a1a', label: 'Critical' },
  }
  return configs[healthStatus] || configs.on_track
}

function getTodayDateString() {
  return new Date().toISOString().split('T')[0]
}

function getDaysRemaining(deadline) {
  if (!deadline) return null
  const diff = new Date(deadline) - new Date()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

const REPORT_REFRESH_LIMIT = 10

function getRemainingRefreshes(projectId) {
  const key = `nexus_report_refreshes_${projectId}_${getTodayDateString()}`
  const stored = localStorage.getItem(key)
  return Math.max(0, REPORT_REFRESH_LIMIT - (stored ? parseInt(stored, 10) : 0))
}

function incrementRefreshCount(projectId) {
  const key = `nexus_report_refreshes_${projectId}_${getTodayDateString()}`
  const current = parseInt(localStorage.getItem(key) || '0', 10)
  localStorage.setItem(key, String(Math.min(current + 1, REPORT_REFRESH_LIMIT)))
}

function getCachedReport(projectId) {
  try {
    const data = getCache(`nexus_ai_report_${projectId}`)
    return data || null
  } catch (e) { return null }
}

function cacheReport(projectId, data) {
  // Cache reports for 24 hours
  setCache(`nexus_ai_report_${projectId}`, data, 24 * 60 * 60 * 1000)
}

function downloadTxt(content, filename) {
  const blob = new Blob([content], { type: 'text/plain' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

// ─────────────────────────────────────────────
// Summary parsers
// ─────────────────────────────────────────────

function parseLeaderNextStep(summary) {
  if (!summary) return null
  const match = summary.match(/Leader next step\s*\n([\s\S]*?)(?=\n[A-Z][a-zA-Z ]+\n|\n[A-Z][a-z]+ [a-z]|$)/i)
  return match ? match[1].trim() : null
}

function parseSummarySection(summary, sectionName) {
  if (!summary) return null
  const regex = new RegExp(`${sectionName}\\s*\\n([\\s\\S]*?)(?=\\n[A-Z][a-zA-Z ]+\\n|\\n[A-Z][a-z]+ [a-z]|$)`, 'i')
  const match = summary.match(regex)
  return match ? match[1].trim() : null
}

function parseProjectMemory(summary) {
  if (!summary) return {}
  const recentlyCompleted = []
  const completedSection = summary.match(/Recently completed:\n([\s\S]*?)(?=\nProject health|\n[A-Z])/i)
  if (completedSection) {
    completedSection[1].split('\n').filter(l => l.trim().startsWith('-')).forEach(line => {
      const m = line.match(/- '(.+?)' by (.+)/)
      if (m) recentlyCompleted.push({ task: m[1], member: m[2] })
    })
  }
  return {
    recentlyCompleted,
    lastEvent:      summary.match(/Last event: (.+)/)?.[1]?.trim()      || null,
    lastBottleneck: summary.match(/Last bottleneck analysis found: (.+)/)?.[1]?.trim() || null,
  }
}

// ─────────────────────────────────────────────
// SkeletonCard
// ─────────────────────────────────────────────

function SkeletonCard({ height = 'h-32' }) {
  return <div className={`bg-[#f2f3ff] rounded-xl animate-pulse ${height}`} />
}

// ─────────────────────────────────────────────
// HealthVisual
// ─────────────────────────────────────────────

function HealthVisual({ overallProgress, expectedProgress, daysRemaining }) {
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-[#515f74]">
          <span>Actual</span><span>{overallProgress}% Complete</span>
        </div>
        <div className="w-full bg-[#f2f3ff] rounded-full h-3 overflow-hidden">
          <div className="bg-[#4f46e5] h-3 rounded-full transition-all duration-500" style={{ width: `${overallProgress}%` }} />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-[#515f74]">
          <span>Expected</span><span>{expectedProgress}% Expected</span>
        </div>
        <div className="w-full bg-[#f2f3ff] rounded-full h-3 overflow-hidden">
          <div className="bg-[#c7c4d8] h-3 rounded-full transition-all duration-500" style={{ width: `${expectedProgress}%` }} />
        </div>
      </div>
      <div className="flex gap-4 pt-2 border-t border-[#e9e9f0]">
        {[
          { val: `${overallProgress}%`, label: 'Complete' },
          { val: `${expectedProgress}%`, label: 'Expected' },
          { val: daysRemaining, label: 'Days Left' },
        ].map(({ val, label }) => (
          <div key={label} className="flex-1 text-center">
            <div className="text-sm font-bold text-[#131b2e]">{val}</div>
            <div className="text-xs text-[#6b7280]">{label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// LeaderNextStepCard
// ─────────────────────────────────────────────

function LeaderNextStepCard({ leaderNextStep, loading }) {
  if (!leaderNextStep && !loading) return null
  return (
    <div className="bg-gradient-to-br from-[#f2f3ff] to-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[#4f46e5] text-[24px]">lightbulb</span>
          <div>
            <h3 className="text-lg font-semibold text-[#131b2e]">Your Next Priority</h3>
            <p className="text-xs text-[#6b7280] mt-0.5">AI-powered guidance for moving forward</p>
          </div>
        </div>
        <span className="bg-[#4f46e5] text-white text-[10px] px-3 py-1 rounded-full font-medium">
          auto-generated
        </span>
      </div>
      {loading ? (
        <div className="space-y-3">
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-3/4" />
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-full" />
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-5/6" />
        </div>
      ) : (
        <p className="text-base leading-relaxed text-[#131b2e] text-justify">
          {leaderNextStep}
        </p>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// ProjectCalendar  (proper month grid)
// ─────────────────────────────────────────────

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS   = ['January','February','March','April','May','June','July','August','September','October','November','December']

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth()    === b.getMonth()    &&
         a.getDate()     === b.getDate()
}

function isoToDate(str) {
  if (!str) return null
  const d = new Date(str)
  return isNaN(d) ? null : d
}

// ─────────────────────────────────────────────
// TeamPerformance
// ─────────────────────────────────────────────

function TeamPerformance({ memberProgress }) {
  if (!memberProgress?.length) {
    return (
      <div className="rounded-xl border border-[#c7c4d8] bg-white p-6 text-center text-sm text-[#515f74]">
        Team performance data will appear once members have tasks.
      </div>
    )
  }
  return (
    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
      {memberProgress.map((member, i) => {
        const totalTasks = member.totalTasks || member.total || 0
        const completedTasks = member.completedTasks || member.completed || 0
        const overdueTasks = member.overdueTasks || 0
        const pct       = member.combined_score || (totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0)
        const hasOverdue = overdueTasks > 0
        const statusText  = pct === 100 ? 'Complete' : hasOverdue ? 'Behind' : totalTasks === 0 ? 'No tasks' : 'On Track'
        const statusColor = pct === 100 ? 'text-[#059669]' : hasOverdue ? 'text-[#92400e]' : totalTasks === 0 ? 'text-[#6b7280]' : 'text-[#4f46e5]'
        return (
          <div key={i} className="min-w-[200px] bg-white border border-[#c7c4d8] rounded-xl p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-[#131b2e] text-sm truncate pr-1">{member.name}</span>
              {member.role === 'leader' && (
                <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full flex-shrink-0">Leader</span>
              )}
            </div>
            <div className="text-xs text-[#515f74] mb-2">{completedTasks} / {totalTasks} tasks</div>
            <div className="w-full bg-[#f2f3ff] rounded-full h-1.5 mb-2 overflow-hidden">
              <div className="bg-[#4f46e5] h-1.5 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            {hasOverdue && <div className="text-xs font-medium text-[#ba1a1a] mb-1">{overdueTasks} overdue</div>}
            <div className={`text-xs font-medium ${statusColor}`}>{statusText}</div>
          </div>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────
// BottleneckReport
// ─────────────────────────────────────────────

function BottleneckReport({ bottlenecks, serviceUnavailable, message }) {
  if (serviceUnavailable) {
    return (
      <div className="bg-[#fef2f2] border border-[#fecaca] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#ba1a1a] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">error</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#ba1a1a]">Bottleneck Analysis Unavailable</h4>
          <p className="text-sm text-[#92400e]">The AI bottleneck analysis could not be loaded right now.</p>
          {message && <p className="text-xs text-[#6b7280] mt-1">{message}</p>}
        </div>
      </div>
    )
  }

  if (!bottlenecks?.length) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#059669]">All Clear</h4>
          <p className="text-sm text-[#065f46]">No bottlenecks detected. Your project is running smoothly!</p>
        </div>
      </div>
    )
  }
  const highCount   = bottlenecks.filter(b => b.severity?.toLowerCase() === 'high').length
  const mediumCount = bottlenecks.filter(b => b.severity?.toLowerCase() === 'medium').length
  const bgMap    = { high: '#fef2f2',  medium: '#fffbeb',  low: '#f0fdf4' }
  const textMap  = { high: '#ba1a1a',  medium: '#92400e',  low: '#059669' }
  const badgeBg  = { high: '#fef2f2',  medium: '#fffbeb',  low: '#f0fdf4' }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-semibold text-[#131b2e]">Bottleneck Analysis</h4>
        <span className="text-xs font-medium text-[#515f74]">
          {highCount} high{mediumCount > 0 ? ` · ${mediumCount} medium` : ''}
        </span>
      </div>
      <div className="space-y-3">
        {bottlenecks.map((b, i) => {
          const sev = (b.severity || 'medium').toLowerCase()
          return (
            <div key={i} className="rounded-lg p-4 border-l-4" style={{ backgroundColor: bgMap[sev] || '#fffbeb', borderLeftColor: textMap[sev] || '#92400e' }}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-medium text-[#131b2e] text-sm">{b.title}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: badgeBg[sev] || '#fffbeb', color: textMap[sev] || '#92400e' }}>
                  {b.severity || 'Medium'}
                </span>
              </div>
              <p className="text-sm text-[#515f74] mb-2">{b.description}</p>
              <p className="text-xs font-medium text-[#131b2e] mb-2">→ {b.action}</p>
              {b.member && (
                <div className="flex items-center gap-2">
                  <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded">
                    {b.member.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                  </span>
                  <span className="text-xs text-[#6b7280]">{b.member}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// ConflictPulse
// ─────────────────────────────────────────────

function ConflictPulse({ conflicts }) {
  if (!conflicts?.length) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#059669]">No Active Conflicts</h4>
          <p className="text-sm text-[#065f46]">All team conflicts have been resolved.</p>
        </div>
      </div>
    )
  }
  const open       = conflicts.filter(c => c.status === 'open').length
  const discussing = conflicts.filter(c => c.status === 'in_discussion').length
  const resolved   = conflicts.filter(c => c.status === 'resolved').length
  return (
    <div className="space-y-4">
      <h4 className="text-base font-semibold text-[#131b2e]">Conflict Pulse</h4>
      <div className="flex gap-2">
        <div className="inline-flex items-center gap-1 bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#ba1a1a]">{open}</span>
          <span className="text-xs text-[#6b7280] ml-1">open</span>
        </div>
        <div className="inline-flex items-center gap-1 bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#92400e]">{discussing}</span>
          <span className="text-xs text-[#6b7280] ml-1">discussing</span>
        </div>
        <div className="inline-flex items-center gap-1 bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#059669]">{resolved}</span>
          <span className="text-xs text-[#6b7280] ml-1">resolved</span>
        </div>
      </div>
      <div className="space-y-2 max-h-[280px] overflow-y-auto">
        {conflicts.filter(c => c.status === 'open').slice(0, 5).map((c, i) => (
          <div key={i} className="bg-[#f9fafb] rounded-lg p-3 border border-[#e9e9f0]">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">
                {c.type === 'task_conflict' ? 'Task Conflict' : 'Member Conflict'}
              </span>
              <span className={`text-xs font-medium ${c.severity === 'critical' || c.severity === 'serious' ? 'text-[#ba1a1a]' : 'text-[#6b7280]'}`}>
                {c.severity === 'critical' || c.severity === 'serious' ? 'Serious' : 'Minor'}
              </span>
            </div>
            <p className="text-sm text-[#131b2e] mb-1 truncate">{c.desc}</p>
            <p className="text-xs text-[#6b7280]">Raised by {c.person1?.name || c.raised_by}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// CollapsibleSummaryCard
// ─────────────────────────────────────────────

function CollapsibleSummaryCard({ title, icon, onDownload, downloadFilename, children }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#4f46e5] text-[20px]">{icon}</span>
          <h4 className="text-base font-semibold text-[#131b2e]">{title}</h4>
          <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full font-medium">
            auto-generated
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onDownload && (
            <button
              onClick={onDownload}
              title={`Download ${downloadFilename}`}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#f2f3ff] text-[#4f46e5] rounded-lg hover:bg-[#e0e7ff] transition-colors text-xs font-medium"
            >
              <span className="material-symbols-outlined text-[14px]">download</span>
              .txt
            </button>
          )}
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-[#f2f3ff] text-[#4f46e5] rounded-lg hover:bg-[#e0e7ff] transition-colors text-xs font-medium"
          >
            <span className="material-symbols-outlined text-[14px]">
              {expanded ? 'expand_less' : 'expand_more'}
            </span>
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="px-5 pb-5 border-t border-[#e9e9f0] pt-4">
          {children}
        </div>
      )}
    </div>
  )
}

function SummarySubCard({ title, content, borderColor }) {
  if (!content) return null
  return (
    <div className="bg-white rounded-xl border border-[#e9e9f0] border-l-4 p-4" style={{ borderLeftColor: borderColor }}>
      <h5 className="text-xs font-semibold text-[#131b2e] uppercase tracking-wide mb-2">{title}</h5>
      <p className="text-sm text-[#515f74] leading-relaxed whitespace-pre-line">{content}</p>
    </div>
  )
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────

// Polling intervals per section (ms)
const POLL_BOTTLENECK = 10 * 60 * 1000   // 10 min
const POLL_SUMMARY    = 20 * 60 * 1000   // 20 min

export default function AIInsightsPage() {
  const { projectId } = useParams()
  const { showToast }  = useToast()
  const { getProjectById, dashboardStats, conflictList } = useApp()

  // Per-section state
  const [bottleneckData,  setBottleneckData]  = useState(null)
  const [summaryData,     setSummaryData]     = useState(null)
  const [taskSummaryData, setTaskSummaryData] = useState(null)
  const [leaderNextStepData, setLeaderNextStepData] = useState(null)

  const [loadingBottleneck,  setLoadingBottleneck]  = useState(true)
  const [loadingSummary,     setLoadingSummary]     = useState(true)
  const [loadingTaskSummary, setLoadingTaskSummary] = useState(true)
  const [loadingLeaderNextStep, setLoadingLeaderNextStep] = useState(true)
  const [error, setError] = useState(false)

  const [lastUpdated, setLastUpdated] = useState({})

  // Derived from context — always fresh
  const project   = getProjectById(projectId)
  const conflicts = conflictList || []
  const dashboard = {
    tasksCompleted:   dashboardStats?.tasksCompleted   || 0,
    totalTasks:       dashboardStats?.totalTasks       || 0,
    activeBlockers:   dashboardStats?.activeBlockers   || 0,
    overallProgress:  dashboardStats?.overallProgress  || 0,
    expectedProgress: 100,
    daysRemaining:    getDaysRemaining(project?.deadline),
    commitsThisWeek:  dashboardStats?.commitsThisWeek  || 0,
    statusCounts:     dashboardStats?.statusCounts     || {},
  }

  const fetchBottleneck = useCallback(async (force = false) => {
    if (!projectId) return
    setError(false)
    const cacheKey = `nexus_bottlenecks_${projectId}`
    const cached = !force && getCache(cacheKey)
    if (cached) { setBottleneckData(cached); setLoadingBottleneck(false); return }
    setLoadingBottleneck(true)
    try {
      const result = await aiApi.getBottlenecks(projectId)
      setCache(cacheKey, result, POLL_BOTTLENECK)
      setBottleneckData(result)
      setLastUpdated(p => ({ ...p, bottleneck: new Date() }))
    } catch (err) {
      console.error('Bottlenecks error:', err)
      setError(true)
      setBottleneckData({ service_unavailable: true })
    } finally { setLoadingBottleneck(false) }
  }, [projectId])

  const fetchSummary = useCallback(async (force = false) => {
    if (!projectId) return
    setError(false)
    const cacheKey = `nexus_summary_leader_${projectId}`
    const cached = !force && getCache(cacheKey)
    if (cached) { setSummaryData(cached); setLoadingSummary(false); return }
    setLoadingSummary(true)
    try {
      const result = await aiApi.getSummary(projectId, { summaryType: 'leader' })
      setCache(cacheKey, result, POLL_SUMMARY)
      setSummaryData(result)
      setLastUpdated(p => ({ ...p, summary: new Date() }))
    } catch (err) {
      console.error('Summary error:', err)
      setError(true)
      setSummaryData({ summary: '' })
    } finally { setLoadingSummary(false) }
  }, [projectId])

  const fetchTaskSummary = useCallback(async (force = false) => {
    if (!projectId) return
    setError(false)
    const cacheKey = `nexus_summary_member_${projectId}`
    const cached = !force && getCache(cacheKey)
    if (cached) { setTaskSummaryData(cached); setLoadingTaskSummary(false); return }
    setLoadingTaskSummary(true)
    try {
      const result = await aiApi.getSummary(projectId, { summaryType: 'member' })
      setCache(cacheKey, result, POLL_SUMMARY)
      setTaskSummaryData(result)
      setLastUpdated(p => ({ ...p, taskSummary: new Date() }))
    } catch (err) {
      console.error('Task summary error:', err)
      setError(true)
      setTaskSummaryData({ summary: '' })
    } finally { setLoadingTaskSummary(false) }
  }, [projectId])

  const fetchLeaderNextStep = useCallback(async (force = false) => {
    if (!projectId) return
    setError(false)
    const cacheKey = `nexus_leader_next_step_${projectId}`
    const cached = !force && getCache(cacheKey)
    if (cached) { setLeaderNextStepData(cached); setLoadingLeaderNextStep(false); return }
    setLoadingLeaderNextStep(true)
    try {
      const result = await aiApi.getLeaderNextStep(projectId)
      setCache(cacheKey, result, POLL_SUMMARY)
      setLeaderNextStepData(result)
      setLastUpdated(p => ({ ...p, leaderNextStep: new Date() }))
    } catch (err) {
      console.error('Leader next step error:', err)
      setError(true)
      setLeaderNextStepData({ next_step: null })
    } finally { setLoadingLeaderNextStep(false) }
  }, [projectId])

  // Initial fetch + independent polling
  useEffect(() => {
    if (!projectId) return
    fetchBottleneck(); fetchSummary(); fetchTaskSummary(); fetchLeaderNextStep()
    const bnInt  = setInterval(() => fetchBottleneck(true),  POLL_BOTTLENECK)
    const smInt  = setInterval(() => fetchSummary(true),     POLL_SUMMARY)
    const tsmInt = setInterval(() => fetchTaskSummary(true), POLL_SUMMARY)
    const lnsInt = setInterval(() => fetchLeaderNextStep(true), POLL_SUMMARY)
    return () => { clearInterval(bnInt); clearInterval(smInt); clearInterval(tsmInt); clearInterval(lnsInt) }
  }, [projectId, fetchBottleneck, fetchSummary, fetchTaskSummary, fetchLeaderNextStep])

  const healthStatus = getHealthStatus(
    dashboard.overallProgress, dashboard.expectedProgress,
    conflicts.filter(c => c.status === 'open').length
  )

  const reportData = {
    healthStatus,
    dashboard,
    bottlenecks:           bottleneckData?.bottlenecks        || [],
    bottleneckUnavailable: bottleneckData?.service_unavailable || false,
    conflicts,
    summary:     summaryData?.summary     || '',
    taskSummary: taskSummaryData?.summary || '',
    projectName: project?.name || 'Project',
    deadline:    project?.deadline    || null,
    projectStart: project?.created_at  || null,
  }

  // Page is in initial loading state only if ALL sections are still loading
  const loading = loadingBottleneck && loadingSummary && loadingTaskSummary && loadingLeaderNextStep

  const handleRefresh = () => {
    fetchBottleneck(true); fetchSummary(true); fetchTaskSummary(true); fetchLeaderNextStep(true)
    showToast('Refreshing all sections...', 'success')
  }

  if (!projectId) return (
    <div className="p-8 flex items-center justify-center">
      <p className="text-[#515f74]">No project selected</p>
    </div>
  )

  const badge      = getHealthBadge(reportData?.healthStatus || 'on_track')
  const leaderNextStep = leaderNextStepData?.next_step
  // Show last updated time from whichever section refreshed most recently
  const lastAny = Object.values(lastUpdated).sort((a, b) => b - a)[0]
  const relativeTime = lastAny
    ? lastAny.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : 'Loading...'

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* ── Header ─────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined fill text-[#4f46e5] text-2xl">auto_awesome</span>
            <h2 className="text-2xl font-bold text-[#131b2e]">AI Project Report</h2>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm text-[#515f74]">Last updated {relativeTime} · Sections auto-refresh independently</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: badge.bg, color: badge.text }}>
              {badge.label}
            </span>
          </div>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all
            ${!loading ? 'bg-[#4f46e5] text-white hover:bg-[#4338ca] shadow-sm' : 'bg-[#c7c4d8] text-[#6b7280] cursor-not-allowed'}`}
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          Refresh All
        </button>
      </div>

      {/* ── Loading skeleton ───────────────────── */}
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <SkeletonCard key={i} height="h-28" />)}
          </div>
          <SkeletonCard height="h-36" />
          <SkeletonCard height="h-48" />
          <SkeletonCard height="h-48" />
          <SkeletonCard height="h-20" />
          <SkeletonCard height="h-20" />
        </div>
      ) : (
        <div className="space-y-6">

          {/* ── Vitals row ──────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { val: `${reportData?.dashboard?.overallProgress || 0}%`,    label: 'Completion',     sub: `${reportData?.dashboard?.totalTasks || 0} tasks total`,                                                                   accent: '#4f46e5' },
              { val: reportData?.dashboard?.tasksCompleted || 0,           label: 'Tasks Done',     sub: `${(reportData?.dashboard?.totalTasks || 0) - (reportData?.dashboard?.tasksCompleted || 0)} remaining`,                    accent: '#059669' },
              { val: reportData?.dashboard?.activeBlockers || 0,           label: 'Overdue',        sub: `${reportData?.conflicts?.filter(c => c.status === 'open').length || 0} open conflicts`,                                   accent: '#f59e0b' },
              { val: reportData?.conflicts?.filter(c => c.status === 'open').length || 0, label: 'Open Conflicts', sub: `${reportData?.conflicts?.filter(c => c.status === 'resolved').length || 0} resolved`, accent: '#ba1a1a' },
            ].map(({ val, label, sub, accent }) => (
              <div key={label} className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 border-l-4" style={{ borderLeftColor: accent }}>
                <div className="text-2xl font-bold" style={{ color: accent }}>{val}</div>
                <div className="text-sm text-[#515f74] mt-1">{label}</div>
                <div className="text-xs text-[#6b7280] mt-0.5">{sub}</div>
              </div>
            ))}
          </div>

          {/* ── Project Health ──────────────────── */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
            <h3 className="text-base font-semibold text-[#131b2e] mb-4">Project Health</h3>
            <HealthVisual
              overallProgress={reportData?.dashboard?.overallProgress || 0}
              expectedProgress={reportData?.dashboard?.expectedProgress || 100}
              daysRemaining={reportData?.dashboard?.daysRemaining || 0}
            />
          </div>

          {/* ── Bottleneck & Conflicts (50/50 side by side) ────────────────── */}
          <div className="grid grid-cols-2 gap-6">
            {/* Bottleneck: 50% (left) */}
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-base font-semibold text-[#131b2e]">Bottleneck Analysis</h3>
                {loadingBottleneck && <span className="text-xs text-[#4f46e5] animate-pulse">Refreshing...</span>}
                {!loadingBottleneck && lastUpdated.bottleneck && (
                  <span className="text-xs text-[#6b7280]">Updated {lastUpdated.bottleneck.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                )}
              </div>
              <BottleneckReport
                bottlenecks={reportData?.bottlenecks}
                serviceUnavailable={reportData?.bottleneckUnavailable}
                message={bottleneckData?.message}
              />
            </div>

            {/* Conflicts: 50% (right) */}
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
              <ConflictPulse conflicts={reportData?.conflicts} />
            </div>
          </div>

          {/* ── Leader Next Step (below grid) ────────────────── */}
          {leaderNextStep && <LeaderNextStepCard leaderNextStep={leaderNextStep} loading={loadingLeaderNextStep} />}

          {/* ── Module 2: Project Summary ────────── */}
          <CollapsibleSummaryCard
            title="Project Summary"
            icon="summarize"
            onDownload={() => downloadTxt(reportData?.summary || '', `${reportData?.projectName || 'project'}_summary_${getTodayDateString()}.txt`)}
            downloadFilename="summary.txt"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SummarySubCard
                title="Overall Status"
                content={parseSummarySection(reportData?.summary, 'Overall status')}
                borderColor="#4f46e5"
              />
              <SummarySubCard
                title="Work Completed"
                content={parseSummarySection(reportData?.summary, 'Work completed')}
                borderColor="#059669"
              />
              <SummarySubCard
                title="Risks & Follow-up"
                content={parseSummarySection(reportData?.summary, 'Risks and follow-up')}
                borderColor="#f59e0b"
              />
            </div>
          </CollapsibleSummaryCard>

          {/* ── Module 3: Task Summary ───────────── */}
          <CollapsibleSummaryCard
            title="Task Summary"
            icon="task_alt"
            onDownload={() => downloadTxt(reportData?.taskSummary || '', `${reportData?.projectName || 'project'}_task_summary_${getTodayDateString()}.txt`)}
            downloadFilename="task_summary.txt"
          >
            {reportData?.taskSummary ? (() => {
              // Parse member blocks — each block starts with a name line followed by content
              const blocks = reportData.taskSummary
                .split(/\n(?=[A-Z][a-z]+(?: [A-Z][a-z]+)*\s*:?\s*\n)/)
                .filter(Boolean)
                .slice(0, 6)
              const colors = ['#4f46e5','#059669','#f59e0b','#6750a4','#0284c7','#dc2626']
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {blocks.map((block, i) => {
                    const lines   = block.trim().split('\n')
                    const title   = lines[0]?.replace(/:$/, '').trim() || `Member ${i + 1}`
                    const content = lines.slice(1).join('\n').trim()
                    if (!content) return null
                    return (
                      <SummarySubCard
                        key={i}
                        title={title}
                        content={content}
                        borderColor={colors[i % colors.length]}
                      />
                    )
                  })}
                </div>
              )
            })() : (
              <p className="text-sm text-[#515f74]">Task summary will appear after the next analysis run.</p>
            )}
          </CollapsibleSummaryCard>

        </div>
      )}

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg p-4">
          <p className="text-sm text-[#ba1a1a]">Could not load some data. This will appear after the next analysis run.</p>
        </div>
      )}

    </div>
  )
}
