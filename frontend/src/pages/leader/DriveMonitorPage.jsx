import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { driveApi } from '@/services/api'

function formatRelativeTime(isoStr) {
  if (!isoStr) return 'Never'
  const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff} min ago`
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`
  return `${Math.floor(diff / 1440)} days ago`
}

export default function DriveMonitorPage() {
  const { projectId } = useParams()
  const { getProjectById } = useApp()
  const { showToast } = useToast()

  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [status, setStatus] = useState(null)

  const project = getProjectById(projectId)
  const projectName = project?.name || 'Project'
  const driveUrl = project?.connectors?.drive || project?.drive_folder_url || project?.driveFolderUrl || ''

  // Determine connection from project connectors first (no extra round-trip)
  const hasDriveConnector = !!driveUrl

  const fetchStatus = useCallback(async () => {
    try {
      const data = await driveApi.getStatus(projectId)
      setStatus(data)
    } catch (err) {
      console.error('Failed to fetch Drive status', err)
    }
  }, [projectId])

  const fetchSnapshot = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await driveApi.getSnapshot(projectId)
      setSnapshot(data)
    } catch (err) {
      setError(err.message || 'Failed to fetch Drive snapshot')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (!projectId) return
    fetchStatus()
    // Only try snapshot if there's a connector configured
    if (hasDriveConnector) {
      fetchSnapshot()
    } else {
      setLoading(false)
    }
  }, [projectId, hasDriveConnector, fetchStatus, fetchSnapshot])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const data = await driveApi.refresh(projectId)
      setSnapshot(data)
      setError(null)
      showToast('Drive data refreshed successfully', 'success')
      fetchStatus()
    } catch (err) {
      showToast(err.message || 'Failed to refresh Drive data', 'error')
    } finally {
      setRefreshing(false)
    }
  }

  const openDriveUrl = () => {
    if (!driveUrl) return
    window.open(driveUrl, '_blank', 'noopener noreferrer')
  }

  // Connected = connector configured on project OR status endpoint confirms it
  const isConnected = hasDriveConnector || status?.connected === true

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4f46e5]" />
          <p className="text-sm text-[#515f74]">Loading Drive data…</p>
        </div>
      </div>
    )
  }

  // ── Not connected ──────────────────────────────────────────────────────────
  if (!isConnected) {
    return (
      <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
        <div className="bg-white rounded-xl p-8 border border-[#c7c4d8] shadow-sm text-center">
          <span className="material-symbols-outlined text-4xl text-[#515f74] mb-4 block">folder_off</span>
          <h2 className="text-xl font-semibold text-[#131b2e] mb-2">Connect Google Drive</h2>
          <p className="text-base text-[#515f74] max-w-md mx-auto">
            To view Google Drive insights for {projectName}, add a Drive folder URL when setting up the project.
          </p>
        </div>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error && !snapshot) {
    return (
      <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
        <div className="bg-[#ffdad6] rounded-xl p-6 border border-[#ffb4ab] flex flex-col items-start gap-4">
          <div className="flex items-center gap-2 text-[#93000a] font-semibold">
            <span className="material-symbols-outlined">error</span>
            <p>Error loading Drive data</p>
          </div>
          <p className="text-[#93000a] text-sm">{error}</p>
          <button
            onClick={fetchSnapshot}
            className="px-4 py-2 bg-white text-[#ba1a1a] border border-[#ffb4ab] rounded font-semibold text-sm hover:bg-[#ffdad6]"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const lastUpdatedLabel = formatRelativeTime(snapshot?.last_refreshed)
  const recentChanges = snapshot?.recent_changes || []
  const allFiles = snapshot?.files || []
  const contributors = snapshot?.contributors || []

  return (
    <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#131b2e]">Drive Monitoring Panel</h2>
          <p className="text-base text-[#515f74] mt-1">Real-time AI insights for Google Drive.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {driveUrl && (
            <button
              onClick={openDriveUrl}
              className="px-4 py-2 bg-white text-[#131b2e] border border-[#c7c4d8] rounded-full font-semibold text-sm hover:bg-[#f3f4ff]"
            >
              Open Drive Folder
            </button>
          )}
          <div className="flex items-center gap-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-full px-4 py-2">
            <span className="relative flex h-3 w-3">
              {recentChanges.length > 0 && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ba1a1a] opacity-75" />
              )}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${recentChanges.length > 0 ? 'bg-[#ba1a1a]' : 'bg-[#30a14e]'}`} />
            </span>
            <span className="text-sm font-medium text-[#464555]">
              {recentChanges.length} Recent Update{recentChanges.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm text-center">
          <p className="text-2xl font-bold text-[#6750a4]">{snapshot?.total_files || 0}</p>
          <p className="text-sm text-[#515f74]">Total Files</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm text-center">
          <p className="text-2xl font-bold text-[#6750a4]">{recentChanges.length}</p>
          <p className="text-sm text-[#515f74]">Modified (24h)</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm text-center">
          <p className="text-2xl font-bold text-[#6750a4]">{contributors.length}</p>
          <p className="text-sm text-[#515f74]">Active Contributors</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm text-center flex flex-col justify-center items-center">
          <p className="text-sm text-[#515f74] mb-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">schedule</span> Last Refreshed
          </p>
          <p className="text-base font-semibold text-[#131b2e]">{lastUpdatedLabel}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* AI Insights */}
        <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-8 border border-[#c7c4d8] shadow-sm">
          <h3 className="text-xl font-semibold text-[#131b2e] mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#515f74]">auto_awesome</span> AI Extracted Insights
          </h3>

          {recentChanges.length > 0 ? (
            <div className="space-y-4">
              {recentChanges.map((file, i) => {
                const ext = file.extracted || {}
                const hasInsights =
                  ext.tasks_mentioned?.length > 0 ||
                  ext.decisions?.length > 0 ||
                  ext.blockers?.length > 0 ||
                  ext.progress_notes?.length > 0

                return (
                  <div key={i} className="bg-white border border-[#c7c4d8] rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-[#f2f3ff] p-4 border-b border-[#c7c4d8] flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-[#6750a4] text-2xl">{file.icon || 'insert_drive_file'}</span>
                        <div>
                          <p className="text-sm font-semibold text-[#131b2e]">{file.name}</p>
                          <p className="text-xs text-[#515f74]">Modified by {file.lastModifiedBy || 'Unknown'}</p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#515f74] bg-white px-2 py-1 rounded border border-[#c7c4d8]">
                        {formatRelativeTime(file.modifiedTime)}
                      </span>
                    </div>

                    <div className="p-4 space-y-4">
                      {!hasInsights && (
                        <p className="text-sm text-[#515f74] italic">No structured insights extracted from this file.</p>
                      )}
                      {ext.blockers?.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-[#ba1a1a] uppercase tracking-wider mb-2">Blockers</p>
                          <div className="flex flex-wrap gap-2">
                            {ext.blockers.map((b, j) => (
                              <span key={j} className="px-2.5 py-1 bg-[#ffdad6] text-[#93000a] text-xs font-medium rounded border border-[#ffb4ab]">{b}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {ext.tasks_mentioned?.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-[#4f46e5] uppercase tracking-wider mb-2">Tasks</p>
                          <div className="flex flex-wrap gap-2">
                            {ext.tasks_mentioned.map((t, j) => (
                              <span key={j} className="px-2.5 py-1 bg-[#e0e7ff] text-[#3730a3] text-xs font-medium rounded border border-[#c7d2fe]">{t}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {ext.decisions?.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-[#30a14e] uppercase tracking-wider mb-2">Decisions</p>
                          <div className="flex flex-wrap gap-2">
                            {ext.decisions.map((d, j) => (
                              <span key={j} className="px-2.5 py-1 bg-[#e6ffed] text-[#116a2c] text-xs font-medium rounded border border-[#acf2bd]">{d}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {ext.progress_notes?.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-[#515f74] uppercase tracking-wider mb-2">Progress Updates</p>
                          <ul className="list-disc pl-5 text-sm text-[#464555] space-y-1">
                            {ext.progress_notes.map((p, j) => (
                              <li key={j}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-[#515f74] border-2 border-dashed border-[#c7c4d8] rounded-xl">
              <span className="material-symbols-outlined text-3xl mb-2 text-[#c7c4d8] block">check_circle</span>
              <p>No files modified in the last 24 hours.</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="col-span-1 md:col-span-4 space-y-6">
          <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#515f74]">people</span> Contributors
            </h3>
            {contributors.length > 0 ? (
              <div className="space-y-4">
                {contributors.map((c, i) => {
                  const maxFiles = Math.max(1, ...contributors.map(x => x.file_count || 0))
                  const pct = Math.round(((c.file_count || 0) / maxFiles) * 100)
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-[#131b2e]">{c.name}</span>
                        <span className="text-[#515f74]">{c.file_count} files</span>
                      </div>
                      <div className="h-2 bg-[#f2f3ff] rounded-full overflow-hidden">
                        <div className="h-full bg-[#6750a4] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-[#515f74]">No active contributors found.</p>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#4f46e5] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className={`material-symbols-outlined text-lg ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
              {refreshing ? 'Refreshing…' : 'Refresh Snapshot'}
            </button>
            <p className="text-xs text-[#515f74] text-center mt-3">Pulls latest data from Google Drive and re-runs AI extraction.</p>
          </div>
        </div>

        {/* All Files Table */}
        <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
          <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#515f74]">folder_open</span> All Files
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#c7c4d8]">
                  {['File Name', 'Type', 'Last Modified', 'Modified By', 'Size'].map((h, i) => (
                    <th key={i} className="pb-3 text-xs font-bold text-[#515f74] uppercase pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c7c4d8]">
                {allFiles.slice(0, 50).map((file, i) => (
                  <tr key={i} className="hover:bg-[#f9fafb]">
                    <td className="py-3 pr-4 text-sm font-medium text-[#131b2e]">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-lg text-[#6750a4]">{file.icon || 'insert_drive_file'}</span>
                        <span className="truncate max-w-[200px]" title={file.name}>{file.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-sm">
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-[#f2f3ff] text-[#464555] border border-[#c7c4d8]">
                        {file.mimeType?.split('.').pop()?.replace('vnd.google-apps.', '') || 'file'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-sm text-[#515f74]">
                      {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 pr-4 text-sm text-[#515f74]">{file.lastModifiedBy || 'Unknown'}</td>
                    <td className="py-3 text-sm text-[#515f74]">
                      {file.size ? `${Math.round(file.size / 1024)} KB` : '—'}
                    </td>
                  </tr>
                ))}
                {allFiles.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-sm text-[#515f74]">No files found in this folder.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {allFiles.length > 50 && (
            <p className="text-xs text-center text-[#515f74] mt-4">Showing 50 most recently modified files.</p>
          )}
        </div>
      </div>
    </div>
  )
}
