import { useState } from 'react'
import InviteMemberModal from './InviteMemberModal.jsx'
import { useToast } from '../ui/ToastProvider.jsx'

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
  const { addToast } = useToast()
  const [showInvite, setShowInvite] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [loadingId, setLoadingId] = useState(null) // member id currently being acted on

  async function handleTransferLeader(newLeaderId) {
    if (!window.confirm('Transfer leadership to this member? You will become a regular member.')) return
    setLoadingId(newLeaderId)
    setActionError(null)
    try {
      if (projectId?.startsWith('demo')) {
        addToast('Leader updated', 'success')
        onRefetch()
        return
      }
      const res = await fetch(`${API}/api/projects/${projectId}/members/transfer-leader`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_leader_id: newLeaderId, current_leader_id: currentUserId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      addToast('Leadership transferred', 'success')
      onRefetch()
    } catch (err) {
      setActionError(err.message)
      addToast(err.message || 'Failed to transfer leader', 'error')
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
      if (projectId?.startsWith('demo')) {
        addToast(`Removed ${member?.name || 'member'}`, 'success')
        onRefetch()
        return
      }
      const res = await fetch(
        `${API}/api/projects/${projectId}/members/${userId}?requester_id=${currentUserId}`,
        { method: 'DELETE' }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      addToast(`Removed ${member?.name || 'member'}`, 'success')
      onRefetch()
    } catch (err) {
      setActionError(err.message)
      addToast(err.message || 'Failed to remove member', 'error')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="bg-surface-container-lowest border border-surface-container rounded-xl overflow-hidden soft-shadow">
      {/* Panel header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-surface-container">
        <div>
          <h2 className="text-sm font-bold text-on-surface">Team Members</h2>
          <p className="text-xs text-outline mt-0.5 font-medium">
            {members.length} member{members.length !== 1 ? 's' : ''}
          </p>
        </div>
        {isLeader && (
          <button
            id="invite-member-btn"
            type="button"
            onClick={() => setShowInvite(true)}
            className="flex items-center gap-2 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim rounded-lg px-3 py-2 transition-all shadow-sm"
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
        <div className="mx-5 mt-4 bg-error-container border border-error/30 rounded-lg px-4 py-3 text-xs text-error font-medium flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="ml-3 text-error hover:scale-105">✕</button>
        </div>
      )}

      {/* Member list */}
      {members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center px-5">
          <div className="text-3xl mb-3">👥</div>
          <p className="text-sm text-on-surface-variant font-semibold mb-1">No members yet</p>
          <p className="text-xs text-outline font-medium">Invite your teammates to get started</p>
        </div>
      ) : (
        <ul className="divide-y divide-surface-container">
          {members.map((member) => {
            const isCurrentUser = member.id === currentUserId
            const memberIsLeader = member.role === 'leader'
            const isLoading = loadingId === member.id
            const avatarLetter = member.name?.charAt(0)?.toUpperCase() || '?'

            return (
              <li
                key={member.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-surface-container-low transition-colors"
              >
                {/* Avatar */}
                {member.avatar_url ? (
                  <img
                    src={member.avatar_url}
                    alt={member.name}
                    className="w-10 h-10 rounded-lg border border-outline-variant object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                    {avatarLetter}
                  </div>
                )}

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-on-surface truncate">
                      {member.name}
                      {isCurrentUser && (
                        <span className="ml-1.5 text-xs text-outline">(you)</span>
                      )}
                    </span>
                    {/* Role badge */}
                    <span
                      className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                        memberIsLeader
                          ? 'bg-primary/10 text-primary border border-primary/20'
                          : 'bg-surface-container text-outline border border-surface-container-high'
                      }`}
                    >
                      {memberIsLeader ? '👑 Leader' : 'Member'}
                    </span>
                  </div>
                  <p className="text-xs text-outline font-medium truncate mt-0.5">{member.email}</p>
                  {member.github_username && (
                    <a
                      href={`https://github.com/${member.github_username}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-primary hover:underline transition-colors font-medium"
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
                      className="text-xs text-primary font-semibold border border-primary/20 bg-primary/5 hover:bg-primary/10 rounded-lg px-2.5 py-1.5 transition-all disabled:opacity-50 whitespace-nowrap"
                    >
                      {isLoading ? '…' : '👑 Make Leader'}
                    </button>

                    {/* Remove member */}
                    <button
                      id={`remove-member-${member.id}`}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-xs text-error font-semibold border border-error/20 bg-error/5 hover:bg-error/10 rounded-lg px-2.5 py-1.5 transition-all disabled:opacity-50"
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
