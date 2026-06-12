import { useState, useEffect } from 'react'
import { useToast } from '@/contexts/ToastContext'
import { useApp } from '@/contexts/AppContext'

function timeAgo(value) {
  if (!value) return 'Just now'
  const diff = Date.now() - new Date(value).getTime()
  if (diff < 60000) return 'Just now'
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function InboxPanel({ isOpen, onClose }) {
  const { showToast } = useToast()
  const { inboxInvites, fetchInbox, acceptInvite, ignoreInvite } = useApp()
  const invites = inboxInvites || []
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState({}) // { [inviteId]: true }

  const loadInvites = async () => {
    try {
      setLoading(true)
      await fetchInbox()
    } catch (err) {
      console.error('Failed to load invites:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) loadInvites()
  }, [isOpen])

  const handleRespond = async (inviteId, action) => {
    setResponding(r => ({ ...r, [inviteId]: true }))
    try {
      if (action === 'accept') {
        await acceptInvite(inviteId)
        showToast('You joined the project!', 'success')
      } else {
        await ignoreInvite(inviteId)
      }
    } catch (err) {
      showToast('Something went wrong. Try again.', 'error')
    } finally {
      setResponding(r => ({ ...r, [inviteId]: false }))
    }
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-16 right-4 z-50 w-[360px] bg-white rounded-2xl shadow-2xl border border-[#e2e3f0] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e2e3f0]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#4f46e5] text-xl">inbox</span>
            <h3 className="font-semibold text-[#131b2e] text-sm">Inbox</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-[#f2f3ff] text-[#515f74] transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[480px] overflow-y-auto">
          {loading ? (
            <div className="p-8 flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-[#4f46e5] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-[#515f74]">Loading invites...</p>
            </div>
          ) : invites.length === 0 ? (
            <div className="p-10 flex flex-col items-center gap-3 text-center">
              <span className="material-symbols-outlined text-4xl text-[#c7c4d8]">mark_email_read</span>
              <p className="text-sm font-medium text-[#131b2e]">All clear</p>
              <p className="text-xs text-[#515f74]">No pending invites right now.</p>
            </div>
          ) : (
            <div className="space-y-4 px-4 py-3">
              {invites.map(invite => {
                const project = invite.projects || {}
                const inviter = invite.users || {}
                const isResponding = responding[invite.id]

                return (
                  <div key={invite.id} className="rounded-3xl border border-[#e5e7eb] bg-white p-4 shadow-sm transition hover:shadow-md">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <p className="text-sm font-semibold text-[#111827] leading-tight">
                          {project.name || 'A project'}
                        </p>
                        {project.description && (
                          <p className="mt-2 text-xs text-[#6b7280] line-clamp-2">
                            {project.description}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#6b7280] mt-0.5">
                        {timeAgo(invite.created_at)}
                      </span>
                    </div>

                    <div className="mb-4 text-xs text-[#475569]">
                      Invited by <span className="font-semibold text-[#111827]">{inviter.name || inviter.email || 'Someone'}</span>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        disabled={isResponding}
                        onClick={() => handleRespond(invite.id, 'accept')}
                        className="flex-1 rounded-2xl bg-[#4f46e5] py-2 text-xs font-semibold text-white transition hover:bg-[#4338ca] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isResponding ? 'Joining...' : 'Accept'}
                      </button>
                      <button
                        disabled={isResponding}
                        onClick={() => handleRespond(invite.id, 'ignore')}
                        className="flex-1 rounded-2xl border border-[#d1d5db] bg-white py-2 text-xs font-semibold text-[#374151] transition hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Ignore
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}