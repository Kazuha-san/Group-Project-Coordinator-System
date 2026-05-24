import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'

export default function Notifications() {
  const [open, setOpen] = useState(false)
  const { notificationList, markAllNotificationsRead, unreadNotificationCount } = useApp()

  const getIcon = (type) => {
    switch (type) {
      case 'conflict': return { icon: 'crisis_alert', bg: 'bg-[#ffdad6]', color: 'text-[#93000a]' }
      case 'task': return { icon: 'task_alt', bg: 'bg-[#e2dfff]', color: 'text-[#3525cd]' }
      case 'github': return { icon: 'commit', bg: 'bg-[#d5e3fc]', color: 'text-[#57657a]' }
      case 'deadline': return { icon: 'timer', bg: 'bg-[#ffdbcc]', color: 'text-[#7b2f00]' }
      default: return { icon: 'notifications', bg: 'bg-[#eaedff]', color: 'text-[#464555]' }
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-2 text-[#464555] hover:bg-[#eaedff] rounded-full relative transition-colors"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unreadNotificationCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#ba1a1a] rounded-full border-2 border-white" />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-12 right-0 w-80 bg-white rounded-2xl border border-[#c7c4d8] shadow-xl z-50 overflow-hidden animate-fade-in">
            <div className="px-4 py-3 border-b border-[#f1f5f9] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#131b2e]">Notifications</h3>
              {unreadNotificationCount > 0 && (
                <button onClick={markAllNotificationsRead} className="text-xs font-semibold text-[#3525cd] hover:underline">
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#f1f5f9]">
              {notificationList.map(n => {
                const { icon, bg, color } = getIcon(n.type)
                return (
                  <div key={n.id} className={`px-4 py-3 flex gap-3 hover:bg-[#f8fafc] cursor-pointer transition-colors ${!n.read ? 'bg-[#faf8ff]' : ''}`}>
                     <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                       <span className={`material-symbols-outlined text-lg ${color}`}>{icon}</span>
                     </div>
                     <div className="flex-1 min-w-0">
                       <div className="flex items-center gap-2">
                         <p className={`text-sm ${!n.read ? 'font-semibold text-[#131b2e]' : 'font-medium text-[#464555]'} truncate`}>{n.title}</p>
                         {!n.read && <span className="w-2 h-2 rounded-full bg-[#3525cd] shrink-0" />}
                       </div>
                       <p className="text-xs text-[#777587] truncate mt-0.5">{n.desc}</p>
                       <p className="text-[10px] text-[#777587] mt-1">{n.time}</p>
                     </div>
                   </div>
                )
              })}
            </div>
            <div className="px-4 py-2.5 border-t border-[#f1f5f9] bg-[#faf8ff]">
              <button className="w-full text-center text-xs font-semibold text-[#3525cd] hover:underline">
                View all notifications
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

