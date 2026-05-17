import { useState, useEffect, useCallback } from 'react'
import { agents } from '../../lib/api.js'

const SEVERITY_COLORS = {
  high: 'bg-error-container text-error border border-error/20',
  medium: 'bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary/20',
  low: 'bg-surface-container text-outline border border-surface-container-high',
}

function SkeletonBlock({ lines = 3 }) {
  return (
    <div className="animate-pulse space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3 rounded bg-surface-container" style={{ width: `${85 - i * 15}%` }} />
      ))}
    </div>
  )
}

function BottleneckPanel({ projectId }) {
  const [bottlenecks, setBottlenecks] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetch_ = useCallback(async () => {
    if (!projectId) return
    setLoading(true); setError(null)
    try {
      if (projectId.startsWith('demo')) {
        setBottlenecks([
          { severity: 'medium', title: 'Task handoff delay', description: 'One member is carrying multiple in-progress items. Rebalance before the deadline.' },
          { severity: 'low', title: 'Docs review pending', description: 'A short review pass on the latest changes will reduce merge risk.' },
        ])
        return
      }
      const data = await agents.getBottlenecks(projectId)
      setBottlenecks(data?.bottlenecks || data || [])
    } catch (err) { setError(err.message || 'Failed to load') }
    finally { setLoading(false) }
  }, [projectId])

  useEffect(() => { fetch_() }, [fetch_])

  return (
    <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-5 soft-shadow">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface">🔍 Bottleneck Detector</h3>
          <p className="text-xs text-outline mt-0.5">AI-detected project risks</p>
        </div>
        <button type="button" onClick={fetch_} disabled={loading}
          className="text-xs font-semibold text-primary border border-primary/20 bg-primary/5 hover:bg-primary/10 rounded-lg px-3 py-1.5 transition-all disabled:opacity-50">
          {loading ? 'Analyzing…' : 'Refresh'}
        </button>
      </div>
      {loading && !bottlenecks ? <SkeletonBlock lines={4} />
        : error ? <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-xs text-error font-medium">{error}</div>
        : !bottlenecks || (Array.isArray(bottlenecks) && bottlenecks.length === 0) ? (
          <div className="rounded-lg border border-dashed border-outline-variant px-4 py-6 text-center text-xs text-outline">No bottlenecks detected 🎉</div>
        ) : (
          <div className="space-y-3">
            {(Array.isArray(bottlenecks) ? bottlenecks : [bottlenecks]).map((item, i) => {
              const sev = (item.severity || item.level || 'low').toLowerCase()
              return (
                <div key={i} className="rounded-lg border border-surface-container bg-surface-container-low p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${SEVERITY_COLORS[sev] || SEVERITY_COLORS.low}`}>{sev}</span>
                    <span className="text-sm font-semibold text-on-surface">{item.title || item.issue || 'Issue'}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{item.description || item.explanation || JSON.stringify(item)}</p>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}


function SummaryPanel({ projectId }) {
  const [summaries, setSummaries] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(new Set())

  const fetch_ = useCallback(async () => {
    if (!projectId) return
    setLoading(true); setError(null)
    try {
      if (projectId.startsWith('demo')) {
        setSummaries([
          { title: 'Today', summary: 'Task progress is steady. Focus on finishing the in-progress work and reviewing the open task.' },
          { title: 'Yesterday', summary: 'A teammate completed a task and the project maintained momentum with no major blockers.' },
        ])
        return
      }
      const data = await agents.triggerSummary(projectId)
      const list = Array.isArray(data) ? data : data?.summaries ? data.summaries : [data]
      setSummaries(list.slice(0, 7))
    } catch (err) { setError(err.message || 'Failed to generate summary') }
    finally { setLoading(false) }
  }, [projectId])

  useEffect(() => { fetch_() }, [fetch_])

  return (
    <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-5 soft-shadow">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface">📋 Daily Summary</h3>
          <p className="text-xs text-outline mt-0.5">AI-generated project digest</p>
        </div>
        <button type="button" onClick={fetch_} disabled={loading}
          className="text-xs font-semibold text-primary border border-primary/20 bg-primary/5 hover:bg-primary/10 rounded-lg px-3 py-1.5 transition-all disabled:opacity-50">
          {loading ? 'Generating…' : 'Refresh'}
        </button>
      </div>
      {loading && summaries.length === 0 ? <SkeletonBlock lines={5} />
        : error ? <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-xs text-error font-medium">{error}</div>
        : summaries.length === 0 ? <div className="rounded-lg border border-dashed border-outline-variant px-4 py-6 text-center text-xs text-outline">No summaries yet — click "Refresh".</div>
        : (
          <div className="space-y-2">
            {summaries.map((s, i) => {
              const isExp = expanded.has(i)
              const content = typeof s === 'string' ? s : (s.summary || s.content || s.text || JSON.stringify(s, null, 2))
              const title = s.title || s.date || `Summary ${i + 1}`
              return (
                <div key={i} className="rounded-lg border border-surface-container bg-surface-container-low overflow-hidden">
                  <button type="button" onClick={() => setExpanded(p => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n })}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-surface-container transition-colors">
                    <span className="text-sm font-semibold text-on-surface">{title}</span>
                    <span className="text-outline text-xs">{isExp ? '▲' : '▼'}</span>
                  </button>
                  <div className="px-4 pb-3">
                    <pre className={`text-xs text-on-surface-variant whitespace-pre-wrap font-sans leading-relaxed ${isExp ? '' : 'line-clamp-2'}`}>{content}</pre>
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}

export default function AIInsightsPanel({ projectId, userId }) {
  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h2 className="text-lg font-bold text-on-surface">🧠 AI Insights</h2>
        <p className="text-xs text-outline font-medium mt-0.5">Powered by Nexus AI</p>
      </div>
      <BottleneckPanel projectId={projectId} />
      <SummaryPanel projectId={projectId} />
    </div>
  )
}
