import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'

// ─────────────────────────────────────────────
// Helper functions
// ─────────────────────────────────────────────

function getHealthStatus(overallProgress, expectedProgress, openConflicts) {
  if (openConflicts > 0 || (expectedProgress && overallProgress < expectedProgress - 20)) return 'critical'
  if (overallProgress < expectedProgress - 10) return 'at_risk'
  if (overallProgress < expectedProgress) return 'behind'
  return 'on_track'
}

function getHealthBadge(healthStatus) {
  const configs = {
    on_track: { bg: '#f0fdf4', text: '#059669', label: 'On Track' },
    behind: { bg: '#fffbeb', text: '#92400e', label: 'Behind Schedule' },
    at_risk: { bg: '#fffbeb', text: '#92400e', label: 'At Risk' },
    critical: { bg: '#fef2f2', text: '#ba1a1a', label: 'Critical' }
  }
  return configs[healthStatus] || configs.on_track
}

function getTodayDateString() {
  return new Date().toISOString().split('T')[0]
}

function getRemainingRefreshes(projectId) {
  const key = `nexus_report_refreshes_${projectId}_${getTodayDateString()}`
  const stored = localStorage.getItem(key)
  const count = stored ? parseInt(stored, 10) : 0
  return Math.max(0, 2 - count)
}

function incrementRefreshCount(projectId) {
  const key = `nexus_report_refreshes_${projectId}_${getTodayDateString()}`
  const current = parseInt(localStorage.getItem(key) || '0', 10)
  localStorage.setItem(key, String(Math.min(current + 1, 2)))
}

function getCachedReport(projectId) {
  const key = `nexus_ai_report_${projectId}`
  const cached = localStorage.getItem(key)
  if (!cached) return null
  try {
    const parsed = JSON.parse(cached)
    const age = Date.now() - new Date(parsed.cachedAt).getTime()
    if (age < 24 * 60 * 60 * 1000) {
      return parsed.data
    }
    return null
  } catch {
    return null
  }
}

function cacheReport(projectId, data) {
  const key = `nexus_ai_report_${projectId}`
  localStorage.setItem(key, JSON.stringify({ data, cachedAt: new Date().toISOString() }))
}

// ─────────────────────────────────────────────
// Components
// ─────────────────────────────────────────────

