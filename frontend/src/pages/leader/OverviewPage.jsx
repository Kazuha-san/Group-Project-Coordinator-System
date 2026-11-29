import { lazy, Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

const ProgressDashboard = lazy(() => import('./ProgressDashboard'))
const AIInsightsPage = lazy(() => import('./AIInsightsPage'))

export default function OverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    activeProjectId,
    dashboardStats,
    dashboardDeadlines,
    memberProgress,
    conflictList,
    kanbanColumns,
    insightsLastFetched,
    insightsLoading,
  } = useApp()
  const activeView = searchParams.get('view') === 'ai' ? 'ai' : 'progress'
  const [overviewLastUpdated, setOverviewLastUpdated] = useState(() => new Date())
  const lastUpdated = insightsLastFetched
    ? insightsLastFetched.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : 'Loading...'

  useEffect(() => {
    if (activeView === 'progress') setOverviewLastUpdated(new Date())
  }, [activeView, activeProjectId, dashboardStats, dashboardDeadlines, memberProgress, conflictList, kanbanColumns])

  const overviewUpdatedAt = overviewLastUpdated.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })

  const selectView = (view) => {
    const nextParams = new URLSearchParams(searchParams)
    if (view === 'ai') {
      nextParams.set('view', 'ai')
    } else {
      nextParams.delete('view')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const buttonClass = (view) => (
    `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
      activeView === view
        ? 'bg-white text-[#3525cd] shadow-sm'
        : 'text-[#515f74] hover:text-[#3525cd]'
    }`
  )

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {activeView === 'ai' ? (
            <>
              <div className="flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined fill text-[#4f46e5] text-2xl">auto_awesome</span>
                <h2 className="text-2xl font-bold text-[#131b2e]">AI Insights</h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm text-[#515f74]">Last updated {lastUpdated}</span>
                {insightsLoading && (
                  <span className="text-xs font-medium text-[#4f46e5]">Processing insight queue...</span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined text-[#4f46e5] text-2xl">dashboard</span>
                <h2 className="text-2xl font-bold text-[#131b2e]">Overview</h2>
              </div>
              <span className="text-sm text-[#515f74]">Last updated {overviewUpdatedAt}</span>
            </>
          )}
        </div>
        <div className="inline-flex w-fit rounded-xl bg-[#f2f3ff] p-1" role="group" aria-label="Overview section">
          <button
            type="button"
            className={buttonClass('progress')}
            aria-pressed={activeView === 'progress'}
            onClick={() => selectView('progress')}
          >
            Progress
          </button>
          <button
            type="button"
            className={buttonClass('ai')}
            aria-pressed={activeView === 'ai'}
            onClick={() => selectView('ai')}
          >
            AI Insights
          </button>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="animate-pulse rounded-xl border border-[#c7c4d8] bg-white p-6 text-sm text-[#515f74]">
            Loading overview...
          </div>
        }
      >
        {activeView === 'ai'
          ? <AIInsightsPage embedded />
          : <ProgressDashboard embedded />}
      </Suspense>
    </div>
  )
}
