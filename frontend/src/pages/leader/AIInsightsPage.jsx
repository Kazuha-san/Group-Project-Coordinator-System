import { useCallback, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'
import { setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'

const CATEGORY_LABELS = {
  commit_silence: "Commit Silence",
  overdue_task: "Overdue",
  low_velocity: "Low Velocity",
  conflict: "Conflict",
  deadline_risk: "Deadline Risk",
  blocked_dependency: "Blocked",
};

export default function AIInsightsPage() {
  const { dashboardStats, conflictList, memberProgress } = useApp()
  const { showToast } = useToast()
  const { projectId } = useParams()
  const { activeBlockers } = dashboardStats
  const unresolvedConflicts = conflictList.filter(c => c.status !== 'resolved')
  const [bottlenecks, setBottlenecks] = useState(null)
  const [loadingBottlenecks, setLoadingBottlenecks] = useState(false)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)

  const fetchBottlenecks = useCallback(async () => {
    if (!projectId) return
    setLoadingBottlenecks(true)
    try {
      const res = await aiApi.getBottlenecks(projectId)
      setBottlenecks(res.bottlenecks || [])
      showToast('Bottleneck analysis complete!', 'success')
    } catch {
      showToast('Failed to run bottleneck analysis.', 'error')
    } finally {
      setLoadingBottlenecks(false)
    }
  }, [projectId, showToast])

  useEffect(() => {
    if (!projectId) return
    const update = () => setCooldownRemaining(timeRemaining('bottleneck', projectId))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [projectId])

  const handleRunBottlenecks = async () => {
    if (!projectId) return
    setCooldown('bottleneck', projectId)
    setCooldownRemaining(timeRemaining('bottleneck', projectId))
    await fetchBottlenecks()
  }

  const { fetchMemberProgress } = useApp()

  useEffect(() => {
    if (projectId) {
      fetchMemberProgress(projectId)
    }
  }, [projectId, fetchMemberProgress])

  const resolvedMemberProgress = memberProgress || []

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="material-symbols-outlined fill text-[#3525cd] text-2xl">auto_awesome</span>
          <h2 className="text-3xl font-bold text-[#131b2e]">AI Insights</h2>
        </div>
        <p className="text-base text-[#464555]">AI-powered bottleneck analysis of your project health and team performance.</p>
      </div>

      <div className="space-y-6">
        {activeBlockers > 0 ? (
          <div className="bg-[#ffdad6] border border-[#ffb4ab] rounded-xl p-6 flex gap-4 animate-slide-up">
            <div className="w-12 h-12 bg-[#93000a] rounded-xl flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-white text-2xl">warning</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#93000a] mb-1">Critical Bottleneck Detected</h3>
              <p className="text-sm text-[#93000a]/80">
                We detected {unresolvedConflicts.length || 'some'} unresolved conflict{unresolvedConflicts.length === 1 ? '' : 's'} that may be blocking project progress{unresolvedConflicts[0]?.title ? `, notably: "${unresolvedConflicts[0].title}".` : '.'}
              </p>
              <div className="flex gap-3 mt-4">
                <button onClick={handleRunBottlenecks} disabled={loadingBottlenecks || cooldownRemaining > 0} className="bg-[#93000a] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#7a0008] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {loadingBottlenecks ? 'Analyzing...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Run Deep Analysis')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#e8f5e9] border border-[#a5d6a7] rounded-xl p-6 flex gap-4 animate-slide-up">
            <div className="w-12 h-12 bg-[#2e7d32] rounded-xl flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-white text-2xl">check_circle</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#2e7d32] mb-1">All Clear</h3>
              <p className="text-sm text-[#2e7d32]/80">No active bottlenecks or blocker conflicts detected on the team dashboard right now.</p>
              <button onClick={handleRunBottlenecks} disabled={loadingBottlenecks || cooldownRemaining > 0} className="mt-3 bg-[#2e7d32] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#1b5e20] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {loadingBottlenecks ? 'Analyzing...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Run Preventive Analysis')}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bottlenecks === null ? (
            <div className="md:col-span-2 rounded-xl border border-dashed border-[#c7c4d8] bg-white p-6 text-sm text-[#515f74]">
              Run analysis to generate bottlenecks from current tasks, conflicts, and repository activity.
            </div>
          ) : bottlenecks.length > 0 ? bottlenecks.map((b, i) => (
            <div key={i} className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 hover:shadow-md transition-shadow">
  <div className="flex justify-between items-start mb-4">
    <h4 className="text-lg font-semibold text-[#131b2e]">{b.title}</h4>
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${(b.severity || '').toLowerCase() === 'high' ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#ffdbcc] text-[#7b2f00]'}`}>{b.severity || 'Medium'}</span>
    {b.category && (
      <span className="ml-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e0e0e0] text-[#555]">{CATEGORY_LABELS[b.category] || b.category}</span>
    )}
  </div>
  <div className="flex items-center gap-3 mb-3">
    <div className="w-8 h-8 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">
      {b.member?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??'}
    </div>
    <div>
      <p className="text-sm font-medium text-[#131b2e]">{b.member || 'Team Member'}</p>
      <p className="text-sm text-[#464555]">{b.description}</p>
    </div>
  </div>
  <div className="bg-[#eaedff] border border-[#c3c0ff] rounded-lg p-3 mt-4">
    <div className="flex items-center gap-1 mb-1">
      <span className="material-symbols-outlined text-[#3525cd] text-sm">auto_awesome</span>
      <span className="text-xs font-bold text-[#3525cd]">AI Suggestion</span>
    </div>
    <p className="text-sm text-[#464555]">{b.action}</p>
  </div>
</div>
          )) : (
            <div className="md:col-span-2 rounded-xl border border-[#c7c4d8] bg-white p-6 text-sm text-[#515f74]">
              No bottlenecks were returned for the current project.
            </div>
          )}
        </div>

        <section className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
          <div className="mb-4">
            <h3 className="text-xl font-semibold text-[#131b2e]">Team Performance</h3>
            <p className="text-sm text-[#464555]">Comparative task and repository activity scores for bottleneck review.</p>
          </div>
          <div className="space-y-4">
            {(resolvedMemberProgress && resolvedMemberProgress.length > 0) ? resolvedMemberProgress.map((p, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className={`w-28 text-right text-sm font-medium truncate ${p.isMe ? 'text-[#3525cd] font-bold' : 'text-[#464555]'}`}>{p.name}</div>
                <div className="flex-1 h-6 bg-[#dae2fd] rounded-r-sm overflow-hidden">
                  <div className={`h-full rounded-r-sm transition-all duration-1000 ${p.isMe ? 'bg-[#3525cd]' : 'bg-[#c7c4d8]'}`} style={{ width: `${p.score}%` }} />
                </div>
                <div className={`w-8 text-sm font-medium ${p.isMe ? 'text-[#3525cd] font-bold' : 'text-[#464555]'}`}>{p.score}</div>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#464555]">
                Team performance appears here once members have tasks or GitHub activity.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
