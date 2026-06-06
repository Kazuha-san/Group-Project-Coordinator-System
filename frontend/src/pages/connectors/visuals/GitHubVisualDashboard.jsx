import { useMemo } from 'react'

function formatRelativeTime(dateString) {
  if (!dateString) return ''
  const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff} min ago`
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`
  return `${Math.floor(diff / 1440)} days ago`
}

// Generate commit activity data for last 14 days
function getCommitActivity(commits) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (13 - i))
    const dateStr = date.toISOString().slice(0, 10)
    return { dateStr, dayName: date.toLocaleDateString('en-US', { weekday: 'short' }) }
  })
  
  const counts = days.map(d => ({
    ...d,
    count: commits.filter(c => {
      const cDate = c.committed_at || ''
      return cDate.slice(0, 10) === d.dateStr
    }).length
  }))
  
  const maxCount = Math.max(0, ...counts.map(c => c.count))
  return { days: counts, maxCount }
}

export default function GitHubVisualDashboard({ githubData }) {
  const commits = githubData?.commits || []
  const pullRequests = githubData?.pull_requests || []
  const contributors = githubData?.contributors || []
  const issues = githubData?.issues || []
  const branches = githubData?.branches || []
  const defaultBranch = githubData?.default_branch || 'main'
  
  const openIssuesCount = issues.filter(i => i.state === 'open').length
  const openPRsCount = pullRequests.filter(pr => pr.state === 'open').length
  const totalCommitsCount = commits.length
  const contributorsCount = contributors.length
  const branchCount = branches.length
  const branchesAheadCount = branches.filter((branch) => !branch.default && branch.ahead_by > 0).length
  const branchesBehindCount = branches.filter((branch) => !branch.default && branch.behind_by > 0).length
  const branchesDivergedCount = branches.filter((branch) => !branch.default && branch.status === 'diverged').length

  const lastUpdatedLabel = formatRelativeTime(githubData?.polled_at)
  const maxContributions = Math.max(0, ...contributors.map(c => c.contributions || 0))
  
  // Commit activity for chart
  const commitActivity = useMemo(() => getCommitActivity(commits), [commits])
  const hasRecentCommits = commits.some(c => {
    const cDate = c.committed_at || ''
    const diffDays = (Date.now() - new Date(cDate).getTime()) / (1000 * 60 * 60 * 24)
    return diffDays < 1
  })

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{totalCommitsCount}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Total Commits</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{openPRsCount}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Open PRs</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{openIssuesCount}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Open Issues</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{contributorsCount}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Contributors</p>
        </div>
      </div>

      {/* Commit Activity Mini-Chart */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-[#131b2e]">Commit Activity — Last 14 Days</h3>
        </div>
        <div className="flex items-end gap-1 h-24">
          {commitActivity.days.map((day, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div 
                className={`w-full rounded-t-md ${day.count > 0 ? 'bg-[#3525cd]' : 'bg-[#f2f3ff]'}`}
                style={{ height: day.count > 0 ? `${Math.max(12, (day.count / (commitActivity.maxCount || 1)) * 100)}%` : '4px' }}
              />
              <span className="text-[10px] text-[#515f74]">{day.dayName}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Commits */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-[#131b2e]">Recent Commits</h3>
          {commits.length > 0 && (
            <span className={`inline-block w-2 h-2 rounded-full ${hasRecentCommits ? 'bg-[#3525cd] animate-pulse' : 'bg-[#515f74]'}`}></span>
          )}
        </div>
        <div className="space-y-3">
          {commits.slice(0, 10).map((commit, i) => (
            <div key={commit.sha || i} className="p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] hover:bg-[#f8f9ff] transition-colors flex items-start gap-3">
              <div className="w-1 h-full bg-[#3525cd] rounded flex-shrink-0"></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#131b2e] truncate" title={commit.message}>
                  {commit.message && commit.message.length > 72 ? commit.message.substring(0, 72) + '…' : (commit.message || '(no message)')}
                </p>
                <p className="text-xs text-[#464555] mt-1">
                  <span className="font-semibold text-[#3525cd]">{commit.author?.name || commit.author?.login || 'Unknown'}</span>
                </p>
              </div>
              <div className="text-xs text-[#515f74] whitespace-nowrap ml-4">
                {formatRelativeTime(commit.committed_at)}
              </div>
            </div>
          ))}
          {commits.length === 0 && <p className="text-sm text-[#515f74]">No commits found.</p>}
        </div>
      </div>

      {/* Branch Explorer */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Branch Explorer</h3>

        {/* Top pills */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex gap-3 flex-wrap">
            <div className="flex items-start gap-3 bg-[#f8f9ff] border border-[#e9e9ff] rounded-full px-3 py-2">
              <span className="material-symbols-outlined text-sm text-[#3525cd]">call_split</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#131b2e]">{branchCount}</span>
                <span className="text-xs text-[#6b7280]">Total Branches</span>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-[#fff] border border-[#e9e9ff] rounded-full px-3 py-2">
              <span className="material-symbols-outlined text-sm text-[#3525cd]">star</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#131b2e]">{defaultBranch}</span>
                <span className="text-xs text-[#6b7280]">Default Branch</span>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-[#fff] border border-[#e9e9ff] rounded-full px-3 py-2">
              <span className="material-symbols-outlined text-sm text-[#059669]">arrow_upward</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#131b2e]">{branchesAheadCount}</span>
                <span className="text-xs text-[#6b7280]">Ahead</span>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-[#fff] border border-[#e9e9ff] rounded-full px-3 py-2">
              <span className="material-symbols-outlined text-sm text-[#f59e0b]">arrow_downward</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#131b2e]">{branchesBehindCount + branchesDivergedCount}</span>
                <span className="text-xs text-[#6b7280]">Behind / Diverged</span>
              </div>
            </div>
          </div>
        </div>

        {/* Branch list */}
        <div className="space-y-2">
          {branches.length === 0 && (
            <div className="flex items-center gap-3 text-sm text-[#6b7280]">
              <span className="material-symbols-outlined text-[#3525cd]">branch</span>
              <span>No branch data available for this repository yet.</span>
            </div>
          )}

          {branches.length === 1 && branches[0].default && (
            <div className="flex items-center gap-3 text-sm text-[#6b7280]">
              <span className="material-symbols-outlined text-[#3525cd]">call_split</span>
              <span>No feature branches yet</span>
            </div>
          )}

          {branches.slice(0, 8).map((branch) => {
            const committed = branch.commit?.committed_at || branch.last_commit?.committed_at || branch.pushed_at || branch.updated_at || null
            const commitMsg = branch.commit?.message || branch.last_commit?.message || branch.latest_commit_message || branch.commit_message || ''
            const daysAgo = committed ? Math.floor((Date.now() - new Date(committed).getTime()) / (1000 * 60 * 60 * 24)) : null
            const stale = daysAgo !== null && daysAgo > 5
            const statusBadge = branch.default ? 'default' : (branch.status === 'diverged' ? 'diverged' : (branch.ahead_by > 0 ? 'ahead' : (branch.behind_by > 0 ? 'behind' : 'in-sync')))

            const badgeClasses = {
              ahead: 'bg-[#ecfdf5] text-[#059669] border border-[#d1fae5]',
              behind: 'bg-[#fff7ed] text-[#92400e] border border-[#ffedd5]',
              default: 'bg-[#eef2ff] text-[#3525cd] border border-[#e9e7ff]',
              diverged: 'bg-[#fff1f2] text-[#b91c1c] border border-[#fee2e2]',
              'in-sync': 'bg-[#eef2ff] text-[#3525cd] border border-[#e9e7ff]'
            }

            return (
              <div key={branch.name} className="p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] hover:bg-[#f8f9ff] transition-colors flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <div className="truncate">
                      <p className="text-sm font-medium text-[#131b2e] font-mono truncate">{branch.name}</p>
                      <p className="text-xs text-[#515f74] truncate">{commitMsg ? (commitMsg.length > 40 ? commitMsg.slice(0,40) + '…' : commitMsg) : '(no recent commit)'}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${badgeClasses[statusBadge] || badgeClasses['in-sync']}`}>{statusBadge}</span>
                      {daysAgo === null ? (
                        <span className="text-xs text-[#515f74]">—</span>
                      ) : (
                        <span className={`text-xs ${stale ? 'text-[#b91c1c]' : 'text-[#059669]'}`}>{daysAgo} day{daysAgo !== 1 ? 's' : ''} ago</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {branches.length > 8 && <p className="text-xs text-[#515f74]">Showing the first 8 branches. Refresh to update branch status.</p>}
        </div>
      </div>

      {/* Contributors */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Contributors</h3>
        <div className="space-y-4">
          {contributors.map((c, i) => (
            <div key={c.login || i} className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-[#131b2e]">{c.login || c.name}</span>
                <span className="text-[#515f74]">{c.contributions} commits</span>
              </div>
              <div className="h-2 w-full bg-[#f2f3ff] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#3525cd] rounded-full"
                  style={{ width: `${maxContributions > 0 ? (c.contributions / maxContributions) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
          {contributors.length === 0 && <p className="text-sm text-[#515f74]">No contributors found.</p>}
        </div>
      </div>

      {/* Pull Requests */}
      {pullRequests.length > 0 && (
        <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
          <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Pull Requests</h3>
          <div className="space-y-2">
            {pullRequests.slice(0, 10).map((pr, i) => {
              const isMerged = !!pr.merged_at
              const isClosed = pr.state === 'closed' && !isMerged
              const statusLabel = isMerged ? 'Merged' : isClosed ? 'Closed' : 'Open'
              const statusClasses = {
                Merged: 'bg-[#f3e8ff] text-[#6b21a8] border border-[#e9d5ff]',
                Closed: 'bg-[#e2e7ff] text-[#464555] border border-[#c7c4d8]',
                Open: 'bg-[#d5e3fc] text-[#0052cc] border border-[#c7d2fe]'
              }
              return (
                <div key={pr.number || i} className="p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] hover:bg-[#f8f9ff] transition-colors flex items-center justify-between">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-xs text-[#515f74] font-mono">#{pr.number}</span>
                    <p className={`text-sm font-medium text-[#131b2e] truncate ${isClosed ? 'line-through text-[#515f74]' : ''}`}>{pr.title}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-4 shrink-0">
                    <span className="text-xs text-[#515f74]">{pr.user?.login}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusClasses[statusLabel] || statusClasses.Open}`}>{statusLabel}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Last updated (inline text above chat button) */}
      <div className="flex justify-end mb-4">
        <p className="text-xs text-[#515f74] flex items-center gap-1">
          <span className="material-symbols-outlined text-[12px]">schedule</span>Last updated {lastUpdatedLabel}
        </p>
      </div>
    </div>
  )
}
