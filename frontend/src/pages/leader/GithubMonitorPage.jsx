import { useMemo, useState, useEffect } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

export default function GithubMonitorPage() {
  const { activeProjectId, getProjectById, heatmapData, pullRequests, githubSnapshot, driveSnapshot, refreshGithub, refreshDrive } = useApp()
  const { showToast } = useToast()
  const [refreshing, setRefreshing] = useState(false)
  const currentProject = getProjectById(activeProjectId)
  const isSoftware = currentProject?.project_type === 'software' || !currentProject?.project_type

  useEffect(() => {
    if (!activeProjectId) return
    if (isSoftware && !githubSnapshot) {
      refreshGithub().catch(() => {})
    } else if (!isSoftware && !driveSnapshot) {
      refreshDrive().catch(() => {})
    }
  }, [activeProjectId, githubSnapshot, driveSnapshot, refreshGithub, refreshDrive, isSoftware])

  const repoLabel = useMemo(() => {
    if (isSoftware) {
      const repoUrl = currentProject?.githubUrl || currentProject?.github_repo_url || ''
      if (!repoUrl) return 'No repository connected'
      try {
        const parsed = new URL(repoUrl)
        const parts = parsed.pathname.split('/').filter(Boolean)
        return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : repoUrl
      } catch (_) {
        return repoUrl
      }
    } else {
      const driveUrl = currentProject?.driveFolderUrl || currentProject?.drive_folder_url || ''
      if (!driveUrl) return 'No Drive folder connected'
      return 'Google Drive Folder'
    }
  }, [currentProject, isSoftware])

  const snapshot = isSoftware ? githubSnapshot : driveSnapshot
  const openIssues = isSoftware
    ? (githubSnapshot?.issues || []).filter(i => i.state === 'open').length
    : (driveSnapshot?.recent_changes || []).length
  const polledAt = snapshot?.polled_at
  const lastUpdatedLabel = polledAt
    ? (() => {
        const diff = Math.floor((Date.now() - new Date(polledAt).getTime()) / 60000)
        if (diff < 1) return 'Just now'
        if (diff < 60) return `${diff} min ago`
        return `${Math.floor(diff / 60)} hr ago`
      })()
    : 'Never'

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      if (isSoftware) {
        await refreshGithub()
        showToast('GitHub data refreshed!', 'success')
      } else {
        await refreshDrive()
        showToast('Drive data refreshed!', 'success')
      }
    } catch {
      showToast('Failed to refresh. Rate limit may apply.', 'error')
    } finally {
      setRefreshing(false)
    }
  }

  // Keep modal visibility in local state so the Cancel/back button works
  return (
    <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#131b2e]">{isSoftware ? 'GitHub' : 'File'} Monitoring Panel</h2>
          <p className="text-base text-[#515f74] mt-1">Real-time analytics for {repoLabel}.</p>
        </div>
        <div className="flex items-center gap-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-full px-4 py-2">
          <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ba1a1a] opacity-75" /><span className="relative inline-flex rounded-full h-3 w-3 bg-[#ba1a1a]" /></span>
          <span className="text-sm font-medium text-[#464555]">{isSoftware ? `${openIssues} Open Issue${openIssues !== 1 ? 's' : ''}` : `${openIssues} Recent Update${openIssues !== 1 ? 's' : ''}`}</span>
        </div>
      </div>

      {!activeProjectId && (
        <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm text-[#515f74]">
          Select a project first to view activity.
        </div>
      )}

      {isSoftware ? (
        // GitHub monitoring view
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-8 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-6 flex items-center gap-2"><span className="material-symbols-outlined text-[#515f74]">grid_on</span>7-Day Commit Activity</h3>
            <div className="space-y-5">
              {heatmapData.map((row, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-20 text-sm font-medium text-[#515f74] truncate">{row.name}</div>
                  <div className="flex gap-1 flex-1">{row.days.map((h, j) => (<div key={j} className={`h-8 flex-1 rounded-sm heat-${h}`} />))}</div>
                  <div className="w-10 text-right text-sm font-semibold text-[#131b2e]">{row.total}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-1 md:col-span-4 bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2"><span className="material-symbols-outlined text-[#515f74]">description</span>Doc Health</h3>
            <div className="space-y-3">
              {githubSnapshot?.readme_exists !== false ? (
                <div className="flex items-center justify-between p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]"><div className="flex items-center gap-3"><span className="material-symbols-outlined text-[#30a14e]">check_circle</span><span className="text-sm font-medium">README.md</span></div><span className="text-xs font-bold text-[#515f74] bg-white rounded px-2 py-1 border border-[#c7c4d8]">Up to date</span></div>
              ) : (
                <div className="flex items-center justify-between p-3 bg-[#ffdad6] rounded-lg border border-[#ffb4ab]"><div className="flex items-center gap-3"><span className="material-symbols-outlined text-[#ba1a1a]">warning</span><span className="text-sm font-medium text-[#93000a]">README.md</span></div><span className="text-xs font-bold text-[#ba1a1a] bg-white rounded px-2 py-1 border border-[#ffb4ab]">Missing</span></div>
              )}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2"><span className="material-symbols-outlined text-[#515f74]">call_merge</span>Recent Pull Requests</h3>
            <table className="w-full text-left border-collapse">
              <thead><tr className="border-b border-[#c7c4d8]">{['PR Title','Author','Status','Updated'].map((h,i)=>(<th key={i} className={`pb-3 text-xs font-bold text-[#515f74] uppercase ${i===3?'text-right':''}`}>{h}</th>))}</tr></thead>
              <tbody className="divide-y divide-[#c7c4d8]">{pullRequests.map((pr,i)=>(<tr key={i}><td className={`py-4 text-sm font-medium ${pr.strikethrough?'line-through text-[#777587]':'text-[#131b2e]'}`}>{pr.title}</td><td className="py-4 text-sm text-[#515f74]">{pr.author}</td><td className="py-4"><span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${pr.statusColor}`}>{pr.status}</span></td><td className="py-4 text-sm text-[#515f74] text-right">{pr.updated}</td></tr>))}</tbody>
            </table>
          </div>
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
            <div className="flex justify-between items-center">
              <p className="text-sm text-[#515f74] flex items-center gap-2"><span className="material-symbols-outlined text-base">schedule</span>Last updated {lastUpdatedLabel}</p>
              <button onClick={handleRefresh} disabled={refreshing} className="flex items-center gap-2 px-3 py-1.5 rounded bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#4f46e5] text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                <span className={`material-symbols-outlined text-lg ${refreshing ? 'animate-spin' : ''}`}>refresh</span>{refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Drive monitoring view
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-8 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-6 flex items-center gap-2"><span className="material-symbols-outlined text-[#515f74]">folder</span>Recent Files</h3>
            {driveSnapshot?.files && driveSnapshot.files.length > 0 ? (
              <div className="space-y-3">
                {driveSnapshot.files.slice(0, 10).map((file, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                    <div>
                      <p className="text-sm font-medium text-[#131b2e]">{file.name}</p>
                      <p className="text-xs text-[#515f74]">Modified: {new Date(file.modifiedTime).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#515f74]">No files available</p>
            )}
          </div>
          <div className="col-span-1 md:col-span-4 bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2"><span className="material-symbols-outlined text-[#515f74]">people</span>Contributors</h3>
            {driveSnapshot?.contributors && driveSnapshot.contributors.length > 0 ? (
              <div className="space-y-2">
                {driveSnapshot.contributors.slice(0, 5).map((contributor, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 text-sm text-[#515f74]">
                    <span className="material-symbols-outlined text-sm">person</span>
                    {contributor}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#515f74]">No contributors yet</p>
            )}
          </div>
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-[#6750a4]">{driveSnapshot?.total_files || 0}</p>
                <p className="text-sm text-[#515f74]">Total Files</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-[#6750a4]">{driveSnapshot?.recent_changes?.length || 0}</p>
                <p className="text-sm text-[#515f74]">Recent Changes (24h)</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-[#6750a4]">{driveSnapshot?.contributors?.length || 0}</p>
                <p className="text-sm text-[#515f74]">Contributors</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-[#515f74]">Last Updated</p>
                <p className="text-sm font-medium text-[#131b2e]">{lastUpdatedLabel}</p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={handleRefresh} disabled={refreshing} className="flex items-center gap-2 px-3 py-1.5 rounded bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#4f46e5] text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                <span className={`material-symbols-outlined text-lg ${refreshing ? 'animate-spin' : ''}`}>refresh</span>{refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
