import ConflictStatusBadge from './ConflictStatusBadge.jsx'

const SEVERITY_CONFIG = {
  serious: 'bg-red-100 text-red-700 border border-red-200',
  minor: 'bg-amber-100 text-amber-700 border border-amber-200',
}

const TYPE_LABELS = {
  task_conflict: 'Task Conflict',
  member_conflict: 'Member Conflict',
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return 'just now'

  const minutes = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`

  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

function Avatar({ user }) {
  if (user?.avatar_url) {
    return <img src={user.avatar_url} alt={user.name || 'User'} className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
  }

  const letter = user?.name?.charAt(0)?.toUpperCase() || '?'
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-600">
      {letter}
    </div>
  )
}

export default function ConflictFeed({
  conflicts = [],
  loading,
  error,
  isLeader,
  selectedConflictId,
  onSelectConflict,
  onRefresh,
}) {
  const emptyState = 'No conflicts reported — keep up the great teamwork 🎉'

  return (
    <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Conflict feed</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">{isLeader ? 'All reported conflicts' : 'Your conflict reports'}</h3>
          <p className="mt-1 text-sm text-slate-500">Structured reports sorted by urgency and status.</p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-1/2 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-5 text-sm text-red-700">
            {error}
          </div>
        ) : conflicts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
            <p className="text-sm text-slate-500">{emptyState}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {conflicts.filter(Boolean).map((conflict) => {
              const raisedBy = conflict.raised_by_user || null
              const against = conflict.against_user || null
              const task = conflict.task || null
              const canOpenDetail = isLeader && onSelectConflict
              const isSelected = selectedConflictId === conflict.id

              return (
                <article
                  key={conflict.id}
                  className={`rounded-2xl border p-4 transition-colors ${isSelected ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${SEVERITY_CONFIG[conflict.severity || 'minor'] || SEVERITY_CONFIG.minor}`}>
                          {conflict.severity === 'serious' ? 'Serious' : 'Minor'}
                        </span>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                          {TYPE_LABELS[conflict.type] || conflict.type}
                        </span>
                        <ConflictStatusBadge status={conflict.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <Avatar user={raisedBy} />
                          <div>
                            <div className="font-medium text-slate-900">{raisedBy?.name || 'Unknown'}</div>
                            <div className="text-xs text-slate-500">Raised by</div>
                          </div>
                        </div>

                        <span className="text-slate-300">→</span>

                        <div className="flex items-center gap-2">
                          <Avatar user={against || task?.users} />
                          <div>
                            <div className="font-medium text-slate-900">{against?.name || task?.users?.name || 'N/A'}</div>
                            <div className="text-xs text-slate-500">{conflict.type === 'member_conflict' ? 'Against' : 'Task owner'}</div>
                          </div>
                        </div>
                      </div>

                      {conflict.type === 'task_conflict' && task && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                          Task: <span className="font-medium text-slate-900">{task.title}</span>
                        </div>
                      )}

                      <div className="text-xs text-slate-500">Raised {formatTimeAgo(conflict.created_at)}</div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      {canOpenDetail ? (
                        <button
                          type="button"
                          onClick={() => onSelectConflict(conflict.id)}
                          className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
                        >
                          View Details
                        </button>
                      ) : (
                        <div className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-500">
                          Read only
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
