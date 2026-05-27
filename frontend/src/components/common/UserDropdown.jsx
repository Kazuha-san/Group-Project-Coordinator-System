import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

export default function UserDropdown({ user = {} }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { logout } = useApp()

  const initials = user.initials || 'DV'
  const name = user.name || 'Developer'
  const role = user.role || 'Project Coordinator'
  const username = user.username || 'developer'
  const github = user.github || '@dev'

  return (
    <div className="relative">
      <div
        className={`w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-sm font-bold cursor-pointer border-2 transition-colors select-none ${open ? 'border-[#4f46e5] ring-4 ring-[#4f46e5]/10' : 'border-transparent'}`}
        onClick={() => setOpen(!open)}
      >
        {initials}
      </div>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-12 right-0 w-60 bg-white rounded-2xl border border-[#e2e8f0] shadow-xl z-50 overflow-hidden animate-fade-in">
            <div className="p-4 border-b border-[#f1f5f9]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center font-bold text-base shrink-0">{initials}</div>
                <div>
                  <div className="text-sm font-semibold text-[#1e293b]">{name}</div>
                  <div className="text-xs text-[#94a3b8] mt-0.5">{role}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 bg-[#f8fafc] rounded-lg mt-1">
                <div className="w-7 h-7 rounded-md bg-[#eef2ff] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm text-[#4f46e5]">alternate_email</span>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-0.5">Username</div>
                  <div className="text-xs font-semibold text-[#334155]">{username}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 bg-[#f8fafc] rounded-lg mt-1.5">
                <div className="w-7 h-7 rounded-md bg-[#f1f5f9] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm text-[#334155]">code</span>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-0.5">GitHub</div>
                  <div className="text-xs font-semibold text-[#334155]">{github}</div>
                </div>
              </div>
            </div>

            <div className="p-2">
              <button onClick={() => { setOpen(false); navigate('/profile') }} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group">
                <div className="w-7 h-7 rounded-md bg-[#f0fdf4] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#16a34a]">person</span>
                </div>
                <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">View Profile</span>
              </button>
              <button onClick={() => { setOpen(false); navigate('/profile') }} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group">
                <div className="w-7 h-7 rounded-md bg-[#eff6ff] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#3b82f6]">settings</span>
                </div>
                <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">Settings</span>
              </button>
            </div>

            <div className="h-px bg-[#f1f5f9] mx-3 my-1" />

            <div className="px-3 pb-3 pt-1">
              <button
                onClick={async () => {
                  const confirmed = window.confirm('Log out of Nexus Connect?')
                  if (!confirmed) return
                  setOpen(false)
                  await logout()
                  navigate('/', { replace: true })
                }}
                className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-[#fff5f5] border border-[#fecaca] hover:bg-[#fee2e2] transition-colors group"
              >
                <div className="w-7 h-7 rounded-md bg-[#fee2e2] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#dc2626]">logout</span>
                </div>
                <span className="text-sm font-semibold text-[#dc2626]">Log out</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
