import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { driveApi } from '@/services/api'
import { setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'

// ──────────────────────────────────────────────────────────────────────────────
// Helper functions (defined outside component to avoid recreation on each render)
// ──────────────────────────────────────────────────────────────────────────────

function formatRelativeTime(isoStr) {
  if (!isoStr) return 'Never'
  const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff} min ago`
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`
  return `${Math.floor(diff / 1440)} days ago`
}

function getExt(name = '') {
  const parts = name.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : ''
}

// VS Code–style icon: returns { icon, color } using inline SVG-like approach via text symbols
function getFileStyle(mimeType = '', name = '') {
  const ext = getExt(name)

  if (mimeType.includes('folder')) return { icon: 'folder', color: '#e8ab53' }

  // Google Workspace
  if (mimeType.includes('document'))     return { icon: 'doc',    color: '#4285f4' }
  if (mimeType.includes('spreadsheet')) return { icon: 'sheet',  color: '#34a853' }
  if (mimeType.includes('presentation'))return { icon: 'slides', color: '#fbbc04' }
  if (mimeType.includes('form'))         return { icon: 'form',   color: '#7248b9' }
  if (mimeType.includes('drawing'))      return { icon: 'draw',   color: '#ea4335' }
  if (mimeType.includes('pdf'))          return { icon: 'pdf',    color: '#ea4335' }
  if (mimeType.includes('image'))        return { icon: 'img',    color: '#a259ff' }
  if (mimeType.includes('video'))        return { icon: 'vid',    color: '#ea4335' }
  if (mimeType.includes('audio'))        return { icon: 'audio',  color: '#1db954' }
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return { icon: 'zip', color: '#e8ab53' }

  // By extension
  if (ext === 'js')   return { icon: 'js',   color: '#f7df1e' }
  if (ext === 'jsx')  return { icon: 'jsx',  color: '#61dafb' }
  if (ext === 'ts')   return { icon: 'ts',   color: '#3178c6' }
  if (ext === 'tsx')  return { icon: 'tsx',  color: '#3178c6' }
  if (ext === 'py')   return { icon: 'py',   color: '#3572a5' }
  if (ext === 'json') return { icon: 'json', color: '#f5a623' }
  if (ext === 'md')   return { icon: 'md',   color: '#519aba' }
  if (ext === 'csv')  return { icon: 'csv',  color: '#34a853' }
  if (ext === 'html') return { icon: 'html', color: '#e34c26' }
  if (ext === 'css')  return { icon: 'css',  color: '#563d7c' }
  if (ext === 'txt')  return { icon: 'txt',  color: '#a0aec0' }
  if (ext === 'pdf')  return { icon: 'pdf',  color: '#ea4335' }
  if (ext === 'zip' || ext === 'rar' || ext === '7z') return { icon: 'zip', color: '#e8ab53' }
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'gif' || ext === 'svg' || ext === 'webp')
                        return { icon: 'img',  color: '#a259ff' }
  if (ext === 'mp4' || ext === 'mov' || ext === 'avi') return { icon: 'vid', color: '#ea4335' }
  if (ext === 'mp3' || ext === 'wav') return { icon: 'audio', color: '#1db954' }

  return { icon: 'file', color: '#a0aec0' }
}

// Render the colored label badge that stands in for the icon
function FileIconBadge({ mimeType, name }) {
  const { icon, color } = getFileStyle(mimeType, name)
  const isFolder = icon === 'folder'
  if (isFolder) {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
        <path d="M1.5 3.5C1.5 2.948 1.948 2.5 2.5 2.5H6.5L8 4H13.5C14.052 4 14.5 4.448 14.5 5V12.5C14.5 13.052 14.052 13.5 13.5 13.5H2.5C1.948 13.5 1.5 13.052 1.5 12.5V3.5Z" fill={color} />
      </svg>
    )
  }
  return (
    <span style={{
      fontSize: '10px',
      fontWeight: 700,
      color: '#1a1a2e',
      background: color,
      borderRadius: '3px',
      padding: '1px 3px',
      lineHeight: '14px',
      minWidth: '24px',
      textAlign: 'center',
      flexShrink: 0,
      letterSpacing: '-0.3px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '16px',
    }}>
      {icon.toUpperCase()}
    </span>
  )
}