function HealthVisual({ overallProgress, expectedProgress, daysRemaining }) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-[#515f74]">
          <span>Actual</span>
          <span>{overallProgress}% Complete</span>
        </div>
        <div className="w-full bg-[#f2f3ff] rounded-full h-3 overflow-hidden">
          <div className="bg-[#4f46e5] h-3 rounded-full" style={{ width: `${overallProgress}%` }}></div>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-[#515f74]">
          <span>Expected</span>
          <span>{expectedProgress}% Expected</span>
        </div>
        <div className="w-full bg-[#f2f3ff] rounded-full h-3 overflow-hidden">
          <div className="bg-[#c7c4d8] h-3 rounded-full" style={{ width: `${expectedProgress}%` }}></div>
        </div>
      </div>
      <div className="flex gap-4 pt-2 border-t border-[#e9e9f0]">
        <div className="flex-1 text-center">
          <div className="text-sm font-bold text-[#131b2e]">{overallProgress}%</div>
          <div className="text-xs text-[#6b7280]">Complete</div>
        </div>
        <div className="flex-1 text-center">
          <div className="text-sm font-bold text-[#131b2e]">{expectedProgress}%</div>
          <div className="text-xs text-[#6b7280]">Expected</div>
        </div>
        <div className="flex-1 text-center">
          <div className="text-sm font-bold text-[#131b2e]">{daysRemaining}</div>
          <div className="text-xs text-[#6b7280]">Days Left</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-[#059669]"></div>
        <span className="text-sm font-medium text-[#131b2e]">On Track</span>
      </div>
    </div>
  )
}

function TimelineMilestones({ milestones, warnings, recommendations }) {
  if (!milestones || !Array.isArray(milestones) || milestones.length === 0) {
    return (
      <div className="rounded-xl border border-[#c7c4d8] bg-white p-6 text-center text-sm text-[#515f74]">
        No milestones defined for this project yet.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {milestones.map((milestone, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0
              ${milestone.status === 'done' ? 'bg-[#059669] text-white' : 'bg-white border border-[#c7c4d8] text-[#6b7280]'}`}>
              {milestone.status === 'done' ? (
                <span className="material-symbols-outlined text-[10px]">check</span>
              ) : (
                <span className="material-symbols-outlined text-[10px]">circle</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#131b2e] truncate pr-2">{milestone.title}</span>
                {milestone.due_date && (
                  <span className={`text-xs ${milestone.status !== 'done' && new Date(milestone.due_date) < new Date() ? 'text-[#ba1a1a]' : 'text-[#6b7280]'}`}>
                    {milestone.due_date.split('T')[0]}
                  </span>
                )}
              </div>
              {milestone.status !== 'done' && milestone.due_date && (
                <div className="text-xs text-[#6b7280]">
                  {new Date(milestone.due_date) < new Date() 
                    ? `Overdue ${Math.ceil((new Date() - new Date(milestone.due_date)) / (1000 * 60 * 60 * 24))} days`
                    : `${Math.ceil((new Date(milestone.due_date) - new Date()) / (1000 * 60 * 60 * 24))} days remaining`
                  }
                </div>
              )}
            </div>
            {i < milestones.length - 1 && (
              <div className="absolute w-0.5 bg-[#e9e9f0]" style={{ left: '1.5rem', top: '2rem', bottom: '0' }}></div>
            )}
          </div>
        ))}
      </div>
      
      {warnings && warnings.length > 0 && (
        <div className="space-y-2 mt-4 pt-4 border-t border-[#e9e9f0]">
          <div className="text-xs font-semibold text-[#6b7280] uppercase tracking-wider">Warnings</div>
          {warnings.map((w, i) => (
            <div key={i} className="bg-[#fffbeb] border border-[#fde68a] rounded-lg p-3">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[#92400e] text-[18px] mt-0.5">warning</span>
                <p className="text-sm text-[#92400e]">{w}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {recommendations && recommendations.length > 0 && (
        <div className="space-y-2 mt-4 pt-4 border-t border-[#e9e9f0]">
          <div className="text-xs font-semibold text-[#6b7280] uppercase tracking-wider">Recommendations</div>
          {recommendations.map((r, i) => (
            <div key={i} className="bg-[#f2f3ff] border-l-4 border-l-[#4f46e5] rounded-r-lg p-3">
              <p className="text-sm text-[#131b2e]">{r}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TeamPerformance({ memberProgress }) {
  if (!memberProgress || !Array.isArray(memberProgress) || memberProgress.length === 0) {
    return (
      <div className="rounded-xl border border-[#c7c4d8] bg-white p-6 text-center text-sm text-[#515f74]">
        Team performance data will appear once members have tasks.
      </div>
    )
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
      {memberProgress.map((member, i) => {
        const completion = member.totalTasks > 0 ? Math.round((member.completedTasks / member.totalTasks) * 100) : 0
        const hasOverdue = member.overdueTasks > 0
        let statusText = 'On Track'
        let statusColor = 'text-[#4f46e5]'
        if (completion === 100) {
          statusText = 'Complete'
          statusColor = 'text-[#059669]'
        } else if (hasOverdue) {
          statusText = 'Behind'
          statusColor = 'text-[#92400e]'
        } else if (member.totalTasks === 0) {
          statusText = 'No tasks'
          statusColor = 'text-[#6b7280]'
        }

        return (
          <div key={i} className="min-w-[200px] bg-white border border-[#c7c4d8] rounded-xl p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-[#131b2e]">{member.name}</span>
              {member.role === 'leader' && (
                <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">Leader</span>
              )}
            </div>
            <div className="text-sm text-[#515f74] mb-2">
              {member.completedTasks} / {member.totalTasks} tasks
            </div>
            <div className="w-full bg-[#f2f3ff] rounded-full h-1.5 mb-2 overflow-hidden">
              <div className="bg-[#4f46e5] h-1.5 rounded-full" style={{ width: `${completion}%` }}></div>
            </div>
            {hasOverdue && (
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium text-[#ba1a1a]">{member.overdueTasks} overdue</span>
              </div>
            )}
            <div className={`text-xs font-medium ${statusColor}`}>
              {statusText}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BottleneckReport({ bottlenecks }) {
  if (!bottlenecks || bottlenecks.length === 0) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-lg font-semibold text-[#059669]">All Clear</h4>
          <p className="text-sm text-[#065f46]">No bottlenecks detected. Your project is running smoothly!</p>
        </div>
      </div>
    )
  }

  const highCount = bottlenecks.filter(b => b.severity?.toLowerCase() === 'high').length
  const mediumCount = bottlenecks.filter(b => b.severity?.toLowerCase() === 'medium').length
  const severitySummary = `${highCount} high${mediumCount > 0 ? ` · ${mediumCount} medium` : ''}`

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-lg font-semibold text-[#131b2e]">Bottleneck Analysis</h4>
        <span className="text-xs font-medium text-[#515f74]">{severitySummary}</span>
      </div>
      <div className="space-y-3">
        {bottlenecks.map((b, i) => {
          const severity = (b.severity || 'medium').toLowerCase()
          const bgColors = { high: '#fef2f2', medium: '#fffbeb', low: '#f0fdf4' }
          const borderColors = { high: '#fecaca', medium: '#fde68a', low: '#bbf7d0' }
          const textColors = { high: '#ba1a1a', medium: '#92400e', low: '#059669' }

          return (
            <div key={i} className={`bg-[${bgColors[severity]}] border-l-4 border-l-[${textColors[severity]}] rounded-lg p-4`}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-medium text-[#131b2e]">{b.title}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                  ${severity === 'high' ? 'bg-[#fef2f2] text-[#ba1a1a]' : 
                    severity === 'medium' ? 'bg-[#fffbeb] text-[#92400e]' : 'bg-[#f0fdf4] text-[#059669]'}`}>
                  {b.severity || 'Medium'}
                </span>
              </div>
              <p className="text-sm text-[#515f74] mb-2">{b.description}</p>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium text-[#131b2e]">→ {b.action}</span>
              </div>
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

function ConflictPulse({ conflicts }) {
  if (!conflicts || !Array.isArray(conflicts) || conflicts.length === 0) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-lg font-semibold text-[#059669]">No Active Conflicts</h4>
          <p className="text-sm text-[#065f46]">All team conflicts have been resolved.</p>
        </div>
      </div>
    )
  }

  const openConflicts = conflicts.filter(c => c.status === 'open').length
  const inDiscussion = conflicts.filter(c => c.status === 'in_discussion').length
  const resolved = conflicts.filter(c => c.status === 'resolved').length

  return (
    <div className="space-y-4">
      <h4 className="text-lg font-semibold text-[#131b2e]">Conflict Pulse</h4>
      <div className="flex gap-2 mb-4">
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-1.5">
          <span className="font-semibold text-[#ba1a1a]">{openConflicts}</span>
          <span className="text-xs text-[#6b7280] ml-1">open</span>
        </div>
        <div className="bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-1.5">
          <span className="font-semibold text-[#92400e]">{inDiscussion}</span>
          <span className="text-xs text-[#6b7280] ml-1">discussing</span>
        </div>
        <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg px-3 py-1.5">
          <span className="font-semibold text-[#059669]">{resolved}</span>
          <span className="text-xs text-[#6b7280] ml-1">resolved</span>
        </div>
      </div>
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {conflicts.filter(c => c.status === 'open').slice(0, 5).map((c, i) => (
          <div key={i} className="bg-[#f9fafb] rounded-lg p-3 border border-[#e9e9f0]">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">
                {c.type === 'task_conflict' ? 'Task Conflict' : 'Member Conflict'}
              </span>
              <span className={`text-xs font-medium
                ${c.severity === 'critical' || c.severity === 'serious' ? 'text-[#ba1a1a]' : 'text-[#6b7280]'}`}>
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

function SkeletonCard({ height = 'h-32' }) {
  return (
    <div className={`bg-[#f2f3ff] rounded-xl animate-pulse ${height}`}></div>
  )
}

// ─────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────

export default function AIInsightsPage() {
  const { projectId } = useParams()
  const { showToast } = useToast()
  const { 
    activeProjectId,
    projectDashboard,
    memberProgress,
    conflictList,
    fetchProjectDashboard,
    fetchMemberProgress,
    fetchConflicts
  } = useApp()

  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!projectId) return

    const cached = getCachedReport(projectId)
    if (cached) {
      setReportData(cached)
      setLoading(false)
    }

    const fetchData = async () => {
      try {
        setLoading(true)
        const [dashboard, memberProgressData, conflicts, bottlenecks, summary] = await Promise.all([
          fetchProjectDashboard(projectId),
          fetchMemberProgress(projectId),
          fetchConflicts(projectId),
          aiApi.getBottlenecks(projectId),
          aiApi.getSummary(projectId, { summaryType: 'leader' })
        ])

        const healthStatus = getHealthStatus(
          dashboard?.overallProgress || 0,
          dashboard?.expectedProgress || 100,
          conflicts?.filter(c => c.status === 'open').length || 0
        )

        const data = {
          healthStatus,
          dashboard,
          bottlenecks: bottlenecks?.bottlenecks || [],
          memberProgress: memberProgressData || [],
          conflicts: conflicts || [],
          summary: summary?.summary || '',
          generatedAt: new Date().toISOString()
        }

        setReportData(data)
        cacheReport(projectId, data)
        incrementRefreshCount(projectId)
      } catch (err) {
        console.error('Failed to fetch AI insights:', err)
        setError(err.message)
        showToast('Failed to load AI insights. Please try again.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [projectId, fetchProjectDashboard, fetchMemberProgress, fetchConflicts, showToast])

  const handleRefresh = async () => {
    if (!projectId) return
    const remaining = getRemainingRefreshes(projectId)
    if (remaining === 0) return

    try {
      setLoading(true)
      const [dashboard, memberProgressData, conflicts, bottlenecks, summary] = await Promise.all([
        fetchProjectDashboard(projectId),
        fetchMemberProgress(projectId),
        fetchConflicts(projectId),
        aiApi.getBottlenecks(projectId),
        aiApi.getSummary(projectId, { summaryType: 'leader' })
      ])

      const healthStatus = getHealthStatus(
        dashboard?.overallProgress || 0,
        dashboard?.expectedProgress || 100,
        conflicts?.filter(c => c.status === 'open').length || 0
      )

      const data = {
        healthStatus,
        dashboard,
        bottlenecks: bottlenecks?.bottlenecks || [],
        memberProgress: memberProgressData || [],
        conflicts: conflicts || [],
        summary: summary?.summary || '',
        generatedAt: new Date().toISOString()
      }

      setReportData(data)
      cacheReport(projectId, data)
      incrementRefreshCount(projectId)
      showToast('AI report refreshed!', 'success')
    } catch (err) {
      console.error('Failed to refresh AI insights:', err)
      showToast('Failed to refresh AI report. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const remainingRefreshes = getRemainingRefreshes(projectId)
  const canRefresh = remainingRefreshes > 0 && !loading

  if (!projectId) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <div className="text-center py-12">
          <span className="material-symbols-outlined text-[#6b7280] text-4xl mb-4">error</span>
          <p className="text-[#515f74]">No project selected</p>
        </div>
      </div>
    )
  }

  const healthBadge = getHealthBadge(reportData?.healthStatus || 'on_track')
  const relativeTime = reportData?.generatedAt 
    ? new Date(reportData.generatedAt).toLocaleDateString(undefined, { 
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
      })
    : 'Just now'

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in space-y-6">
      {/* SECTION 1: Report Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined fill text-[#4f46e5] text-2xl">auto_awesome</span>
            <h2 className="text-3xl font-bold text-[#131b2e]">AI Project Report</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[#515f74]">Generated {relativeTime} · Auto-refreshes every 24hrs</span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${healthBadge.bg} ${healthBadge.text}`}>
              {healthBadge.label}
            </span>
          </div>
        </div>
        <button
          onClick={handleRefresh}
          disabled={!canRefresh}
          className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold transition-all
            ${canRefresh 
              ? 'bg-[#4f46e5] text-white hover:bg-[#4338ca] shadow-sm' 
              : 'bg-[#c7c4d8] text-[#6b7280] cursor-not-allowed'}`}
        >
          <span className="material-symbols-outlined">refresh</span>
          <span>Refresh Report</span>
          {remainingRefreshes === 0 ? (
            <span className="text-xs text-[#6b7280]">Resets tomorrow</span>
          ) : (
            <span className="text-xs text-[#e0e7ff]">({remainingRefreshes} remaining today)</span>
          )}
        </button>
      </div>

      {loading && !reportData ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <SkeletonCard key={i} height="h-32" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <SkeletonCard height="h-64" />
              <SkeletonCard height="h-80" />
            </div>
            <div className="space-y-6">
              <SkeletonCard height="h-64" />
              <SkeletonCard height="h-48" />
            </div>
          </div>
          <SkeletonCard height="h-48" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* SECTION 2: Vitals Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 border-l-4 border-l-[#4f46e5]">
              <div className="text-3xl font-bold text-[#4f46e5]">{reportData?.dashboard?.overallProgress || 0}%</div>
              <div className="text-sm text-[#515f74] mt-1">Completion</div>
              <div className="text-xs text-[#6b7280] mt-1">{reportData?.dashboard?.totalTasks || 0} tasks total</div>
            </div>
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 border-l-4 border-l-[#059669]">
              <div className="text-3xl font-bold text-[#059669]">{reportData?.dashboard?.tasksCompleted || 0}</div>
              <div className="text-sm text-[#515f74] mt-1">Tasks Done</div>
              <div className="text-xs text-[#6b7280] mt-1">
                {reportData?.dashboard?.totalTasks ? reportData.dashboard.totalTasks - (reportData.dashboard.tasksCompleted || 0) : 0} remaining
              </div>
            </div>
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 border-l-4 border-l-[#f59e0b]">
              <div className="text-3xl font-bold text-[#f59e0b]">{reportData?.dashboard?.activeBlockers || 0}</div>
              <div className="text-sm text-[#515f74] mt-1">Overdue</div>
              <div className="text-xs text-[#6b7280] mt-1">{reportData?.conflicts?.filter(c => c.status === 'open').length || 0} open conflicts</div>
            </div>
            <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-5 border-l-4 border-l-[#ba1a1a]">
              <div className="text-3xl font-bold text-[#ba1a1a]">{reportData?.conflicts?.filter(c => c.status === 'open').length || 0}</div>
              <div className="text-sm text-[#515f74] mt-1">Open Conflicts</div>
              <div className="text-xs text-[#6b7280] mt-1">{reportData?.conflicts?.filter(c => c.status === 'resolved').length || 0} resolved</div>
            </div>
          </div>

          {/* SECTION 3: Two column row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Project Health</h3>
                <HealthVisual
                  overallProgress={reportData?.dashboard?.overallProgress || 0}
                  expectedProgress={reportData?.dashboard?.expectedProgress || 100}
                  daysRemaining={reportData?.dashboard?.daysRemaining || 0}
                />
              </div>

              <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Team Performance</h3>
                <TeamPerformance memberProgress={reportData?.memberProgress?.members || []} />
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-[#131b2e]">Milestones</h3>
                  <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">
                    {reportData?.timeline?.milestones?.length || 0}
                  </span>
                </div>
                <TimelineMilestones 
                  milestones={reportData?.timeline?.milestones || []}
                  warnings={reportData?.timeline?.warnings || []}
                  recommendations={reportData?.timeline?.recommendations || []}
                />
              </div>

              <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
                <ConflictPulse conflicts={reportData?.conflicts} />
              </div>
            </div>
          </div>

          {/* SECTION 4: Bottleneck Report */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
            <BottleneckReport bottlenecks={reportData?.bottlenecks} />
          </div>

          {/* SECTION 5: AI Summary (Full Width at Bottom) */}
          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="text-lg font-semibold text-[#131b2e]">AI Summary</h3>
              <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">auto-generated</span>
            </div>
            <p className="text-sm leading-relaxed text-[#131b2e] whitespace-pre-line">
              {reportData?.summary || 'Summary will appear after first analysis run.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg p-4">
          <p className="text-sm text-[#ba1a1a]">
            Could not load some data. This section will appear after next analysis run.
          </p>
        </div>
      )}
    </div>
  )
}
