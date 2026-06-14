import { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useApp } from '@/contexts/AppContext'

const FILTERS = [
  { id: 'all', label: 'All', types: [] },
  { id: 'tasks', label: 'Tasks', types: ['task_assigned', 'task_overdue', 'task_completed'] },
  { id: 'conflicts', label: 'Conflicts', types: ['conflict_raised', 'conflict_resolved', 'conflict_message'] },
  { id: 'team', label: 'Team', types: ['member_joined', 'member_left', 'bottleneck_found', 'milestone_warning', 'summary_ready', 'meeting_summary_ready', 'performance_report'] },
  { id: 'messages', label: 'Messages', types: ['broadcast', 'whisper'] },
]

function getIcon(type) {
  if (type?.startsWith('task_')) return { icon: 'task_alt', bg: 'bg-[#e6f8ee]', color: 'text-[#0f7a4b]' }
  if (type?.startsWith('conflict_')) return { icon: 'warning', bg: 'bg-[#ffdad6]', color: 'text-[#93000a]' }
  if (type === 'broadcast') return { icon: 'campaign', bg: 'bg-[#d5e3fc]', color: 'text-[#0052cc]' }
  if (type === 'whisper' || type === 'conflict_message') return { icon: 'chat_bubble', bg: 'bg-[#f2e7fe]', color: 'text-[#6b21a8]' }
  if (type?.startsWith('member_')) return { icon: 'group', bg: 'bg-[#e2e7ff]', color: 'text-[#3525cd]' }
  if (type === 'bottleneck_found') return { icon: 'priority_high', bg: 'bg-[#ffdbcc]', color: 'text-[#7b2f00]' }
  return { icon: 'notifications', bg: 'bg-[#eaedff]', color: 'text-[#464555]' }
}

function timeAgo(value) {
  if (!value) return 'Just now'
  const then = new Date(value).getTime()
  const diff = Date.now() - then
  if (Number.isNaN(then) || diff < 60000) return 'Just now'
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  if (hours < 48) return 'Yesterday'
  const days = Math.floor(hours / 24)
  return `${days} days ago`
}