// TreeNode component - defined outside to have stable identity and its own hook state
function TreeNode({ file, depth = 0, childrenMap }) {
  const [open, setOpen] = useState(false) // collapsed by default (VS Code style)
  const isFolder = file.mimeType?.includes('folder') || false
  const children = isFolder ? (childrenMap.get(file.id) || []) : []
  const hasChildren = children.length > 0

  return (
    <div>
      <div
        className="flex items-center gap-1 cursor-default select-none"
        style={{
          paddingLeft: `${depth * 12 + 4}px`,
          paddingTop: '3px',
          paddingBottom: '3px',
          paddingRight: '12px',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#f2f3ff'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        onClick={() => isFolder && setOpen(o => !o)}
      >
        {/* Chevron arrow */}
        <span style={{ width: 16, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isFolder ? (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path
                d={open ? 'M2 3.5L5 6.5L8 3.5' : 'M3.5 2L6.5 5L3.5 8'}
                stroke="#515f74"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </span>

        {/* File / folder icon */}
        <span style={{ display: 'flex', alignItems: 'center', marginRight: '6px', flexShrink: 0 }}>
          <FileIconBadge mimeType={file.mimeType} name={file.name} />
        </span>

        {/* File name */}
        <span style={{
          fontSize: '13px',
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          color: isFolder ? '#131b2e' : '#464555',
          fontWeight: isFolder ? 600 : 400,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          flex: 1,
        }}>
          {file.name || 'Untitled'}
        </span>
      </div>

      {/* Children */}
      {isFolder && open && hasChildren && (
        <div style={{ borderLeft: '1px solid #c7c4d8', marginLeft: `${depth * 12 + 12}px` }}>
          {children.map((child, i) => (
            <TreeNode key={child.id || i} file={child} depth={depth + 1} childrenMap={childrenMap} />
          ))}
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// Main Component
// ────────���─────────────────────────────────────────────────────────────────────

export default function DriveMonitorPage() {
  const { projectId } = useParams()
  const { getProjectById } = useApp()
  const { showToast } = useToast()

  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [status, setStatus] = useState(null)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const [quickRefreshClicks, setQuickRefreshClicks] = useState(0)
  const [lastRefreshClickTime, setLastRefreshClickTime] = useState(null)
  const [showDriveShareHint, setShowDriveShareHint] = useState(false)

  const project = getProjectById(projectId)
  const projectName = project?.name || 'Project'
  const driveUrl = project?.connectors?.drive || project?.drive_folder_url || project?.driveFolderUrl || ''

  // Determine connection from project connectors first (no extra round-trip)
  const hasDriveConnector = !!driveUrl

  const fetchStatus = useCallback(async () => {
    if (!projectId) return
    try {
      const data = await driveApi.getStatus(projectId)
      setStatus(data)
    } catch (err) {
      console.error('Failed to fetch Drive status', err)
    }
  }, [projectId])

  const fetchSnapshot = useCallback(async () => {
    if (!projectId) return
    setLoading(true)
    setError(null)
    try {
      const data = await driveApi.getSnapshot(projectId)
      setSnapshot(data)
      setError(null)
    } catch (err) {
      setError(err.message || 'Failed to fetch Drive snapshot')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  // Fetch data on mount
  useEffect(() => {
    if (!projectId) return
    fetchStatus()
    // Only try snapshot if there's a connector configured
    if (hasDriveConnector) {
      fetchSnapshot()
    } else {
      setLoading(false)
    }
  }, [projectId, hasDriveConnector])

  useEffect(() => {
    if (!projectId) return
    setCooldownRemaining(timeRemaining('drive', projectId))
  }, [projectId])

  const handleRefresh = async () => {
    if (!projectId) return
    setCooldown('drive', projectId)
    setCooldownRemaining(timeRemaining('drive', projectId))

    const now = Date.now()
    const thresholdMs = 4000
    const nextQuickClicks = lastRefreshClickTime && now - lastRefreshClickTime <= thresholdMs
      ? quickRefreshClicks + 1
      : 1

    setQuickRefreshClicks(nextQuickClicks)
    setLastRefreshClickTime(now)
    setShowDriveShareHint(nextQuickClicks >= 4)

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

  // Data derived from snapshot (available early to satisfy useMemo dependencies)
  const lastUpdatedLabel = formatRelativeTime(snapshot?.last_refreshed)
  const recentChanges = snapshot?.recent_changes || []
  const allFiles = snapshot?.files || []
  const contributors = snapshot?.contributors || []

  // ── File tree helpers ──────────────────────────────────────────────────────
  // Pre-compute children map for O(1) lookup instead of O(n) filtering on each render
  const childrenMap = useMemo(() => {
    const map = new Map()
    allFiles.forEach(f => {
      const parentId = f.parentId || f.parents?.[0]
      if (parentId) {
        if (!map.has(parentId)) {
          map.set(parentId, [])
        }
        map.get(parentId).push(f)
      }
    })
    // Sort children by name
    map.forEach(children => {
      children.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    })
    return map
  }, [allFiles])

  // Top-level: files with no parentId match (or parentId not in the file list) are root entries
  const rootFiles = useMemo(() => {
    const fileIds = new Set(allFiles.map(f => f.id))
    const roots = allFiles.filter(f => {
      const parentId = f.parentId || f.parents?.[0]
      return !parentId || !fileIds.has(parentId)
    })
    // Sort: folders first, then by name
    const folders = roots.filter(f => f.mimeType?.includes('folder'))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    const nonFolders = roots.filter(f => !f.mimeType?.includes('folder'))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    return [...folders, ...nonFolders]
  }, [allFiles])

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

  // ── Render ──────────────────────────────────────────────────────────���──────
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
        {/* VS Code–style Folder Explorer */}
        <div className="col-span-1 md:col-span-8 rounded-xl overflow-hidden border border-[#c7c4d8] shadow-sm">
          {/* Header bar */}
          <div style={{ background: '#f2f3ff', borderBottom: '1px solid #c7c4d8' }} className="px-4 py-3 flex items-center justify-between">
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: '#515f74', fontFamily: '"Segoe UI", system-ui, sans-serif', textTransform: 'uppercase' }}>
              Explorer
            </span>
            <span style={{ fontSize: '11px', color: '#6750a4', fontFamily: '"Segoe UI", system-ui, sans-serif' }}>
              {allFiles.length} items
            </span>
          </div>

          {/* Tree body */}
          <div
            style={{ background: '#ffffff', minHeight: 200, maxHeight: 520, overflowY: 'auto' }}
            className="py-1"
          >
            {allFiles.length > 0 ? (
              rootFiles.map((file, i) => (
                <TreeNode key={file.id || i} file={file} depth={0} childrenMap={childrenMap} />
              ))
            ) : (
              <div style={{ color: '#515f74', fontSize: '13px', fontFamily: '"Segoe UI", system-ui, sans-serif', textAlign: 'center', paddingTop: 48, paddingBottom: 48 }}>
                No files found in this folder.
              </div>
            )}
          </div>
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
              disabled={refreshing || cooldownRemaining > 0}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] text-[#4f46e5] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className={`material-symbols-outlined text-lg ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
              {refreshing ? 'Refreshing…' : cooldownRemaining > 0 ? `Available in ${formatCooldown(cooldownRemaining)}` : 'Refresh Snapshot'}
            </button>
            {showDriveShareHint && (
              <p className="text-xs text-[#ba1a1a] text-center mt-3">If you're refreshing repeatedly and still see no files, check that the Drive folder sharing is set to "Anyone with the link can open".</p>
            )}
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