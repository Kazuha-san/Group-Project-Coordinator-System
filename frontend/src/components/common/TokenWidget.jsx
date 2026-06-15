import React, { useState, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDotColor(tokenUsage) {
  // Return light variant colors for the outline only
  if (!tokenUsage || tokenUsage.role !== 'member' || !tokenUsage.usage) {
    return 'var(--color-success-light)'
  }

  const agents = tokenUsage.usage
  const remainingRatios = Object.values(agents).map(agent => agent.remaining / agent.limit)
  const minRatio = Math.min(...remainingRatios)

  if (minRatio === 0) return 'var(--color-error-light)'
  if (minRatio < 0.5) return 'var(--color-warning-light)'
  return 'var(--color-success-light)'
}



function getAgentLabel(agentKey) {
  const labels = {
    step_generator: 'Step Generator',
    context_to_checklist: 'Context to Checklist',
    buddy_checkin: 'Task Buddy',
    task_summary: 'Task Summary',
  }
  return labels[agentKey] || agentKey.replace(/_/g, ' ')
}

function formatCount(used, limit) {
  return `${used} / ${limit}`
}

// ─── Popover ─────────────────────────────────────────────────────────────────

function TokenPopover({ tokenUsage, coords, onClose }) {
  const usage = tokenUsage?.usage || {}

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
          width: 320,
        }}
        className="bg-white rounded-2xl border border-[#e2e8f0] shadow-xl z-[9999] overflow-hidden animate-fade-in text-[#0f172a]"
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold">Token Usage</span>
            <span className="material-symbols-outlined text-[18px] text-[#64748b]">tune</span>
          </div>

          <div className="space-y-3">
            {Object.entries(usage).map(([key, agent]) => {
              const { used, limit, remaining } = agent
              const pct = limit > 0 ? (used / limit) * 100 : 0
              const isDepleted = remaining === 0
              const barColor = isDepleted
                ? 'var(--color-error)'
                : remaining > limit * 0.5
                  ? 'var(--color-success)'
                  : remaining > limit * 0.2
                    ? 'var(--color-warning)'
                    : 'var(--color-error)'

              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium">{getAgentLabel(key)}</span>
                    {isDepleted ? (
                      <span className="text-[10px] font-semibold text-[#ef4444] bg-[#fee2e2] px-1.5 py-0.5 rounded">
                        Limit reached
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#64748b]">{formatCount(used, limit)}</span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--color-surface-container-high)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(Math.max(pct, 0), 100)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="px-4 pb-4 pt-2">
          <p className="text-[10px] text-[#64748b] leading-snug">
            Resets daily at midnight UTC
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
 *   tokenUsage – object | null (from AppContext)
 *   collapsed  – bool (sidebar collapsed state)
 */
function TokenWidget({ tokenUsage, collapsed }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ bottom: 0, left: 0 });
  const triggerRef = useRef(null);

  const isTeamView = window.location.pathname.includes('/team');
  const simulatedRole = isTeamView ? 'member' : tokenUsage?.role;

  // ── Compute popover position ──
  const handleOpen = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const width = 320;
      const left = Math.min(
        Math.max(rect.left + rect.width / 2 - width / 2, 12),
        window.innerWidth - width - 12
      );
      setCoords({
        bottom: window.innerHeight - rect.top + 12,
        left,
      });
    }
    setOpen(true);
  }, []);

  // Memoised dot colour
  const dotColor = useMemo(() => getDotColor(tokenUsage), [tokenUsage]);

  // ── Only render for members with usage data ──
  if (!tokenUsage || !tokenUsage.usage) {
    return null;
  }
  if (simulatedRole !== 'member') {
    return null;
  }

  return (
    <>
      <div className="w-full flex items-center gap-2 justify-start">
        <button
          ref={triggerRef}
          onClick={handleOpen}
          title="AI Credits"
          aria-label="View AI credit balance"
          className="w-5 h-5 rounded-full border-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3525cd]/40"
          style={{ borderColor: dotColor, backgroundColor: 'transparent' }}
        />
        {!collapsed && (
          <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">AI Credits</span>
        )}
      </div>

      {open && (
        <TokenPopover
          tokenUsage={tokenUsage}
          coords={coords}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export default React.memo(TokenWidget);
