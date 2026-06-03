import { useMemo, useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { githubApi } from '@/services/api'

function formatRelativeTime(dateString) {
  if (!dateString) return ''
  const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff} min ago`
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`
  return `${Math.floor(diff / 1440)} days ago`
}

export default function GithubMonitorPage() {
  const { projectId: routeProjectId } = useParams()
  const { activeProjectId, getProjectById } = useApp()
  const projectId = routeProjectId || activeProjectId
  const { showToast } = useToast()

  const currentProject = getProjectById(projectId)
  const githubUrl = currentProject?.connectors?.github || currentProject?.githubUrl || currentProject?.github_repo_url || ''
  const hasGithub = !!githubUrl

  const [githubData, setGithubData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchGithubData = useCallback(async () => {
    if (!projectId || !hasGithub) return
    setLoading(true)
    setError(null)
    try {
      const data = await githubApi.getSnapshot(projectId)
      setGithubData(data)
    } catch (err) {
      setError(err.message || 'Failed to fetch GitHub data')
    } finally {
      setLoading(false)
    }
  }, [projectId, hasGithub])

  // Fetch when projectId is known and project data is loaded (hasGithub may start false)
  useEffect(() => {
    if (projectId && hasGithub) {
      fetchGithubData()
    }
  }, [projectId, hasGithub, fetchGithubData])

  const repoLabel = useMemo(() => {
    if (!hasGithub) return 'No repository connected'
    try {
      const parsed = new URL(githubUrl)
      const parts = parsed.pathname.split('/').filter(Boolean)
      return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : githubUrl
    } catch (_) {
      return githubUrl
    }
  }, [githubUrl, hasGithub])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      if (!hasGithub) throw new Error('No GitHub connector configured for this project.')
      await githubApi.refresh(projectId)
      await fetchGithubData()
      showToast('GitHub data refreshed!', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to refresh. Rate limit may apply.', 'error')
    } finally {
      setRefreshing(false)
    }
  }

  const commits = githubData?.commits || []
  const pullRequests = githubData?.pull_requests || []
  const contributors = githubData?.contributors || []
  const issues = githubData?.issues || []
  const openIssuesCount = issues.filter(i => i.state === 'open').length
  const openPRsCount = pullRequests.filter(pr => pr.state === 'open').length
  const totalCommitsCount = commits.length
  const contributorsCount = contributors.length
  const maxContributions = Math.max(0, ...contributors.map(c => c.contributions || 0))

  const readmeExists = githubData?.readme_exists
  let docsHealth = 'Missing'
  let docsHealthBadgeClass = 'bg-[#ffdad6] border-[#ffb4ab] text-[#ba1a1a]'
  let docsHealthIcon = 'warning'
  if (readmeExists) {
    docsHealth = 'Present'
    docsHealthBadgeClass = 'bg-[#c4eed0] border-[#74b386] text-[#0d652d]'
    docsHealthIcon = 'check_circle'
  }

  const polledAt = githubData?.polled_at
  const lastUpdatedLabel = polledAt ? formatRelativeTime(polledAt) : 'Never'

  return (
    <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#131b2e]">GitHub Monitoring Panel</h2>
          <p className="text-base text-[#515f74] mt-1">Real-time analytics for {repoLabel}.</p>
        </div>
        <div className="flex items-center gap-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-full px-4 py-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ba1a1a] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ba1a1a]" />
          </span>
          <span className="text-sm font-medium text-[#464555]">{openIssuesCount} Open Issue{openIssuesCount !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {!projectId && (
        <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm text-[#515f74]">
          Select a project first to view activity.
        </div>
      )}

      {projectId && !hasGithub && !loading && (
        <div className="bg-white rounded-xl p-8 border border-[#c7c4d8] shadow-sm text-center">
          <span className="material-symbols-outlined text-4xl text-[#515f74] mb-4 block">terminal</span>
          <h3 className="text-lg font-semibold text-[#131b2e] mb-2">GitHub connector not configured</h3>
          <p className="text-sm text-[#515f74]">This project does not have a GitHub repository linked. Add a GitHub URL in project settings to enable this monitor.</p>
        </div>
      )}

      {hasGithub && loading && (
        <div className="bg-white rounded-xl p-12 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <span className="material-symbols-outlined text-4xl text-[#4f46e5] animate-spin mb-4">refresh</span>
          <p className="text-[#515f74]">Loading GitHub data...</p>
        </div>
      )}

      {hasGithub && error && !loading && (
        <div className="bg-[#ffdad6] rounded-xl p-6 border border-[#ffb4ab] flex flex-col items-start gap-4">
          <div className="flex items-center gap-2 text-[#93000a] font-semibold">
            <span className="material-symbols-outlined">error</span>
            <p>Error loading GitHub data</p>
          </div>
          <p className="text-[#93000a] text-sm">{error}</p>
          <button onClick={fetchGithubData} className="px-4 py-2 bg-white text-[#ba1a1a] border border-[#ffb4ab] rounded font-semibold text-sm hover:bg-[#ffdad6]">
            Retry
          </button>
        </div>
      )}

      {hasGithub && !loading && !error && githubData && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Top Stat Cards */}
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                <p className="text-2xl font-bold text-[#4f46e5]">{totalCommitsCount}</p>
                <p className="text-sm text-[#515f74] font-medium">Total Commits</p>
              </div>
              <div className="text-center p-4 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                <p className="text-2xl font-bold text-[#4f46e5]">{openPRsCount}</p>
                <p className="text-sm text-[#515f74] font-medium">Open PRs</p>
              </div>
              <div className="text-center p-4 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                <p className="text-2xl font-bold text-[#4f46e5]">{openIssuesCount}</p>
                <p className="text-sm text-[#515f74] font-medium">Open Issues</p>
              </div>
              <div className="text-center p-4 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                <p className="text-2xl font-bold text-[#4f46e5]">{contributorsCount}</p>
                <p className="text-sm text-[#515f74] font-medium">Contributors</p>
              </div>
            </div>
          </div>

          {/* Commits */}
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-8 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#515f74]">history</span>Last 10 Commits
            </h3>
            <div className="space-y-3">
              {commits.slice(0, 10).map((commit, i) => (
                <div key={commit.sha || i} className="flex items-start justify-between p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                  <div className="overflow-hidden">
                    <p className="text-sm font-medium text-[#131b2e] truncate" title={commit.message}>
                      {commit.message && commit.message.length > 72 ? commit.message.substring(0, 72) + '…' : (commit.message || '(no message)')}
                    </p>
                    <p className="text-xs text-[#515f74] mt-1">
                      <span className="font-semibold">{commit.author?.name || commit.author?.login || 'Unknown'}</span>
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

          <div className="col-span-1 md:col-span-4 flex flex-col gap-6">
            {/* Doc Health */}
            <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#515f74]">description</span>Doc Health
              </h3>
              <div className={`flex items-center justify-between p-3 rounded-lg border ${docsHealthBadgeClass}`}>
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined">{docsHealthIcon}</span>
                  <span className="text-sm font-medium">README.md</span>
                </div>
                <span className="text-xs font-bold bg-white rounded px-2 py-1 border shadow-sm">{docsHealth}</span>
              </div>
            </div>

            {/* Contributors */}
            <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm flex-1">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#515f74]">people</span>Contributors
              </h3>
              <div className="space-y-4">
                {contributors.map((c, i) => (
                  <div key={c.login || i} className="flex flex-col gap-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-[#131b2e]">{c.login || c.name}</span>
                      <span className="text-[#515f74]">{c.contributions} commits</span>
                    </div>
                    <div className="h-2 w-full bg-[#e0e0eb] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#4f46e5] rounded-full"
                        style={{ width: `${maxContributions > 0 ? (c.contributions / maxContributions) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
                {contributors.length === 0 && <p className="text-sm text-[#515f74]">No contributors found.</p>}
              </div>
            </div>
          </div>

          {/* Pull Requests */}
          {pullRequests.length > 0 && (
            <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#515f74]">merge</span>Pull Requests
              </h3>
              <div className="space-y-2">
                {pullRequests.slice(0, 10).map((pr, i) => {
                  const isMerged = !!pr.merged_at
                  const isClosed = pr.state === 'closed' && !isMerged
                  const statusLabel = isMerged ? 'Merged' : isClosed ? 'Closed' : 'Open'
                  const statusClass = isMerged
                    ? 'bg-[#f3e8ff] text-[#6b21a8] border border-[#e9d5ff]'
                    : isClosed
                      ? 'bg-[#e2e7ff] text-[#464555] border border-[#c7c4d8]'
                      : 'bg-[#d5e3fc] text-[#0052cc] border border-[#c7d2fe]'
                  return (
                    <div key={pr.number || i} className="flex items-center justify-between p-3 bg-[#f9fafb] rounded-lg border border-[#c7c4d8]">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span className="text-xs text-[#515f74] font-mono">#{pr.number}</span>
                        <p className={`text-sm font-medium text-[#131b2e] truncate ${isClosed ? 'line-through text-[#515f74]' : ''}`}>{pr.title}</p>
                      </div>
                      <div className="flex items-center gap-3 ml-4 shrink-0">
                        <span className="text-xs text-[#515f74]">{pr.user?.login}</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusClass}`}>{statusLabel}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="bg-white rounded-xl p-4 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm flex justify-between items-center">
            <p className="text-sm text-[#515f74] flex items-center gap-2">
              <span className="material-symbols-outlined text-base">schedule</span>Last updated {lastUpdatedLabel}
            </p>
            <button onClick={handleRefresh} disabled={refreshing} className="flex items-center gap-2 px-3 py-1.5 rounded bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#4f46e5] text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
              <span className={`material-symbols-outlined text-lg ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
