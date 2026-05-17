import { useState, useEffect, useCallback, useRef } from 'react'
import { agents } from '../../lib/api.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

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

function StepGeneratorPanel({ projectId, userId }) {
  const [steps, setSteps] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)

  const fetch_ = useCallback(async () => {
    if (!projectId || !userId) return
    setLoading(true); setError(null); setSteps('')
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const res = await fetch(`${API_URL}/api/agents/steps/${projectId}/${userId}`, { signal: ctrl.signal })
      if (!res.ok) throw new Error(`Server error: ${res.status}`)
      const reader = res.body?.getReader()
      if (!reader) { setSteps(await res.text()); return }
      const decoder = new TextDecoder()
      let acc = ''
      const timeout = setTimeout(() => ctrl.abort(), 30000)
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          acc += decoder.decode(value, { stream: true })
          setSteps(acc)
        }
      } catch (e) {
        if (!acc) throw e
      } finally { clearTimeout(timeout) }
    } catch (err) {
      if (err.name === 'AbortError') {
        if (!steps) setError('Request timed out — try again in a moment.')
      } else {
        setError(err.message || 'Failed to generate steps')
      }
    } finally { setLoading(false) }
  }, [projectId, userId])

  useEffect(() => { fetch_(); return () => { if (abortRef.current) abortRef.current.abort() } }, [fetch_])

  return (
    <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-5 soft-shadow">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface">⚡ Step Generator</h3>
          <p className="text-xs text-outline mt-0.5">Personalized next steps</p>
        </div>
        <button type="button" onClick={fetch_} disabled={loading}
          className="text-xs font-semibold text-primary border border-primary/20 bg-primary/5 hover:bg-primary/10 rounded-lg px-3 py-1.5 transition-all disabled:opacity-50">
          {loading ? 'Generating…' : 'Refresh Steps'}
        </button>
      </div>
      {loading && !steps ? (
        <div className="space-y-2"><SkeletonBlock lines={2} /><div className="flex items-center gap-2 mt-2"><div className="h-2 w-2 rounded-full bg-primary animate-pulse" /><span className="text-xs text-outline animate-pulse">AI is thinking…</span></div></div>
      ) : error && !steps ? (
        <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-xs text-error font-medium">{error}</div>
      ) : !steps ? (
        <div className="rounded-lg border border-dashed border-outline-variant px-4 py-6 text-center text-xs text-outline">Click "Refresh Steps" to get AI suggestions.</div>
      ) : (
        <div className="rounded-lg border border-primary/10 bg-primary/5 p-4">
          <pre className="text-sm text-on-surface whitespace-pre-wrap font-sans leading-relaxed">{steps}{loading && <span className="inline-block w-1.5 h-4 bg-primary animate-pulse ml-0.5 align-middle rounded-sm" />}</pre>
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
      <StepGeneratorPanel projectId={projectId} userId={userId} />
      <SummaryPanel projectId={projectId} />
    </div>
  )
}
