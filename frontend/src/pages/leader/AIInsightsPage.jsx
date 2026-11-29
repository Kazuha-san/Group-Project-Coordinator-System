import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import AIHealthCard from './AIHealthCard'

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Helpers

function formatAIText(value) {
  if (!value && value !== 0) return null
  if (typeof value === 'object') {
    const keys = ['leader_action', 'next_step', 'summary', 'text']
    for (const k of keys) {
      if (value[k]) return value[k]
    }
    return Object.values(value).filter(Boolean).join(' ')
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed === 'string') return parsed
      const keys = ['leader_action', 'next_step', 'summary', 'text']
      for (const k of keys) {
        if (parsed && parsed[k]) return parsed[k]
      }
      if (parsed && typeof parsed === 'object') {
        return Object.values(parsed).filter(Boolean).join(' ')
      }
    } catch (e) {
      const m1 = trimmed.match(/['"]?leader_action['"]?\s*:\s*['\"]([\s\S]+?)['\"]/i)
      if (m1) return m1[1]
      const m2 = trimmed.match(/['"]?next_step['"]?\s*:\s*['\"]([\s\S]+?)['\"]/i)
      if (m2) return m2[1]
      if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
        return trimmed.replace(/^\{|\}$/g, '').trim()
      }
    }
    return trimmed
  }
  return String(value)
}

function parseLeaderGuidance(value) {
  const text = formatAIText(value)
    ?.replace(/[\u00a0\u202f]/g, ' ')
    .trim()
  if (!text) return null

  const headings = [...text.matchAll(/\*\*(Action|Why it matters now|Concrete steps):\*\*/gi)]
  if (headings.length < 3) return null

  const sections = {}
  headings.forEach((heading, index) => {
    const key = heading[1].toLowerCase()
    const contentStart = heading.index + heading[0].length
    const contentEnd = headings[index + 1]?.index ?? text.length
    sections[key] = text.slice(contentStart, contentEnd).trim()
  })

  if (!sections.action || !sections['why it matters now'] || !sections['concrete steps']) {
    return null
  }

  const steps = [...sections['concrete steps'].matchAll(
    /(?:^|\s)\d+[.)]\s+([\s\S]*?)(?=(?:\s+\d+[.)]\s+)|$)/g
  )].map(match => match[1].trim()).filter(Boolean)

  return {
    action: sections.action,
    reason: sections['why it matters now'],
    steps: steps.length ? steps : [sections['concrete steps']],
  }
}

