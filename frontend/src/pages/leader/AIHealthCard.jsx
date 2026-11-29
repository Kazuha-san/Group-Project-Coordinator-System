const HEALTH = {
  on_track: { label: 'On Track', bg: 'bg-[#f0fdf4]', border: 'border-[#bbf7d0]', color: '#059669' },
  behind: { label: 'Behind Schedule', bg: 'bg-[#fffbeb]', border: 'border-[#fde68a]', color: '#92400e' },
  at_risk: { label: 'At Risk', bg: 'bg-[#fffbeb]', border: 'border-[#fde68a]', color: '#d97706' },
  critical: { label: 'Critical', bg: 'bg-[#fef2f2]', border: 'border-[#fecaca]', color: '#ba1a1a' },
  unavailable: { label: 'Unavailable', bg: 'bg-[#f2f3ff]', border: 'border-[#c7c4d8]', color: '#6b7280' },
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export default function AIHealthCard({ snapshot, projectName, refreshing }) {
  const unavailable = !snapshot
    || ['unavailable', 'queued'].includes(snapshot.status)
    || snapshot.service_unavailable
  const health = snapshot?.health_label?.toLowerCase()
  const hCfg = unavailable ? HEALTH.unavailable : HEALTH[health] || HEALTH.unavailable
  const rawSummary = typeof snapshot?.ai_summary === 'string'
    ? snapshot.ai_summary
    : snapshot?.ai_summary?.summary || snapshot?.ai_summary?.text
  const summary = rawSummary || snapshot?.error || 'AI health insight is currently unavailable.'
  const progress = finiteNumber(snapshot?.actual_progress)
  const safeProgress = progress === null ? 0 : Math.min(100, Math.max(0, progress))
  const tasksDone = finiteNumber(snapshot?.tasks_done)
  const tasksRemaining = finiteNumber(snapshot?.raw_data?.tasks_remaining)
  const blockers = finiteNumber(snapshot?.raw_data?.active_blockers ?? snapshot?.raw_data?.open_conflicts)
  const daysRemaining = finiteNumber(snapshot?.raw_data?.days_remaining)
  const displayName = projectName || snapshot?.project_name || 'Project health'

  return (
    <div className={`rounded-xl border p-5 ${hCfg.bg} ${hCfg.border}`}>
      <div className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
          <div className="min-w-[140px] md:max-w-[180px]">
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-2.5 h-2.5 rounded-full ${!unavailable ? 'animate-pulse' : ''}`} style={{ backgroundColor: hCfg.color }} />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: hCfg.color }}>
                Health Status
              </span>
            </div>
            <p className="text-2xl font-bold text-[#131b2e]">{hCfg.label}</p>
            <p className="text-sm text-[#515f74] mt-0.5 truncate">{displayName}</p>
          </div>

          <div className="flex-1 rounded-lg bg-white/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-[#131b2e]">AI Health Insight</h3>
              {refreshing && <span className="text-xs text-[#4f46e5]">Updating...</span>}
            </div>
            <p className="text-sm text-[#515f74] mt-2">
              {summary}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-[10px] text-[#6b7280] mb-1.5">
              <span>Project Start</span>
              <span>Deadline</span>
            </div>
            <div className="relative w-full h-5 bg-white/60 rounded-full overflow-hidden border border-white/40">
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
                style={{ width: `${safeProgress}%`, backgroundColor: hCfg.color, opacity: 0.85 }}
              />
              {[25, 50, 75].map(p => (
                <div key={p} className="absolute top-0 w-px h-full bg-white/50" style={{ left: `${p}%` }} />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <div>
              <p className="text-[10px] text-[#6b7280]">Completed</p>
              <p className="text-base font-bold text-[#059669]">{tasksDone === null ? '—' : `${tasksDone} tasks`}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#6b7280]">Remaining</p>
              <p className="text-base font-bold text-[#131b2e]">{tasksRemaining === null ? '—' : `${tasksRemaining} tasks`}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#6b7280]">Blockers</p>
              <p className="text-base font-bold" style={{ color: blockers === null ? '#6b7280' : blockers > 0 ? '#f59e0b' : '#059669' }}>
                {blockers === null ? '—' : blockers}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#6b7280]">Days remaining</p>
              <p
                className="text-base font-bold"
                style={{
                  color: daysRemaining === null
                    ? '#6b7280'
                    : daysRemaining < 7
                      ? '#ba1a1a'
                      : daysRemaining < 14
                        ? '#d97706'
                        : '#059669',
                }}
              >
                {daysRemaining === null ? '—' : daysRemaining}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
