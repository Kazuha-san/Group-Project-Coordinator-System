import { useCallback, useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'
import { setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'

export default function TeamOverview() {
  const { user, assignedTasksList, githubSnapshot, dashboardStats, memberProgress } = useApp()
  const { projectId } = useParams()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [taskSummaries, setTaskSummaries] = useState([])
  const [loadingSummaries, setLoadingSummaries] = useState(false)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)

  // Get member progress data for current user
  const userProgress = useMemo(() => {
    if (!memberProgress) return null
    // Handle both array format and object format with members array
    const membersArray = Array.isArray(memberProgress) ? memberProgress : (memberProgress.members || [])
    return membersArray.find(m => m.user_id === user?.id || m.id === user?.id)
  }, [memberProgress, user])

  const done = assignedTasksList.filter(task => task.status === 'Done' || task.done).length
  const total = assignedTasksList.length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const activityThisWeek = dashboardStats?.commitsThisWeek || (githubSnapshot?.commits?.length || 0)
  const githubUsername = (user?.github_username || '').toLowerCase()
  const userName = (user?.name || '').toLowerCase()
  const myCommits = (githubSnapshot?.commits || []).filter(commit => {
    const authorLogin = (commit.author?.login || '').toLowerCase()
    const authorName = (commit.author?.name || '').toLowerCase()
    return (githubUsername && authorLogin === githubUsername) ||
      (userName && authorName.includes(userName))
  }).length

  const fetchPersonalSummary = useCallback(async () => {
    if (!projectId) return
    setLoadingSummaries(true)
    try {
      const res = await aiApi.getSummary(projectId, { summaryType: 'member' })
      setTaskSummaries(res.task_summaries || [])
      showToast('Personal task summaries generated!', 'success')
    } catch {
      showToast('Failed to generate personal task summaries.', 'error')
    } finally {
      setLoadingSummaries(false)
    }
  }, [projectId, showToast])

  useEffect(() => {
    if (!projectId) return
    const update = () => setCooldownRemaining(timeRemaining('summary', projectId))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [projectId])

  const handleGeneratePersonalSummary = async () => {
    if (!projectId) return
    setCooldown('summary', projectId)
    setCooldownRemaining(timeRemaining('summary', projectId))
    await fetchPersonalSummary()
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h2 className="text-3xl font-semibold text-[#131b2e]">{user?.name || 'User'}</h2>
        <p className="text-base text-[#464555]">Personal Progress & Activity Overview</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 flex flex-col md:flex-row items-center justify-center gap-6 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#dae2fd] rounded-full opacity-50 blur-3xl" />
          <div className="relative w-64 h-64 flex items-center justify-center z-10">
            <svg className="w-full h-full" viewBox="0 0 120 120">
              <circle className="text-[#e2e7ff]" cx="60" cy="60" fill="none" r="54" stroke="currentColor" strokeWidth="8" />
              <circle className="text-[#3525cd] progress-ring__circle" cx="60" cy="60" fill="none" r="54" stroke="currentColor" strokeDasharray="339.292" strokeDashoffset={339.292 * (1 - pct / 100)} strokeLinecap="round" strokeWidth="8" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-[#131b2e]">{pct}%</span>
              <span className="text-sm font-medium text-[#464555]">Overall Progress</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 z-10 w-full md:w-auto">
            {[
              { icon: 'checklist', bg: 'bg-[#d5e3fc]', value: done, label: 'Tasks Completed' },
              { icon: 'commit', bg: 'bg-[#dae2fd]', value: activityThisWeek, label: 'Activity this week' },
              { icon: 'assignment', bg: 'bg-[#a44100]', value: total, label: 'Assigned Tasks' }
            ].map((s, i) => (
              <div key={i} className="bg-[#faf8ff] border border-[#c7c4d8] rounded-lg p-4 flex items-center gap-4 min-w-[200px]">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-[#3525cd] ${s.bg}`}>
                  <span className="material-symbols-outlined">{s.icon}</span>
                </div>
                <div>
                  <div className="text-xl font-semibold text-[#131b2e]">{s.value}</div>
                  <div className="text-xs font-bold text-[#464555] uppercase">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Member Progress Scores - New 4-Score Breakdown */}
        <section className="lg:col-span-4 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-[#131b2e]">Your Progress</h3>
          </div>
          {userProgress ? (
            <div className="space-y-4">
              {/* Task Completion Rate */}
              <div className="p-4 bg-[#faf8ff] border border-[#eaedff] rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-[#777587] uppercase">Task Completion</span>
                  <span className="text-lg font-bold text-[#3525cd]">{userProgress.task_completion_rate}%</span>
                </div>
                <div className="w-full bg-[#e2e7ff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#3525cd] h-2 rounded-full" style={{ width: `${userProgress.task_completion_rate}%` }} />
                </div>
                <p className="text-xs text-[#464555] mt-1">Tasks completed vs assigned</p>
              </div>

              {/* Verification Health */}
              <div className="p-4 bg-[#faf8ff] border border-[#eaedff] rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-[#777587] uppercase">Verification Health</span>
                  <span className="text-lg font-bold text-[#3525cd]">{userProgress.verification_health}%</span>
                </div>
                <div className="w-full bg-[#e2e7ff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#3525cd] h-2 rounded-full" style={{ width: `${userProgress.verification_health}%` }} />
                </div>
                <p className="text-xs text-[#464555] mt-1">Quality of verified work (not penalized by slow reviewers)</p>
              </div>

              {/* GitHub Activity Index */}
              {userProgress.github_activity_index !== null && (
                <div className="p-4 bg-[#faf8ff] border border-[#eaedff] rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-[#777587] uppercase">GitHub Activity</span>
                    <span className="text-lg font-bold text-[#3525cd]">{userProgress.github_activity_index}%</span>
                  </div>
                  <div className="w-full bg-[#e2e7ff] rounded-full h-2 overflow-hidden">
                    <div className="bg-[#3525cd] h-2 rounded-full" style={{ width: `${userProgress.github_activity_index}%` }} />
                  </div>
                  <p className="text-xs text-[#464555] mt-1">PRs merged, code reviews, issue closures</p>
                </div>
              )}

              {/* Combined Score */}
              <div className="p-4 bg-[#f2f3ff] border border-[#d8e3ff] rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-[#464555] uppercase">Combined Score</span>
                  <span className="text-2xl font-bold text-[#3525cd]">{userProgress.combined_score}%</span>
                </div>
                <p className="text-xs text-[#464555] mt-1">Weighted blend of all scores</p>
              </div>

              {/* Task Count */}
              <div className="flex justify-between items-center py-2 border-t border-[#e2e7ff]">
                <span className="text-sm text-[#464555]">Total Tasks</span>
                <span className="text-sm font-semibold text-[#131b2e]">{userProgress.completed} / {userProgress.total}</span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-dashed border-[#c7c4d8] text-sm text-[#464555] bg-[#faf8ff]">
              Generate a personal progress report to see your detailed scores.
            </div>
          )}
        </section>

        <section className="lg:col-span-4 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-[#131b2e]">Active Tasks</h3>
            <button onClick={() => navigate('../tasks')} className="text-[#3525cd] text-xs font-bold">View All</button>
          </div>
          <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
            {assignedTasksList.length > 0 ? assignedTasksList.map((t, i) => (
              <div key={i} onClick={() => navigate('../tasks')} className="p-3 border border-[#c7c4d8] rounded-lg hover:shadow-sm transition-shadow bg-[#faf8ff] cursor-pointer">
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${t.priorityColor}`}>{t.priority}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#dae2fd] text-[#464555] flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${t.statusDot}`} />{t.status}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-[#131b2e] mb-1">{t.title}</h4>
                <p className="text-xs text-[#464555] truncate">{t.desc}</p>
              </div>
            )) : (
              <div className="p-4 rounded-lg border border-dashed border-[#c7c4d8] text-sm text-[#464555] bg-[#faf8ff]">
                No tasks assigned to you yet.
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-8 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#3525cd]">summarize</span>
                <h3 className="text-xl font-semibold text-[#131b2e]">Personal Task Summariser</h3>
              </div>
              <p className="text-sm text-[#464555] mt-1">Short summaries and status notes for tasks assigned to you.</p>
            </div>
            <button onClick={handleGeneratePersonalSummary} disabled={loadingSummaries || cooldownRemaining > 0} className="bg-[#3525cd] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <span className={`material-symbols-outlined text-lg ${loadingSummaries ? 'animate-spin' : ''}`}>{loadingSummaries ? 'progress_activity' : 'auto_awesome'}</span>
              {loadingSummaries ? 'Generating...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Generate Summary')}
            </button>
          </div>

          <div className="space-y-3">
            {taskSummaries.length > 0 ? taskSummaries.map(task => (
              <div key={task.task_id || task.title} className="rounded-lg border border-[#eaedff] bg-[#faf8ff] p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <h4 className="text-sm font-semibold text-[#131b2e]">{task.title}</h4>
                  <span className="inline-flex w-fit items-center rounded-full bg-[#dae2fd] px-2.5 py-1 text-[11px] font-bold uppercase text-[#464555]">Task Status</span>
                </div>
                <p className="text-sm leading-6 text-[#464555] mt-2">{task.summary}</p>
                <p className="text-sm leading-6 text-[#131b2e] mt-2 whitespace-pre-line">{task.status}</p>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#464555]">
                Generate a personal summary to review every task assigned to you.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