export default function Notifications() {
  const [open, setOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')
  const [limit, setLimit] = useState(20)
  const navigate = useNavigate()
  const {
    notificationList,
    inboxInvites,
    fetchNotifications,
    fetchNotificationsWithForce,
    fetchInbox,
    markNotificationRead,
    markAllNotificationsRead,
    unreadNotificationCount,
    unreadInboxCount,
    serverUnreadCount,
  } = useApp()

  const triggerRef = useRef(null)
  const [coords, setCoords] = useState({ top: 0, right: 0 })

  const updatePosition = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setCoords({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      })
    }
  }, [])

  useEffect(() => {
    if (open) {
      updatePosition()
      window.addEventListener('resize', updatePosition)
      window.addEventListener('scroll', updatePosition, true)
    }
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  const inviteNotifications = useMemo(() => {
    return (inboxInvites || []).map(invite => ({
      id: `invite-${invite.id}`,
      type: 'invite',
      title: `${invite.users?.name || invite.users?.email || 'Someone'} invited you to ${invite.projects?.name || 'a project'}`,
      message: invite.projects?.description || `Accept or ignore the invite in your inbox.`,
      created_at: invite.created_at,
      read: false,
      isInvite: true,
    }))
  }, [inboxInvites])

  const filteredNotifications = useMemo(() => {
    const filter = FILTERS.find(item => item.id === activeFilter)
    const baseList = !filter || !filter.types.length
      ? notificationList
      : notificationList.filter(notification => filter.types.includes(notification.type))

    if (filter?.id !== 'all') return baseList
    return [...inviteNotifications, ...baseList]
  }, [activeFilter, inviteNotifications, notificationList])

  const visibleNotifications = filteredNotifications.slice(0, limit)
  const totalUnread = unreadNotificationCount + unreadInboxCount
  const badgeText = totalUnread > 99 ? '99+' : totalUnread

  const openPanel = async () => {
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen) {
      // Check if server unread count differs from cached list's unread count
      const cachedUnreadCount = notificationList.filter(n => !n.read).length
      if (serverUnreadCount > 0 && serverUnreadCount !== cachedUnreadCount) {
        // Force a fresh fetch bypassing the 2-min cache to sync visible list with badge
        await fetchNotificationsWithForce({ limit: 50, force: true })
      } else {
        await fetchNotifications({ limit: 50 })
      }
      await fetchInbox()
    }
  }

  const handleNotificationClick = async (notification) => {
    if (!notification.read && !notification.isInvite) {
      await markNotificationRead(notification.id)
    }
    setOpen(false)
    if (notification.link) {
      navigate(notification.link)
    }
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        onClick={openPanel}
        className="relative grid h-10 w-10 place-items-center rounded-full text-[#464555] transition-colors hover:bg-[#eaedff]"
        aria-label="Notifications"
      >
        <span className="material-symbols-outlined">notifications</span>
        {totalUnread > 0 && (
          <span className="absolute right-0.5 top-0.5 min-w-5 h-5 rounded-full bg-[#ba1a1a] px-1 text-[10px] font-bold leading-5 text-white ring-2 ring-white">
            {badgeText}
          </span>
        )}
      </button>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[9999]" onClick={() => setOpen(false)} />
          <div
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              right: `${coords.right}px`,
            }}
            className="w-[min(92vw,380px)] overflow-hidden rounded-lg border border-[#c7c4d8] bg-white shadow-xl z-[10000]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#edf0f7] px-4 py-3">
              <h3 className="text-sm font-bold text-[#131b2e]">Notifications</h3>
              <button
                onClick={() => markAllNotificationsRead()}
                className="text-xs font-semibold text-[#3525cd] hover:underline disabled:text-[#777587] disabled:no-underline"
                disabled={!unreadNotificationCount}
              >
                Mark all read
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-[#edf0f7] px-3 py-2">
              {FILTERS.map(filter => (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeFilter === filter.id
                      ? 'bg-[#e2e7ff] text-[#3525cd]'
                      : 'text-[#464555] hover:bg-[#f2f3ff]'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="max-h-[420px] overflow-y-auto divide-y divide-[#edf0f7]">
              {visibleNotifications.length ? visibleNotifications.map(notification => {
                const icon = getIcon(notification.type)
                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`grid w-full grid-cols-[36px_1fr_10px] gap-3 px-4 py-3 text-left transition-colors hover:bg-[#f8fafc] ${
                      notification.read ? 'bg-white' : 'bg-[#faf8ff]'
                    }`}
                  >
                    <span className={`grid h-9 w-9 place-items-center rounded-lg ${icon.bg}`}>
                      <span className={`material-symbols-outlined text-lg ${icon.color}`}>{icon.icon}</span>
                    </span>
                    <span className="min-w-0">
                      <span className={`block truncate text-sm ${notification.read ? 'font-medium text-[#464555]' : 'font-bold text-[#131b2e]'}`}>
                        {notification.title}
                      </span>
                      {notification.message && (
                        <span className="mt-0.5 block truncate text-xs text-[#777587]">{notification.message}</span>
                      )}
                      <span className="mt-1 block text-[11px] font-medium text-[#777587]">{timeAgo(notification.created_at)}</span>
                    </span>
                    <span className="mt-2 h-2 w-2 rounded-full bg-[#3525cd]" style={{ opacity: notification.read ? 0 : 1 }} />
                  </button>
                )
              }) : (
                <div className="px-4 py-10 text-center text-sm font-semibold text-[#464555]">
                  You're all caught up
                </div>
              )}
            </div>

            {filteredNotifications.length > limit && (
              <div className="border-t border-[#edf0f7] bg-[#faf8ff] px-4 py-2.5">
                <button
                  onClick={() => setLimit(prev => prev + 20)}
                  className="w-full rounded-md px-3 py-2 text-center text-xs font-semibold text-[#3525cd] hover:bg-[#e2e7ff]"
                >
                  Load more
                </button>
              </div>
            )}
          </div>
        </>,
        document.body
      )}
    </div>
  )
}
