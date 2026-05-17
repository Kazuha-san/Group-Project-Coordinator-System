import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase.js'

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isOverdue(dateStr) {
  if (!dateStr) return false
  return new Date(dateStr) < new Date()
}

function daysUntil(dateStr) {
  if (!dateStr) return null
  return Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24))
}

function parseMilestoneContent(content) {
  if (!content) return []
  if (Array.isArray(content)) return content
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content)
      if (Array.isArray(parsed)) return parsed
      if (parsed && Array.isArray(parsed.milestones)) return parsed.milestones
    } catch {
      return []
    }
  }
  if (typeof content === 'object' && Array.isArray(content.milestones)) {
    return content.milestones
  }
  return []
}

export default function TimelinePanel({ projectId, deadline }) {
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchMilestones = useCallback(async () => {
    if (!projectId) { setLoading(false); return }
    setLoading(true); setError(null)
    try {
      const { data, error: sbErr } = await supabase
        .from('ai_outputs')
        .select('*')
        .eq('project_id', projectId)
        .eq('type', 'milestones')
        .order('created_at', { ascending: false })
        .limit(1)

      if (sbErr) throw sbErr

      if (data && data.length > 0) {
        setMilestones(parseMilestoneContent(data[0].content))
      } else {
        setMilestones([])
      }
    } catch (err) {
      // Graceful fallback — table may not exist
      if (err.message?.includes('relation') || err.code === '42P01' || err.message?.includes('does not exist')) {
        setMilestones([])
        setError(null)
      } else {
        setError(err.message || 'Failed to load milestones')
      }
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => { fetchMilestones() }, [fetchMilestones])

  const deadlineDays = daysUntil(deadline)

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">📅 Timeline</h2>
        <p className="text-xs text-outline font-medium mt-0.5">AI-generated milestones and project timeline.</p>
      </div>

      {/* Deadline banner */}
      {deadline && (
        <div className={`rounded-xl p-5 soft-shadow border flex items-center justify-between ${
          deadlineDays !== null && deadlineDays < 0
            ? 'border-error bg-error-container/30'
            : deadlineDays !== null && deadlineDays <= 7
            ? 'border-tertiary bg-tertiary-fixed/30'
            : 'border-surface-container bg-surface-container-lowest'
        }`}>
          <div>
            <p className="text-xs text-outline font-semibold uppercase tracking-wider mb-1">Final Deadline</p>
            <p className="text-lg font-bold text-on-surface">{formatDate(deadline)}</p>
          </div>
          <div className="text-right">
            {deadlineDays !== null && deadlineDays < 0 ? (
              <span className="text-sm font-bold text-error">⚠ {Math.abs(deadlineDays)} days overdue</span>
            ) : deadlineDays !== null ? (
              <span className={`text-sm font-bold ${deadlineDays <= 7 ? 'text-tertiary' : 'text-secondary'}`}>
                {deadlineDays} days remaining
              </span>
            ) : null}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse flex items-start gap-4">
              <div className="w-3 h-3 rounded-full bg-surface-container mt-1 flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded bg-surface-container" />
                <div className="h-3 w-1/2 rounded bg-surface-container-low" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-xs text-error font-medium">{error}</div>
      ) : milestones.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-12 text-center soft-shadow">
          <div className="text-3xl mb-3">🗓️</div>
          <p className="text-sm text-on-surface-variant font-semibold mb-1">No milestones yet</p>
          <p className="text-xs text-outline font-medium max-w-xs mx-auto">
            AI milestones will appear here once the system has analyzed your project progress and deadlines.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
          <div className="relative pl-6">
            <div className="absolute left-2 top-2 bottom-2 w-px bg-outline-variant" />
            {milestones.map((ms, i) => {
              const msDate = ms.target_date || ms.date || ms.due_date
              const msOverdue = isOverdue(msDate) && !ms.completed
              const msCompleted = ms.completed || ms.status === 'completed' || ms.status === 'done'

              return (
                <div key={i} className="relative mb-6 last:mb-0">
                  <span className={`absolute -left-[18px] top-1 h-3 w-3 rounded-full border-2 border-surface-container-lowest ${
                    msCompleted ? 'bg-secondary' : msOverdue ? 'bg-error' : 'bg-primary'
                  }`} />
                  <div className={`rounded-lg border p-4 ${
                    msOverdue ? 'border-error/30 bg-error-container/20' : 'border-surface-container bg-surface-container-low'
                  }`}>
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <h4 className="text-sm font-semibold text-on-surface">{ms.name || ms.title || `Milestone ${i + 1}`}</h4>
                      {msCompleted ? (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/20">Done</span>
                      ) : msOverdue ? (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-error-container text-error border border-error/20">Overdue</span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Upcoming</span>
                      )}
                    </div>
                    {msDate && <p className="text-xs text-outline font-medium">{formatDate(msDate)}</p>}
                    {ms.description && <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">{ms.description}</p>}
                    {ms.progress != null && (
                      <div className="mt-3">
                        <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div className={`h-full rounded-full ${msCompleted ? 'bg-secondary' : 'bg-primary'}`} style={{ width: `${ms.progress}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
