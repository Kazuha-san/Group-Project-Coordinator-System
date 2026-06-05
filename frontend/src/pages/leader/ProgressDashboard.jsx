import { useCallback, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'
import { setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'

export default function ProgressDashboard() {
  const { projectId } = useParams()
  const { dashboardStats, upcomingDeadlines } = useApp()
  const { showToast } = useToast()
  const [summary, setSummary] = useState(null)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const {
    tasksCompleted,
    totalTasks,
    activeBlockers,
    commitsThisWeek,
    overallProgress,
    statusCounts = {}
  } = dashboardStats

  const fetchSummary = useCallback(async () => {
    if (!projectId) return
    setLoadingSummary(true)

    try {
      const res = await aiApi.getSummary(projectId, { summaryType: 'leader' })
      setSummary(res.summary || '')
      showToast('Overall report generated!', 'success')
    } catch {
      showToast('Failed to generate overall report.', 'error')
    } finally {
      setLoadingSummary(false)
    }
  }, [projectId, showToast])

  useEffect(() => {
    if (!projectId) return
    const update = () => setCooldownRemaining(timeRemaining('summary', projectId))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [projectId])

  const handleGenerateSummary = async () => {
    if (!projectId) return
    setCooldown('summary', projectId)
    setCooldownRemaining(timeRemaining('summary', projectId))
    await fetchSummary()
  }

  const defaultOverallReport = overallProgress >= 100 && totalTasks > 0
    ? `The project is 100% complete. Congratulations to the whole team: all ${totalTasks} tracked task${totalTasks === 1 ? '' : 's'} are done, and there is no remaining work in the dashboard. Generate the overall report for a fuller final review, submission, and archive summary.`
    : `The project is ${overallProgress}% complete with ${tasksCompleted || 0} of ${totalTasks || 0} tasks marked done. Generate an overall report for the latest summariser output.`

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Page Header — New Milestone button removed per instruction */}
      <div>
        <h2 className="text-4xl font-bold text-[#131b2e]">Overview</h2>
        <p className="text-base text-[#464555] mt-1">Track milestone progress and team velocity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#f2f3ff] rounded-lg text-[#3525cd]">
              <span className="material-symbols-outlined fill">task_alt</span>
            </div>
            <span className="text-xs font-bold text-[#515f74] bg-[#d5e3fc]/50 px-2 py-1 rounded-full">{totalTasks || 0} total</span>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{tasksCompleted}</p>
            <p className="text-sm font-medium text-[#464555]">Tasks Completed</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#ffdad6] rounded-lg text-[#93000a]">
              <span className="material-symbols-outlined fill">warning</span>
            </div>
            <span className="text-xs font-bold text-[#ba1a1a] bg-[#ffdad6]/50 px-2 py-1 rounded-full">Action Req</span>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{activeBlockers}</p>
            <p className="text-sm font-medium text-[#464555]">Active Blockers</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#a44100] rounded-lg text-[#ffd2be]">
              <span className="material-symbols-outlined fill">commit</span>
            </div>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{commitsThisWeek}</p>
            <p className="text-sm font-medium text-[#464555]">Activity this week</p>
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-3 space-y-6">
          {/* Project Progression + Deadlines */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-6">
              <div>
                <h3 className="text-xl font-semibold text-[#131b2e]">Project Progression</h3>
                <p className="text-sm text-[#515f74] mt-1">Track project completion, active work, and upcoming deadlines in one place.</p>
              </div>
              <button className="text-[#3525cd] hover:bg-[#f2f3ff] p-2 rounded-full transition-colors">
                <span className="material-symbols-outlined">more_vert</span>
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.3fr,0.9fr]">
              <div className="space-y-6">
                <div className="rounded-3xl bg-[#f2f3ff] p-6">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-sm font-medium text-[#464555]">Overall Completion</p>
                    <p className="text-lg font-semibold text-[#3525cd]">{overallProgress}%</p>
                  </div>
                  <div className="w-full bg-[#e2e7ff] rounded-full h-3 mb-4 overflow-hidden">
                    <div className="bg-[#3525cd] h-3 rounded-full transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                    <p className="text-xs font-bold text-[#464555] mb-1 uppercase">To Do</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.todo || 0}</p>
                  </div>
                  <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                    <p className="text-xs font-bold text-[#464555] mb-1 uppercase">In Progress</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.in_progress || 0}</p>
                  </div>
                  <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                    <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Done</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.done || 0}</p>
                  </div>
                  <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                    <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Total Tasks</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{totalTasks || 0}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-[#fffbf1] rounded-lg border border-[#f3e4c8]">
                    <p className="text-xs font-bold text-[#8b5e34] mb-1 uppercase">Active Blockers</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{activeBlockers}</p>
                  </div>
                  <div className="p-4 bg-[#eef3ff] rounded-lg border border-[#d8e3ff]">
                    <p className="text-xs font-bold text-[#2f4bad] mb-1 uppercase">Activity this week</p>
                    <p className="text-xl font-semibold text-[#131b2e]">{commitsThisWeek}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-[#ffffff] border border-[#eaedff] p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-base font-semibold text-[#131b2e]">Upcoming Deadlines</h4>
                    <p className="text-xs text-[#65708a] mt-1">Tasks and milestone due dates to watch.</p>
                  </div>
                </div>
                <ul className="space-y-3">
                  {upcomingDeadlines.length > 0 ? upcomingDeadlines.map((d, i) => (
                    <li key={i} className="flex items-start gap-4 rounded-2xl bg-[#f8f9ff] p-4">
                      <div className={`flex flex-col items-center justify-center min-w-[3rem] rounded-xl p-2 ${d.urgent ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#e2e7ff] text-[#131b2e]'}`}>
                        <span className="text-[10px] font-bold uppercase">{d.month}</span>
                        <span className="text-xl font-semibold leading-none mt-1">{d.day}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#131b2e]">{d.title}</p>
                        <p className="text-xs text-[#464555] mt-1">{d.team}</p>
                      </div>
                    </li>
                  )) : (
                    <li className="rounded-2xl bg-[#faf8ff] p-4 text-sm text-[#464555]">No upcoming deadlines found.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Summariser Agent */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#3525cd]">summarize</span>
                  <h3 className="text-xl font-semibold text-[#131b2e]">Summariser Agent</h3>
                </div>
                <p className="text-sm text-[#515f74] mt-1">Generate the leader overall progress summary with GitHub, conflict, and deadline status.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button onClick={handleGenerateSummary} disabled={loadingSummary || cooldownRemaining > 0} className="bg-[#3525cd] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  <span className={`material-symbols-outlined text-lg ${loadingSummary ? 'animate-spin' : ''}`}>{loadingSummary ? 'progress_activity' : 'auto_awesome'}</span>
                  {loadingSummary ? 'Generating...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Overall Report')}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[#eaedff] bg-[#faf8ff] p-5 space-y-5">
              <div>
                <h4 className="text-sm font-bold text-[#131b2e] mb-2 uppercase">Overall Report</h4>
                <p className="text-sm leading-6 text-[#464555] whitespace-pre-line">
                  {summary || defaultOverallReport}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

