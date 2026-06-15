import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useApp } from '@/contexts/AppContext'

export default function UserDropdown({ user }) {
  const safeUser = user || {}
  const [open, setOpen] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const FEEDBACK_FORM_URL = 'https://forms.gle/uWK7nR1qeRCbJrHc6'
  const navigate = useNavigate()
  const { logout } = useApp()

  const initials = safeUser.initials || 'DV'
  const name = safeUser.name || 'Developer'
  const role = safeUser.role || 'Project Coordinator'
  const username = safeUser.username || 'developer'
  const email = safeUser.email || 'no-email@example.com'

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

  return (
    <div className="relative">
      <div
        ref={triggerRef}
        className={`w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-sm font-bold cursor-pointer border-2 transition-colors select-none ${open ? 'border-[#4f46e5] ring-4 ring-[#4f46e5]/10' : 'border-transparent'}`}
        onClick={() => setOpen(!open)}
      >
        {initials}
      </div>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[9999]" onClick={() => setOpen(false)} />
          <div
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              right: `${coords.right}px`,
            }}
            className="w-60 bg-white rounded-2xl border border-[#e2e8f0] shadow-xl z-[10000] overflow-hidden animate-fade-in"
          >
            <div className="p-4 border-b border-[#f1f5f9]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center font-bold text-base shrink-0">{initials}</div>
                <div>
                  <div className="text-sm font-semibold text-[#1e293b]">{name}</div>
                  <div className="text-xs text-[#94a3b8] mt-0.5">
                    {safeUser.role_badge || safeUser.role || 'Member'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 bg-[#f8fafc] rounded-lg mt-1.5">
                <div className="w-7 h-7 rounded-md bg-[#eef2ff] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm text-[#4f46e5]">alternate_email</span>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-0.5">Email</div>
                  <div className="text-xs font-semibold text-[#334155]">{email}</div>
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
              <button onClick={() => { setOpen(false); navigate('/settings') }} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group">
                <div className="w-7 h-7 rounded-md bg-[#eff6ff] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#3b82f6]">settings</span>
                </div>
                <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">Settings</span>
              </button>
            </div>

            <div className="h-px bg-[#f1f5f9] mx-3 my-1" />

            <div className="px-3 pb-1">
              <button
                onClick={() => { setOpen(false); setShowFeedback(true) }}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group"
              >
                <div className="w-7 h-7 rounded-md bg-[#fef9c3] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#ca8a04]">rate_review</span>
                </div>
                <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">Give Feedback</span>
              </button>
            </div>

            <div className="px-3 pb-3 pt-1">
              <button
                onClick={() => {
                  setOpen(false)
                  setShowLogoutConfirm(true)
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
        </>,
        document.body
      )}

      {showFeedback && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowFeedback(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-[#e2e8f0] shadow-2xl p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#fef9c3] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#ca8a04]">rate_review</span>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#1e293b]">Share your feedback</h3>
                  <p className="text-xs text-[#94a3b8] mt-0.5">Takes less than 2 minutes</p>
                </div>
              </div>
              <button onClick={() => setShowFeedback(false)} className="text-[#94a3b8] hover:text-[#475569] transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="text-sm text-[#475569] mb-5 leading-relaxed">
              We'd love to hear what's working, what's not, and what you'd like to see next. Your input directly shapes the next version.
            </p>

            <a
              href={FEEDBACK_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#4f46e5] hover:bg-[#3525cd] text-white text-sm font-semibold rounded-xl transition-colors"
              onClick={() => setShowFeedback(false)}
            >
              <span className="material-symbols-outlined text-[18px]">open_in_new</span>
              Open Feedback Form
            </a>

            <p className="text-xs text-[#94a3b8] text-center mt-3">Opens in a new tab</p>
          </div>
        </div>,
        document.body
      )}

      {showLogoutConfirm && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !isLoggingOut && setShowLogoutConfirm(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#e2e8f0] shadow-2xl p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#fff1f2] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[#e11d48]">logout</span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#1e293b]">Log out of Nexus Connect?</h3>
                <p className="text-sm text-[#64748b] mt-1">You can sign back in anytime to continue your work.</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                className="px-3 py-2 text-sm font-medium text-[#475569] rounded-lg hover:bg-[#f1f5f9] transition-colors"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-3 py-2 text-sm font-semibold text-white rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] transition-colors disabled:opacity-60"
                onClick={async () => {
                  setIsLoggingOut(true)
                  try {
                    setShowLogoutConfirm(false)
                    setOpen(false)
                    await logout()
                    navigate('/', { replace: true })
                  } finally {
                    setIsLoggingOut(false)
                  }
                }}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? 'Logging out...' : 'Log out'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
