import { useEffect, useState } from 'react'
import { useConflicts } from '../../hooks/useConflicts.js'
import ConflictFeed from './ConflictFeed.jsx'
import ConflictDetail from './ConflictDetail.jsx'
import RaiseConflictModal from './RaiseConflictModal.jsx'

export default function ConflictWorkspace({
  projectId,
  projectName,
  currentUserId,
  isLeader,
  members = [],
  tasks = [],
  initialConflictId = '',
}) {
  const { conflicts, loading, error, refetch } = useConflicts(projectId, currentUserId)
  const [selectedConflictId, setSelectedConflictId] = useState(initialConflictId || '')
  const [showRaiseModal, setShowRaiseModal] = useState(false)

  useEffect(() => {
    if (initialConflictId) {
      setSelectedConflictId(initialConflictId)
    }
  }, [initialConflictId])

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50/80 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Conflict resolution</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">{projectName || 'The project'} conflict log</h2>
          <p className="mt-1 text-sm text-slate-500">Structured reports, AI guidance, leader actions, and private follow-up.</p>
        </div>

        <button
          type="button"
          disabled={!currentUserId}
          onClick={() => setShowRaiseModal(true)}
          className="rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Report Conflict
        </button>
      </div>

      <ConflictFeed
        conflicts={conflicts}
        loading={loading}
        error={error}
        isLeader={isLeader}
        selectedConflictId={selectedConflictId}
        onSelectConflict={isLeader ? setSelectedConflictId : undefined}
        onRefresh={refetch}
      />

      {isLeader && selectedConflictId && (
        <ConflictDetail
          conflictId={selectedConflictId}
          currentUserId={currentUserId}
          isLeader={isLeader}
          members={members}
          onClose={() => setSelectedConflictId('')}
          onUpdated={refetch}
        />
      )}

      {showRaiseModal && (
        <RaiseConflictModal
          projectId={projectId}
          currentUserId={currentUserId}
          members={members}
          tasks={tasks}
          onClose={() => setShowRaiseModal(false)}
          onSuccess={refetch}
        />
      )}
    </section>
  )
}
