import { useState, useCallback } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'

export default function AIInsightsPage() {
  const [activeTab, setActiveTab] = useState('bottleneck')
  const { dashboardStats, conflictList, githubSnapshot } = useApp()
  const { showToast } = useToast()

  const { overallProgress, activeBlockers, tasksCompleted, totalTasks, commitsThisWeek } = dashboardStats
  const unresolvedConflicts = conflictList.filter(c => c.status !== 'resolved')

  // ─── Bottleneck State ───────────────────────────────
  const [bottlenecks, setBottlenecks] = useState(null)
  const [loadingBottlenecks, setLoadingBottlenecks] = useState(false)

  // ─── Summary State ──────────────────────────────────
  const [summary, setSummary] = useState(null)
  const [loadingSummary, setLoadingSummary] = useState(false)

  // Get active project ID from URL
  const projectId = window.location.pathname.match(/\/project\/([^/]+)/)?.[1]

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

  const fetchSummary = useCallback(async () => {
    if (!projectId) return
    setLoadingSummary(true)
    try {
      const res = await aiApi.getSummary(projectId)
      setSummary(res)
      showToast('Summary generated!', 'success')
    } catch {
      showToast('Failed to generate summary.', 'error')
    } finally {
      setLoadingSummary(false)
    }
  }, [projectId, showToast])

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="material-symbols-outlined fill text-[#3525cd] text-2xl">auto_awesome</span>
          <h2 className="text-3xl font-bold text-[#131b2e]">AI Insights</h2>
        </div>
        <p className="text-base text-[#464555]">AI-powered analysis of your project health and team performance.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => setActiveTab('bottleneck')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'bottleneck' ? 'bg-[#3525cd] text-white' : 'bg-white border border-[#c7c4d8] text-[#464555] hover:bg-[#f2f3ff]'}`}>
          <span className="material-symbols-outlined text-lg">crisis_alert</span>
          Bottleneck Detection
        </button>
        <button onClick={() => setActiveTab('summary')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'summary' ? 'bg-[#3525cd] text-white' : 'bg-white border border-[#c7c4d8] text-[#464555] hover:bg-[#f2f3ff]'}`}>
          <span className="material-symbols-outlined text-lg">summarize</span>
          Project Summarizer
        </button>
      </div>

      {activeTab === 'bottleneck' && (
        <div className="space-y-6">
          {/* Alert Card */}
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
                  <button onClick={fetchBottlenecks} disabled={loadingBottlenecks} className="bg-[#93000a] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#7a0008] transition-colors disabled:opacity-50">
                    {loadingBottlenecks ? 'Analyzing...' : 'Run Deep Analysis'}
                  </button>
                  <button className="bg-white text-[#93000a] border border-[#ffb4ab] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#ffdad6] transition-colors">View Details</button>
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
                <button onClick={fetchBottlenecks} disabled={loadingBottlenecks} className="mt-3 bg-[#2e7d32] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#1b5e20] transition-colors disabled:opacity-50">
                  {loadingBottlenecks ? 'Analyzing...' : 'Run Preventive Analysis'}
                </button>
              </div>
            </div>
          )}

          {/* Bottleneck Cards */}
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
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">{b.initials || b.member?.slice(0,2).toUpperCase() || '??'}</div>
                  <div>
                    <p className="text-sm font-medium text-[#131b2e]">{b.member || 'Team Member'}</p>
                    <p className="text-xs text-[#777587]">{b.impact || ''} • {b.days || ''}</p>
                  </div>
                </div>
                <div className="bg-[#eaedff] border border-[#c3c0ff] rounded-lg p-3 mt-4">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="material-symbols-outlined text-[#3525cd] text-sm">auto_awesome</span>
                    <span className="text-xs font-bold text-[#3525cd]">AI Suggestion</span>
                  </div>
                  <p className="text-sm text-[#464555]">{b.suggestion || b.recommendation || 'Review the bottleneck and adjust task assignments.'}</p>
                </div>
              </div>
            )) : (
              <div className="md:col-span-2 rounded-xl border border-[#c7c4d8] bg-white p-6 text-sm text-[#515f74]">
                No bottlenecks were returned for the current project.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'summary' && (
        <div className="space-y-6">
          <div className="bg-[#eaedff] border border-[#c3c0ff] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-[#3525cd]">auto_awesome</span>
              <h3 className="text-lg font-semibold text-[#3525cd]">AI-Generated Project Summary</h3>
            </div>
            <div className="bg-white rounded-lg p-5 border border-[#c7c4d8] space-y-4">
              {summary ? (
                <>
                  {summary.summary && (
                    <div>
                      <h4 className="text-sm font-bold text-[#131b2e] mb-2">📊 Overall Status</h4>
                      <p className="text-sm text-[#464555]">{typeof summary.summary === 'string' ? summary.summary : JSON.stringify(summary.summary)}</p>
                    </div>
                  )}
                  {summary.risks && (
                    <div>
                      <h4 className="text-sm font-bold text-[#131b2e] mb-2">⚠️ Key Risks</h4>
                      {Array.isArray(summary.risks) ? (
                        <ul className="text-sm text-[#464555] list-disc list-inside space-y-1">
                          {summary.risks.map((r, i) => <li key={i}>{typeof r === 'string' ? r : r.description || JSON.stringify(r)}</li>)}
                        </ul>
                      ) : (
                        <p className="text-sm text-[#464555]">{typeof summary.risks === 'string' ? summary.risks : JSON.stringify(summary.risks)}</p>
                      )}
                    </div>
                  )}
                  {summary.wins && (
                    <div>
                      <h4 className="text-sm font-bold text-[#131b2e] mb-2">✅ Wins</h4>
                      {Array.isArray(summary.wins) ? (
                        <ul className="text-sm text-[#464555] list-disc list-inside space-y-1">
                          {summary.wins.map((w, i) => <li key={i}>{typeof w === 'string' ? w : w.description || JSON.stringify(w)}</li>)}
                        </ul>
                      ) : (
                        <p className="text-sm text-[#464555]">{typeof summary.wins === 'string' ? summary.wins : JSON.stringify(summary.wins)}</p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <h4 className="text-sm font-bold text-[#131b2e] mb-2">📊 Overall Status</h4>
                    <p className="text-sm text-[#464555]">The project is {overallProgress}% complete with {tasksCompleted || 0} of {totalTasks || 0} tasks marked done.</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#131b2e] mb-2">⚠️ Key Risks</h4>
                    <ul className="text-sm text-[#464555] list-disc list-inside space-y-1">
                      <li>{activeBlockers || 0} active blocker{activeBlockers === 1 ? '' : 's'} require attention</li>
                      <li>{(githubSnapshot?.issues || []).filter(issue => issue.state === 'open').length} open GitHub issue{(githubSnapshot?.issues || []).filter(issue => issue.state === 'open').length === 1 ? '' : 's'} are visible in the repository snapshot</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#131b2e] mb-2">✅ Wins This Week</h4>
                    <ul className="text-sm text-[#464555] list-disc list-inside space-y-1">
                      <li>{commitsThisWeek || 0} commit{commitsThisWeek === 1 ? '' : 's'} logged this week</li>
                      <li>{conflictList.filter(c => c.status === 'resolved').length} resolved conflict{conflictList.filter(c => c.status === 'resolved').length === 1 ? '' : 's'} in project history</li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          </div>

          <button onClick={fetchSummary} disabled={loadingSummary} className="bg-[#3525cd] text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50">
            <span className={`material-symbols-outlined ${loadingSummary ? 'animate-spin' : ''}`}>refresh</span>
            {loadingSummary ? 'Generating...' : 'Regenerate Summary'}
          </button>
        </div>
      )}
    </div>
  )
}
