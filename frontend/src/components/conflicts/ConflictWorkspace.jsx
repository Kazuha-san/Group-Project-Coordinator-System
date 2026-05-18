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
  const { conflicts = [], loading, error, refetch } = useConflicts(projectId, currentUserId)
  const [selectedConflictId, setSelectedConflictId] = useState(initialConflictId || '')
  const [showRaiseModal, setShowRaiseModal] = useState(false)

  useEffect(() => {
    if (initialConflictId) {
      setSelectedConflictId(initialConflictId)
    }
  }, [initialConflictId])

  if (error) {
    return (
      <section className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
        <p className="font-semibold">Failed to load conflict resolution panel</p>
        <p className="mt-1 text-xs">{error}</p>
      </section>
    )
  }

  const safeConflicts = Array.isArray(conflicts) ? conflicts.filter(Boolean) : []
  const safeMembers = Array.isArray(members) ? members.filter(Boolean) : []
  const safeTasks = Array.isArray(tasks) ? tasks.filter(Boolean) : []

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
        conflicts={safeConflicts}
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
          members={safeMembers}
          onClose={() => setSelectedConflictId('')}
          onUpdated={refetch}
        />
      )}

      {showRaiseModal && (
        <RaiseConflictModal
          projectId={projectId}
          currentUserId={currentUserId}
          members={safeMembers}
          tasks={safeTasks}
          onClose={() => setShowRaiseModal(false)}
          onSuccess={refetch}
        />
      )}
    </section>
  )
}
