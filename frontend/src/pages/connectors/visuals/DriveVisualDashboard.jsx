import { useState, useMemo } from 'react'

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

function getFileStyle(mimeType = '', name = '') {
  const ext = getExt(name)

  if (mimeType.includes('folder')) return { icon: 'folder', color: '#e8ab53' }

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

function TreeNode({ file, depth = 0, childrenMap }) {
  const [open, setOpen] = useState(false)
  const isFolder = file.mimeType?.includes('folder') || false
  const children = isFolder ? (childrenMap.get(file.id) || []) : []
  const hasChildren = children.length > 0

  return (
    <div>
      <div
        className="flex items-center gap-2 cursor-pointer select-none hover:bg-[#f2f3ff] rounded px-2 py-1"
        style={{ paddingLeft: `${depth * 16 + 12}px` }}
        onClick={() => isFolder && setOpen(o => !o)}
      >
        <span style={{ width: 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isFolder ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d={open ? 'M3 4L6 7L9 4' : 'M4 3L7 6L4 9'}
                stroke="#3525cd"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : <span className="w-3" />}
        </span>

        <FileIconBadge mimeType={file.mimeType} name={file.name} />

        <span className="text-sm font-medium text-[#131b2e] ml-2 flex-1 truncate">
          {file.name || 'Untitled'}
        </span>
      </div>

      {isFolder && open && hasChildren && (
        <div className="ml-2 border-l border-[#c7c4d8]">
          {children.slice(0, 20).map((child, idx) => (
            <TreeNode key={child.id || idx} file={child} depth={depth + 1} childrenMap={childrenMap} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function DriveVisualDashboard({ driveData }) {
  const [expandedFile, setExpandedFile] = useState(null)
  
  const snapshot = driveData
  const allFiles = snapshot?.files || []
  const recentChanges = snapshot?.recent_changes || []
  const contributors = snapshot?.contributors || []

  const childrenMap = useMemo(() => {
    const map = new Map()
    const normalizedFiles = allFiles.map(f => ({
      ...f,
      parents: Array.isArray(f.parents) ? f.parents : f.parents ? [f.parents] : [],
    }))

    normalizedFiles.forEach(f => {
      f.parents.forEach(parentId => {
        if (!parentId) return
        if (!map.has(parentId)) {
          map.set(parentId, [])
        }
        map.get(parentId).push(f)
      })
    })

    map.forEach(children => {
      children.sort((a, b) => {
        const aFolder = a.mimeType?.includes('folder') ? 0 : 1
        const bFolder = b.mimeType?.includes('folder') ? 0 : 1
        if (aFolder !== bFolder) return aFolder - bFolder
        return (a.name || '').localeCompare(b.name || '')
      })
    })

    return map
  }, [allFiles])

  const rootFiles = useMemo(() => {
    const fileIds = new Set(allFiles.map(f => f.id))
    return allFiles
      .filter(f => {
        const parents = Array.isArray(f.parents) ? f.parents : f.parents ? [f.parents] : []
        return !parents.length || !parents.some(parentId => fileIds.has(parentId))
      })
      .sort((a, b) => {
        const aFolder = a.mimeType?.includes('folder') ? 0 : 1
        const bFolder = b.mimeType?.includes('folder') ? 0 : 1
        if (aFolder !== bFolder) return aFolder - bFolder
        return (a.name || '').localeCompare(b.name || '')
      })
  }, [allFiles])

  const lastUpdatedLabel = formatRelativeTime(snapshot?.last_refreshed)
  const maxFiles = Math.max(1, ...contributors.map(x => x.file_count || 0))

  const formatSize = (size, isFolder) => {
    if (isFolder) return '—'
    if (!size) return '—'
    if (size > 1048576) return `${(size / 1048576).toFixed(1)} MB`
    return `${Math.round(size / 1024)} KB`
  }

  const getFileType = (mimeType) => {
    if (mimeType?.includes('folder')) return 'folder'
    if (mimeType?.includes('document')) return 'document'
    if (mimeType?.includes('spreadsheet')) return 'sheet'
    if (mimeType?.includes('presentation')) return 'presentation'
    if (mimeType?.includes('form')) return 'form'
    if (mimeType?.includes('pdf')) return 'pdf'
    return mimeType?.split('.').pop()?.replace('vnd.google-apps.', '') || 'file'
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{snapshot?.total_files || 0}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Total Files</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{recentChanges.length}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Modified (24h)</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-2xl font-bold text-[#3525cd]">{contributors.length}</p>
          <p className="text-xs text-[#515f74] font-medium mt-1">Active Contributors</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#c7c4d8] shadow-sm flex flex-col items-center justify-center">
          <p className="text-xs text-[#515f74] mb-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">schedule</span> Last Refreshed
          </p>
          <p className="text-sm font-semibold text-[#131b2e]">{lastUpdatedLabel}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_1fr] gap-6">
        {/* Tree Explorer */}
        <div className="bg-white rounded-xl overflow-hidden border border-[#c7c4d8] shadow-sm">
          <div style={{ background: '#f2f3ff', borderBottom: '1px solid #c7c4d8' }} className="px-4 py-3 flex items-center justify-between">
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: '#515f74', textTransform: 'uppercase' }}>
              Explorer
            </span>
            <span style={{ fontSize: '11px', color: '#3525cd' }}>
              {allFiles.length} items
            </span>
          </div>

          <div className="p-4">
            {allFiles.length > 0 ? (
              <div className="space-y-1">
                {rootFiles.slice(0, 20).map((file, i) => (
                  <TreeNode key={file.id || i} file={file} depth={0} childrenMap={childrenMap} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-[#515f74] text-sm">
                No files found in this folder.
              </div>
            )}
          </div>
        </div>

        {/* Recent Changes */}
        {recentChanges.length > 0 && (
          <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Recent Changes (24h)</h3>
            <div className="space-y-3">
              {recentChanges.slice(0, 10).map((change, i) => (
                <div 
                  key={change.id || i} 
                  className="p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] hover:bg-[#f8f9ff] transition-colors"
                  onClick={() => setExpandedFile(expandedFile === change.id ? null : change.id)}
                >
                  <div className="flex items-start gap-3">
                    <FileIconBadge mimeType={change.mimeType} name={change.name} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-[#131b2e] truncate">{change.name}</p>
                        <span className="text-xs text-[#515f74] whitespace-nowrap ml-3">
                          {formatRelativeTime(change.modifiedTime || change.last_modified)}
                        </span>
                      </div>
                      <p className="text-xs text-[#515f74] mt-1">
                        {change.lastModifiedBy || 'Unknown'} modified
                      </p>
                    </div>
                  </div>
                  
                  {/* Expanded details */}
                  {expandedFile === change.id && change.ai_summary && (
                    <div className="mt-3 pt-3 border-t border-[#c7c4d8] space-y-2">
                      {change.ai_summary.blockers && (
                        <div className="flex items-center gap-2 p-2 bg-[#ffdad6] rounded-lg border border-[#ffb4ab]">
                          <span className="material-symbols-outlined text-[#93000a] text-xs">block</span>
                          <span className="text-xs text-[#93000a]">{change.ai_summary.blockers}</span>
                        </div>
                      )}
                      {change.ai_summary.tasks && (
                        <div className="flex items-center gap-2 p-2 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                          <span className="material-symbols-outlined text-[#3525cd] text-xs">task</span>
                          <span className="text-xs text-[#464555]">{change.ai_summary.tasks}</span>
                        </div>
                      )}
                      {change.ai_summary.decisions && (
                        <div className="flex items-center gap-2 p-2 bg-[#e6f8ee] rounded-lg border border-[#b7e2cc]">
                          <span className="material-symbols-outlined text-[#0f7a4b] text-xs">check_circle</span>
                          <span className="text-xs text-[#0f7a4b]">{change.ai_summary.decisions}</span>
                        </div>
                      )}
                      {change.ai_summary.progress_notes && (
                        <div className="flex items-center gap-2 p-2 bg-[#fff7ed] rounded-lg border border-[#ffd2be]">
                          <span className="material-symbols-outlined text-[#a44100] text-xs">timeline</span>
                          <span className="text-xs text-[#a44100]">{change.ai_summary.progress_notes}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Contributors */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <h3 className="text-lg font-semibold text-[#131b2e] mb-4">Contributors</h3>
        <div className="space-y-4">
          {contributors.map((c, i) => {
            const pct = Math.round(((c.file_count || 0) / maxFiles) * 100)
            return (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-[#131b2e]">{c.name}</span>
                  <span className="text-[#515f74]">{c.file_count} files</span>
                </div>
                <div className="h-2 w-full bg-[#f2f3ff] rounded-full overflow-hidden">
                  <div className="h-full bg-[#3525cd] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
          {contributors.length === 0 && <p className="text-sm text-[#515f74]">No active contributors found.</p>}
        </div>
      </div>

      {/* All Files Table */}
      <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm">
        <h3 className="text-xs font-semibold text-[#515f74] uppercase tracking-widest mb-4">All Files</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f2f3ff] border-b border-[#c7c4d8]">
                {['File Name', 'Type', 'Last Modified', 'Modified By', 'Size'].map((h, i) => (
                  <th key={i} className="text-xs text-[#515f74] uppercase font-semibold px-4 py-2">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9e9f0]">
              {allFiles.map((file, i) => {
                const isFolder = file.mimeType?.includes('folder')
                const size = formatSize(file.size, isFolder)
                const type = getFileType(file.mimeType)

                return (
                  <tr key={i} className="hover:bg-[#f9fafb] transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <FileIconBadge mimeType={file.mimeType} name={file.name} />
                        <span className="text-sm text-[#131b2e]">{file.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-[#f2f3ff] text-[#464555] border border-[#c7c4d8]">
                        {type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#515f74]">
                      {file.modifiedTime ? formatRelativeTime(file.modifiedTime) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#515f74]">
                      {file.lastModifiedBy || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#515f74]">
                      {size}
                    </td>
                  </tr>
                )
              })}
              {allFiles.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-sm text-[#515f74]">No files found in this folder.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