function LeaderGuidanceContent({ value }) {
  const text = formatAIText(value) || String(value)
  const guidance = parseLeaderGuidance(value)

  if (!guidance) {
    return <p className="text-base leading-relaxed text-[#131b2e] whitespace-pre-wrap">{text}</p>
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border-l-4 border-[#4f46e5] bg-white/80 p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#4f46e5]">Action</h4>
        <p className="mt-1 text-base leading-relaxed text-[#131b2e]">{guidance.action}</p>
      </section>
      <section>
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#515f74]">Why it matters now</h4>
        <p className="mt-1 text-sm leading-relaxed text-[#374151]">{guidance.reason}</p>
      </section>
      <section>
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#515f74]">Concrete steps</h4>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#374151]">
          {guidance.steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}
        </ol>
      </section>
    </div>
  )
}

function SkeletonCard({ height = 'h-32' }) {
  return <div className={`bg-[#f2f3ff] rounded-xl animate-pulse ${height}`} />
}

// ─────────────────────────────────────────────
// LeaderNextStepCard
// ─────────────────────────────────────────────

function LeaderNextStepCard({ leaderNextStep, loading }) {
  if (!leaderNextStep && !loading) return null
  return (
    <div className="bg-gradient-to-br from-[#f2f3ff] to-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[#4f46e5] text-[24px]">lightbulb</span>
          <div>
            <h3 className="text-lg font-semibold text-[#131b2e]">Your Next Priority</h3>
            <p className="text-xs text-[#6b7280] mt-0.5">AI-powered guidance for moving forward</p>
          </div>
        </div>
        <span className="bg-[#4f46e5] text-white text-[10px] px-3 py-1 rounded-full font-medium">
          auto-generated
        </span>
      </div>
      {loading ? (
        <div className="space-y-3">
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-3/4" />
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-full" />
          <div className="h-4 bg-[#e0e7ff] rounded animate-pulse w-5/6" />
        </div>
      ) : (
        <LeaderGuidanceContent value={leaderNextStep} />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// BottleneckReport
// ─────────────────────────────────────────────

function BottleneckReport({ bottlenecks, serviceUnavailable, queued, message }) {
  if (serviceUnavailable) {
    return (
      <div className="bg-[#fef2f2] border border-[#fecaca] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#ba1a1a] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">error</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#ba1a1a]">
            {queued ? 'Bottleneck Analysis Queued' : 'Bottleneck Analysis Unavailable'}
          </h4>
          <p className="text-sm text-[#92400e]">
            {queued
              ? 'This analysis will retry automatically when the usage window allows.'
              : 'The AI bottleneck analysis could not be loaded right now.'}
          </p>
          {message && <p className="text-xs text-[#6b7280] mt-1">{message}</p>}
        </div>
      </div>
    )
  }

  if (!bottlenecks?.length) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#059669]">All Clear</h4>
          <p className="text-sm text-[#065f46]">No bottlenecks detected. Your project is running smoothly!</p>
        </div>
      </div>
    )
  }
  const highCount   = bottlenecks.filter(b => b.severity?.toLowerCase() === 'high').length
  const mediumCount = bottlenecks.filter(b => b.severity?.toLowerCase() === 'medium').length
  const bgMap    = { high: '#fef2f2',  medium: '#fffbeb',  low: '#f0fdf4' }
  const textMap  = { high: '#ba1a1a',  medium: '#92400e',  low: '#059669' }
  const badgeBg  = { high: '#fef2f2',  medium: '#fffbeb',  low: '#f0fdf4' }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-semibold text-[#131b2e]">Bottleneck Analysis</h4>
        <span className="text-xs font-medium text-[#515f74]">
          {highCount} high{mediumCount > 0 ? ` · ${mediumCount} medium` : ''}
        </span>
      </div>
      <div className="space-y-3">
        {bottlenecks.map((b, i) => {
          const sev = (b.severity || 'medium').toLowerCase()
          return (
            <div key={i} className="rounded-lg p-4 border-l-4" style={{ backgroundColor: bgMap[sev] || '#fffbeb', borderLeftColor: textMap[sev] || '#92400e' }}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-medium text-[#131b2e] text-sm">{b.title}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: badgeBg[sev] || '#fffbeb', color: textMap[sev] || '#92400e' }}>
                  {b.severity || 'Medium'}
                </span>
              </div>
              <p className="text-sm text-[#515f74] mb-2">{b.description}</p>
              <p className="text-xs font-medium text-[#131b2e] mb-2">→ {b.action}</p>
              {b.member && (
                <div className="flex items-center gap-2">
                  <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded">
                    {b.member.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                  </span>
                  <span className="text-xs text-[#6b7280]">{b.member}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// AIInsightsPage - consumes shared insightsBundle from AppContext
// ─────────────────────────────────────────────

export default function AIInsightsPage({ embedded = false }) {
  const { projectId } = useParams()
  const { showToast }  = useToast()
  const { insightsBundle, insightsLoading, insightsError, insightsLastFetched, fetchInsightsBundle,
    getProjectById
  } = useApp()

  const projectBundle = insightsBundle?.project_id === projectId ? insightsBundle : null

  // Extract bottleneck and leader_next_step from bundle
  const bottleneckData = projectBundle?.bottleneck
  const healthInsight = projectBundle?.health
  const projectName = getProjectById(projectId)?.name
  const leaderNextStepRaw = projectBundle?.leader_next_step

  // Map to existing UI expectations
  const bottlenecks = bottleneckData?.bottlenecks || []
  const bottleneckUnavailable = (bottleneckData?.service_unavailable === true)
    || ['unavailable', 'queued'].includes(bottleneckData?.status)

  // Leader next step - pass directly, no regex parsing needed anymore
  const leaderNextStepIssue = leaderNextStepRaw && typeof leaderNextStepRaw === 'object'
    && ['unavailable', 'queued'].includes(leaderNextStepRaw.status)
    ? leaderNextStepRaw
    : null
  const leaderNextStep = typeof leaderNextStepRaw === 'string'
    ? leaderNextStepRaw
    : leaderNextStepRaw?.next_step || null

  // Loading: show skeleton only on initial load (bundle is null AND loading is true)
  const loading = projectBundle === null && insightsLoading

  useEffect(() => {
    if (!projectId) return
    fetchInsightsBundle(projectId).catch((err) => {
      showToast(err.message || 'Could not load insights right now.', 'error')
    })
  }, [projectId, fetchInsightsBundle, showToast])

  useEffect(() => {
    if (!projectBundle) return undefined

    const retryTimes = Object.values(projectBundle)
      .filter(value => value && typeof value === 'object'
        && ['queued', 'unavailable'].includes(value.status)
        && value.retry_at)
      .map(value => new Date(value.retry_at).getTime())
      .filter(value => Number.isFinite(value) && value > Date.now())

    if (!retryTimes.length) return undefined

    const retryDelay = Math.max(1000, Math.min(...retryTimes) - Date.now())
    const timer = window.setTimeout(() => {
      fetchInsightsBundle(projectId, true).catch((err) => {
        showToast(err.message || 'Could not refresh queued insights.', 'error')
      })
    }, retryDelay)

    return () => window.clearTimeout(timer)
  }, [projectId, projectBundle, fetchInsightsBundle, showToast])

  // Get last updated from insightsLastFetched
  const relativeTime = insightsLastFetched
    ? insightsLastFetched.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : 'Loading...'

  if (!projectId) return (
    <div className="p-8 flex items-center justify-center">
      <p className="text-[#515f74]">No project selected</p>
    </div>
  )

  return (
    <div className={embedded ? 'space-y-6' : 'p-6 md:p-8 max-w-7xl mx-auto space-y-6'}>

      {!embedded && (
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined fill text-[#4f46e5] text-2xl">auto_awesome</span>
            <h2 className="text-2xl font-bold text-[#131b2e]">AI Insights</h2>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm text-[#515f74]">Last updated {relativeTime}</span>
            {insightsLoading && <span className="text-xs font-medium text-[#4f46e5]">Processing insight queue...</span>}
          </div>
        </div>
      )}

      {/* ── Loading skeleton (only on first load) ───────────────────── */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard height="h-28" />
          <SkeletonCard height="h-36" />
          <SkeletonCard height="h-48" />
        </div>
      ) : (
        <div className="space-y-6">

          <AIHealthCard snapshot={healthInsight} projectName={projectName} refreshing={insightsLoading} />

          {/* ── Leader Next Step ─────────────────── */}
          {leaderNextStep && <LeaderNextStepCard leaderNextStep={leaderNextStep} loading={false} />}
          {leaderNextStepIssue && (
            <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-5">
              <h3 className="text-base font-semibold text-[#92400e]">
                {leaderNextStepIssue.status === 'queued' ? 'Next Priority Queued' : 'Next Priority Unavailable'}
              </h3>
              <p className="text-sm text-[#78350f] mt-1">
                {leaderNextStepIssue.error || 'AI guidance will be retried automatically.'}
              </p>
            </div>
          )}

          <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="text-base font-semibold text-[#131b2e]">Bottleneck Analysis</h3>
              {insightsLoading && <span className="text-xs text-[#4f46e5] animate-pulse">Refreshing...</span>}
              {insightsLastFetched && (
                <span className="text-xs text-[#6b7280]">Updated {insightsLastFetched.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
              )}
            </div>
            <BottleneckReport
              bottlenecks={bottlenecks}
              serviceUnavailable={bottleneckUnavailable}
              queued={bottleneckData?.status === 'queued'}
              message={bottleneckData?.error || bottleneckData?.message}
            />
          </div>

        </div>
      )}

      {/* Error message only if bundle is null and error is true */}
      {insightsError && projectBundle === null && (
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg p-4">
          <p className="text-sm text-[#ba1a1a]">Could not load insights. We'll check again the next time you open this page.</p>
        </div>
      )}

    </div>
  )
}