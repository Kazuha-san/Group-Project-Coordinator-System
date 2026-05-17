import { useMemo, useState } from 'react'

function formatMinutesAgo(timestamp) {
  if (!timestamp) return 'just now'

  const minutes = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`

  const hours = Math.floor(minutes / 60)
  return `${hours} hour${hours === 1 ? '' : 's'} ago`
}

function commitHeatColor(count) {
  if (count >= 4) return 'bg-emerald-400'
  if (count === 3) return 'bg-emerald-500/80'
  if (count === 2) return 'bg-emerald-700/70'
  if (count === 1) return 'bg-sky-700/60'
  return 'bg-slate-800'
}

function severityLabelCount(issues) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 }

  for (const issue of issues) {
    const labels = (issue.labels || []).map((label) => String(label).toLowerCase())
    if (labels.some((label) => label.includes('critical'))) counts.critical += 1
    else if (labels.some((label) => label.includes('high') || label.includes('bug'))) counts.high += 1
    else if (labels.some((label) => label.includes('medium'))) counts.medium += 1
    else counts.low += 1
  }

  return counts
}

export default function GithubPanel({ projectId, githubSnapshot, heatmap = [], onRefresh }) {
  const [refreshing, setRefreshing] = useState(false)

  const snapshot = githubSnapshot || {}
  const commits = snapshot.commits || []
  const pullRequests = snapshot.pull_requests || []
  const issues = snapshot.issues || []
  const openPullRequests = pullRequests.filter((pullRequest) => pullRequest.state === 'open')
  const issueCounts = useMemo(() => severityLabelCount(issues.filter((issue) => issue.state === 'open')), [issues])

  async function handleRefresh() {
    if (!onRefresh || refreshing) return
    setRefreshing(true)
    try {
      await onRefresh(projectId)
    } finally {
      setRefreshing(false)
    }
  }

  if (!snapshot.polled_at && !commits.length && !pullRequests.length && !issues.length) {
    return (
      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">GitHub activity</h2>
            <p className="text-xs text-slate-500">Cached repository snapshot</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/20 disabled:opacity-60"
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-8 text-center text-sm text-slate-500">
          No GitHub data yet — connect your repo to see activity
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">GitHub activity</h2>
          <p className="text-xs text-slate-500">Last updated {formatMinutesAgo(snapshot.polled_at)}</p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/20 disabled:opacity-60"
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
              <span>Commit heatmap</span>
              <span>7 days</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {heatmap.map((day) => (
                <div
                  key={day.day}
                  className={`flex h-16 flex-col justify-between rounded-xl border border-slate-800 p-2 ${commitHeatColor(day.count)}`}
                >
                  <span className="text-[10px] font-medium text-white/80">{day.day}</span>
                  <span className="text-xs font-semibold text-white">{day.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">Open pull requests</h3>
              <span className="text-xs text-slate-500">{openPullRequests.length} open</span>
            </div>
            <div className="space-y-3">
              {openPullRequests.length > 0 ? openPullRequests.slice(0, 5).map((pullRequest) => (
                <div key={pullRequest.number} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <img
                    src={pullRequest.user?.avatar_url || `https://api.dicebear.com/9.x/thumbs/svg?seed=${pullRequest.user?.login || pullRequest.number}`}
                    alt={pullRequest.user?.login || 'PR author'}
                    className="h-9 w-9 rounded-full border border-slate-700 bg-slate-800 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-100">{pullRequest.title}</p>
                    <p className="text-xs text-slate-500">#{pullRequest.number} by {pullRequest.user?.login || 'unknown'}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                    Open
                  </span>
                </div>
              )) : (
                <p className="rounded-xl border border-dashed border-slate-800 px-4 py-6 text-center text-xs text-slate-500">
                  No open pull requests right now.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-semibold text-slate-100">Repository health</h3>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2">
                <span className="text-slate-400">README</span>
                <span className={snapshot.readme_exists ? 'text-emerald-300' : 'text-rose-300'}>
                  {snapshot.readme_exists ? 'Healthy' : 'Missing'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2">
                <span className="text-slate-400">Open issues</span>
                <span className="text-slate-200">{issues.filter((issue) => issue.state === 'open').length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(issueCounts).map(([label, count]) => (
                  <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2">
                    <div className="text-slate-500 capitalize">{label}</div>
                    <div className="mt-1 text-sm font-semibold text-slate-100">{count}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-semibold text-slate-100">Latest commit volume</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-900/80 px-3 py-3">
                <div className="text-xs text-slate-500">Commits</div>
                <div className="mt-1 text-xl font-semibold text-slate-100">{commits.length}</div>
              </div>
              <div className="rounded-xl bg-slate-900/80 px-3 py-3">
                <div className="text-xs text-slate-500">Merged PRs</div>
                <div className="mt-1 text-xl font-semibold text-slate-100">
                  {pullRequests.filter((pullRequest) => pullRequest.merged_at).length}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}