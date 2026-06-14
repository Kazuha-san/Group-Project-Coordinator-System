import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { aiApi } from '@/services/api'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function balanceColor(pct) {
  if (pct > 0.5) return 'var(--color-success)'
  if (pct > 0.2) return 'var(--color-warning)'
  return 'var(--color-error)'
}

// ─── Popover ─────────────────────────────────────────────────────────────────

function TokenPopover({ balance, coords, onClose }) {
  const remaining = balance?.tokens_remaining ?? 0
  const budget = balance?.weekly_budget ?? 0
  const pct = budget > 0 ? remaining / budget : 1
  const usedPct = Math.round(100 - pct * 100)
  const resetAt = balance?.last_refreshed_at
    ? new Date(new Date(balance.last_refreshed_at).getTime() + 7 * 24 * 60 * 60 * 1000)
    : null
  const resetLabel = resetAt
    ? resetAt.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—'
  const fillColor = balanceColor(pct)

  return createPortal(
    <>
      {/* Invisible backdrop — click to close */}
      <div className="fixed inset-0 z-[9998]" onClick={onClose} />

      {/* Panel */}
      <div
        style={{
          position: 'fixed',
          bottom: `${coords.bottom}px`,
          left: `${coords.left}px`,
          width: 280,
        }}
        className="bg-white rounded-2xl border border-[#e2e8f0] shadow-xl z-[9999] overflow-hidden animate-fade-in text-[#0f172a]"
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold">AI Credits</span>
            <span className="material-symbols-outlined text-[18px] text-[#64748b]">tune</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Credits</span>
            <span className="text-xs text-[#64748b]">Resets {resetLabel}</span>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold leading-none">{usedPct}%</span>
              <span className="text-sm text-[#64748b]">used</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-[var(--color-surface-container-high)] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.min(Math.max(usedPct, 0), 100)}%`, backgroundColor: fillColor }}
              />
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 pt-2">
          <p className="text-xs text-[#64748b] leading-snug">
            Outside production, usage isn't deducted — this will usually show 0% used.
          </p>
        </div>
      </div>
    </>,
    document.body
  )
}

// ─── TokenWidget ─────────────────────────────────────────────────────────────

/**
 * Props:
 *   projectId  – string | undefined
 *   collapsed  – bool (sidebar collapsed state)
 */
export default function TokenWidget({ projectId, collapsed }) {
  const [balance, setBalance] = useState(null)
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ bottom: 0, left: 0 })
  const triggerRef = useRef(null)

  // ── Fetch balance every 60 s (matches Notifications / Inbox polling pattern) ──
  const fetchBalance = useCallback(async () => {
    if (!projectId) return
    try {
      const data = await aiApi.getTokenBalance(projectId)
      setBalance(data)
    } catch {
      // Non-critical — silently ignore network errors
    }
  }, [projectId])

  useEffect(() => {
    fetchBalance()
    const id = setInterval(fetchBalance, 60_000)
    return () => clearInterval(id)
  }, [fetchBalance])

  // ── Compute popover position ──
  const handleOpen = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      const width = 280
      const left = Math.min(
        Math.max(rect.left + rect.width / 2 - width / 2, 12),
        window.innerWidth - width - 12
      )
      setCoords({
        bottom: window.innerHeight - rect.top + 12,
        left,
      })
    }
    setOpen(true)
  }, [])

  const pct =
    balance && balance.weekly_budget > 0
      ? balance.tokens_remaining / balance.weekly_budget
      : 1
  const buttonStyle = pct > 0.5
    ? { borderColor: '#bbf7d0', backgroundColor: '#ecfdf5' }
    : pct > 0.2
      ? { borderColor: '#facc15', backgroundColor: '#fef9c3' }
      : { borderColor: '#fb7185', backgroundColor: '#fee2e2' }

  return (
    <>
      <div className="w-full flex items-center gap-2 justify-start">
        <button
          ref={triggerRef}
          onClick={handleOpen}
          title="AI Credits"
          aria-label="View AI credit balance"
          className="w-5 h-5 rounded-full border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3525cd]/40"
          style={buttonStyle}
        />
        {!collapsed && (
          <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">AI Credits</span>
        )}
      </div>

      {open && (
        <TokenPopover
          balance={balance}
          coords={coords}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
