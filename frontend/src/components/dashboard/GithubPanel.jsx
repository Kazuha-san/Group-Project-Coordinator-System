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
  if (count >= 4) return 'bg-[#1b5e20] text-white border border-[#1b5e20]'
  if (count === 3) return 'bg-[#2e7d32] text-white border border-[#2e7d32]'
  if (count === 2) return 'bg-[#4caf50]/80 text-white border border-[#4caf50]/50'
  if (count === 1) return 'bg-primary/20 text-primary border border-primary/20'
  return 'bg-surface-container border border-surface-container'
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
      <section className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">GitHub activity</h2>
            <p className="text-xs text-outline">Cached repository snapshot</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-full border border-primary bg-primary/10 px-4 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/20 disabled:opacity-60"
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low px-4 py-8 text-center text-sm text-outline">
          No GitHub data yet — connect your repo to see activity
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-sm font-semibold text-on-surface">GitHub activity</h2>
          <p className="text-xs text-outline">Last updated {formatMinutesAgo(snapshot.polled_at)}</p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="rounded-full border border-primary bg-primary/10 px-4 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/20 disabled:opacity-60"
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-outline font-semibold">
              <span>Commit heatmap</span>
              <span>7 days</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {heatmap.map((day) => (
                <div
                  key={day.day}
                  className={`flex h-16 flex-col justify-between rounded-lg p-2 ${commitHeatColor(day.count)}`}
                >
                  <span className="text-[10px] font-semibold uppercase">{day.day}</span>
                  <span className="text-xs font-bold">{day.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-surface-container bg-surface-container-low p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-on-surface">Open pull requests</h3>
              <span className="text-xs text-outline">{openPullRequests.length} open</span>
            </div>
            <div className="space-y-3">
              {openPullRequests.length > 0 ? openPullRequests.slice(0, 5).map((pullRequest) => (
                <div key={pullRequest.number} className="flex items-center gap-3 rounded-lg border border-surface-container bg-surface-container-lowest p-3 soft-shadow">
                  <img
                    src={pullRequest.user?.avatar_url || `https://api.dicebear.com/9.x/thumbs/svg?seed=${pullRequest.user?.login || pullRequest.number}`}
                    alt={pullRequest.user?.login || 'PR author'}
                    className="h-9 w-9 rounded-lg border border-outline-variant object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-on-surface">{pullRequest.title}</p>
                    <p className="text-xs text-outline">#{pullRequest.number} by {pullRequest.user?.login || 'unknown'}</p>
                  </div>
                  <span className="rounded-full bg-secondary/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-secondary">
                    Open
                  </span>
                </div>
              )) : (
                <p className="rounded-lg border border-dashed border-outline-variant px-4 py-6 text-center text-xs text-outline">
                  No open pull requests right now.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-surface-container bg-surface-container-low p-4">
            <h3 className="text-sm font-semibold text-on-surface">Repository health</h3>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-surface-container-lowest px-3 py-2 border border-surface-container soft-shadow">
                <span className="text-outline">README</span>
                <span className={snapshot.readme_exists ? 'text-secondary font-semibold' : 'text-error font-semibold'}>
                  {snapshot.readme_exists ? 'Healthy' : 'Missing'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-surface-container-lowest px-3 py-2 border border-surface-container soft-shadow">
                <span className="text-outline">Open issues</span>
                <span className="text-on-surface font-semibold">{issues.filter((issue) => issue.state === 'open').length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(issueCounts).map(([label, count]) => (
                  <div key={label} className="rounded-lg border border-surface-container bg-surface-container-lowest px-3 py-2 soft-shadow">
                    <div className="text-outline font-semibold capitalize">{label}</div>
                    <div className="mt-1 text-sm font-bold text-on-surface">{count}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-surface-container bg-surface-container-low p-4">
            <h3 className="text-sm font-semibold text-on-surface">Latest commit volume</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-surface-container-lowest border border-surface-container px-3 py-3 soft-shadow">
                <div className="text-xs text-outline font-semibold">Commits</div>
                <div className="mt-1 text-xl font-bold text-on-surface">{commits.length}</div>
              </div>
              <div className="rounded-lg bg-surface-container-lowest border border-surface-container px-3 py-3 soft-shadow">
                <div className="text-xs text-outline font-semibold">Merged PRs</div>
                <div className="mt-1 text-xl font-bold text-on-surface">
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