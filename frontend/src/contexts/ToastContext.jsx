import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

/**
 * ToastProvider — Lightweight toast notification system
 * Provides success/error/info toasts with auto-dismiss.
 * 
 * Usage:
 *   const { showToast } = useToast()
 *   showToast('Project created!', 'success')
 *   showToast('Something went wrong', 'error')
 *   showToast('Changes saved', 'info')
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, duration)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const iconMap = {
    success: 'check_circle',
    error: 'error',
    info: 'info',
    warning: 'warning',
  }

  const colorMap = {
    success: { bg: 'bg-[#e8f5e9]', border: 'border-[#4caf50]', text: 'text-[#2e7d32]', icon: 'text-[#4caf50]' },
    error:   { bg: 'bg-[#ffdad6]', border: 'border-[#ba1a1a]', text: 'text-[#93000a]', icon: 'text-[#ba1a1a]' },
    info:    { bg: 'bg-[#e2e7ff]', border: 'border-[#3525cd]', text: 'text-[#131b2e]', icon: 'text-[#3525cd]' },
    warning: { bg: 'bg-[#fff3e0]', border: 'border-[#e65100]', text: 'text-[#bf360c]', icon: 'text-[#e65100]' },
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast Container */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
        {toasts.map(toast => {
          const colors = colorMap[toast.type] || colorMap.info
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-xl border-l-4 ${colors.bg} ${colors.border} shadow-lg animate-slide-up min-w-[300px] max-w-[420px]`}
            >
              <span className={`material-symbols-outlined ${colors.icon} text-xl shrink-0`}>
                {iconMap[toast.type] || 'info'}
              </span>
              <p className={`text-sm font-medium ${colors.text} flex-1`}>{toast.message}</p>
              <button
                onClick={() => dismissToast(toast.id)}
                className={`${colors.text} opacity-60 hover:opacity-100 transition-opacity shrink-0`}
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be inside ToastProvider')
  return ctx
}
