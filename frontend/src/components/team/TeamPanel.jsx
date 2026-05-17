import { useState } from 'react'
import InviteMemberModal from './InviteMemberModal.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * TeamPanel — shows all project members with leader controls.
 *
 * Props:
 *   projectId     — UUID of the project
 *   members       — array from useProject: { id, name, email, avatar_url, github_username, role }
 *   isLeader      — bool, whether current user is the leader
 *   currentUserId — UUID of the current user
 *   onRefetch()   — trigger re-fetch of project data
 */
export default function TeamPanel({ projectId, members, isLeader, currentUserId, onRefetch }) {
  const [showInvite, setShowInvite] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [loadingId, setLoadingId] = useState(null) // member id currently being acted on

  async function handleTransferLeader(newLeaderId) {
    if (!window.confirm('Transfer leadership to this member? You will become a regular member.')) return
    setLoadingId(newLeaderId)
    setActionError(null)
    try {
      const res = await fetch(`${API}/api/projects/${projectId}/members/transfer-leader`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_leader_id: newLeaderId, current_leader_id: currentUserId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      onRefetch()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setLoadingId(null)
    }
  }

  async function handleRemoveMember(userId) {
    const member = members.find((m) => m.id === userId)
    if (!window.confirm(`Remove ${member?.name || 'this member'} from the project?`)) return
    setLoadingId(userId)
    setActionError(null)
    try {
      const res = await fetch(
        `${API}/api/projects/${projectId}/members/${userId}?requester_id=${currentUserId}`,
        { method: 'DELETE' }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      onRefetch()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-700/40 rounded-xl overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Team Members</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {members.length} member{members.length !== 1 ? 's' : ''}
          </p>
        </div>
        {isLeader && (
          <button
            id="invite-member-btn"
            type="button"
            onClick={() => setShowInvite(true)}
            className="flex items-center gap-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg px-3 py-2 transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Invite Member
          </button>
        )}
      </div>

      {/* Error banner */}
      {actionError && (
        <div className="mx-5 mt-4 bg-red-950/60 border border-red-500/30 rounded-lg px-4 py-3 text-xs text-red-400 flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="ml-3 text-red-500 hover:text-red-300">✕</button>
        </div>
      )}

      {/* Member list */}
      {members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center px-5">
          <div className="text-3xl mb-3">👥</div>
          <p className="text-sm text-slate-400 mb-1">No members yet</p>
          <p className="text-xs text-slate-600">Invite your teammates to get started</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-800">
          {members.map((member) => {
            const isCurrentUser = member.id === currentUserId
            const memberIsLeader = member.role === 'leader'
            const isLoading = loadingId === member.id
            const avatarLetter = member.name?.charAt(0)?.toUpperCase() || '?'

            return (
              <li
                key={member.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-800/30 transition-colors"
              >
                {/* Avatar */}
                {member.avatar_url ? (
                  <img
                    src={member.avatar_url}
                    alt={member.name}
                    className="w-10 h-10 rounded-full ring-2 ring-slate-700 object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white ring-2 ring-slate-700 flex-shrink-0">
                    {avatarLetter}
                  </div>
                )}

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-slate-200 truncate">
                      {member.name}
                      {isCurrentUser && (
                        <span className="ml-1.5 text-xs text-slate-500">(you)</span>
                      )}
                    </span>
                    {/* Role badge */}
                    <span
                      className={`flex-shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                        memberIsLeader
                          ? 'bg-amber-400/15 text-amber-400 border border-amber-400/20'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {memberIsLeader ? '👑 Leader' : 'Member'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{member.email}</p>
                  {member.github_username && (
                    <a
                      href={`https://github.com/${member.github_username}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-slate-600 hover:text-slate-400 transition-colors"
                    >
                      @{member.github_username}
                    </a>
                  )}
                </div>

                {/* Leader actions — only visible to leader, not on own row, not on leader row */}
                {isLeader && !isCurrentUser && !memberIsLeader && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Transfer leader */}
                    <button
                      id={`transfer-leader-${member.id}`}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleTransferLeader(member.id)}
                      className="text-xs text-amber-400/80 border border-amber-400/20 bg-amber-400/5 hover:bg-amber-400/10 hover:text-amber-300 rounded-lg px-2.5 py-1.5 transition-all disabled:opacity-50 whitespace-nowrap"
                    >
                      {isLoading ? '…' : '👑 Make Leader'}
                    </button>

                    {/* Remove member */}
                    <button
                      id={`remove-member-${member.id}`}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-xs text-red-400/80 border border-red-400/20 bg-red-400/5 hover:bg-red-400/10 hover:text-red-300 rounded-lg px-2.5 py-1.5 transition-all disabled:opacity-50"
                    >
                      {isLoading ? '…' : 'Remove'}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {/* Invite modal */}
      {showInvite && (
        <InviteMemberModal
          projectId={projectId}
          onClose={() => setShowInvite(false)}
          onSuccess={() => { setShowInvite(false); onRefetch() }}
        />
      )}
    </div>
  )
}
