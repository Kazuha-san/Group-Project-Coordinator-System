import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi } from '@/services/api'
import { isCoolingDown, setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'
import { getDailyRemaining } from '@/lib/dailyLimit'
import { getCache, setCache } from '@/lib/cache'

const REFRESH_INTERVAL_MS = 12 * 60 * 60 * 1000
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function parseDate(value) {
  if (!value) return null
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  const parsed = parseDate(value)
  return parsed ? parsed.toLocaleDateString('en-US', options) : 'No date'
}

function markerStyle(type, status) {
  if (status === 'overdue') return 'bg-[#ffdad6] text-[#93000a] border-[#ba1a1a]'
  if (status === 'done') return 'bg-[#e6f8ee] text-[#0f7a4b] border-[#74c69d]'
  if (type === 'deadline') return 'bg-[#ffdbcc] text-[#7b2f00] border-[#c65f00]'
  if (type === 'milestone') return 'bg-[#dae2fd] text-[#3525cd] border-[#8e8bff]'
  return 'bg-[#f2f3ff] text-[#131b2e] border-[#c7c4d8]'
}

function buildFallbackTimeline(project, upcomingDeadlines) {
  const markers = upcomingDeadlines.map((deadline, index) => ({
    id: `deadline-${index}`,
    date: deadline.date || deadline.iso_date || deadline.due_date,
    title: deadline.title,
    type: 'task',
    status: deadline.urgent ? 'overdue' : 'upcoming',
    assignee: deadline.team,
  })).filter(marker => marker.date)

  return {
    project: project || {},
    refresh_interval_hours: 12,
    timeline_events: markers,
    calendar_markers: markers,
    achieved_milestones: [],
    check: null,
  }
}

export default function TimelineWorkspace() {
  const { projectId } = useParams()
  const { getProjectById, upcomingDeadlines } = useApp()
  const { showToast } = useToast()
  const project = getProjectById(projectId)
  const [timelineData, setTimelineData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [monthOffset, setMonthOffset] = useState(0)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const dailyRemaining = projectId ? getDailyRemaining(projectId) : 0

  const fetchTimeline = useCallback(async (silent = false, forceRefresh = false) => {
    if (!projectId) return
    if (!silent) setLoading(true)
    const cacheKey = `nexus_deadline_${projectId}`

    try {
      if (!forceRefresh) {
        const cached = getCache(cacheKey)
        if (cached) {
          setTimelineData(cached)
          return cached
        }
      }

      const res = await aiApi.getDeadline(projectId)
      setTimelineData(res)
      setCache(cacheKey, res, REFRESH_INTERVAL_MS)
      return res
    } catch {
      const fallback = buildFallbackTimeline(project, upcomingDeadlines)
      setTimelineData(fallback)
      if (!silent) showToast('Failed to refresh timeline agent data.', 'error')
      return fallback
    } finally {
      if (!silent) setLoading(false)
    }
  }, [projectId, project, upcomingDeadlines, showToast])

  useEffect(() => {
    if (!projectId) return
    fetchTimeline(true)
  }, [projectId, fetchTimeline])

  useEffect(() => {
    if (!projectId) return
    const updateCooldown = () => setCooldownRemaining(timeRemaining('deadline', projectId))
    updateCooldown()
    const interval = window.setInterval(updateCooldown, 1000)
    return () => window.clearInterval(interval)
  }, [projectId])

  const handleRefreshTimeline = async () => {
    if (!projectId) return
    setCooldown('deadline', projectId)
    setCooldownRemaining(timeRemaining('deadline', projectId))
    await fetchTimeline(false, true)
  }

  const events = useMemo(() => {
    const rawEvents = timelineData?.timeline_events || []
    return rawEvents
      .filter(event => parseDate(event.date))
      .sort((a, b) => parseDate(a.date) - parseDate(b.date))
  }, [timelineData])

  const chartEvents = useMemo(() => {
    return events
  }, [events])

  const calendarDate = useMemo(() => {
    const base = new Date()
    return new Date(base.getFullYear(), base.getMonth() + monthOffset, 1)
  }, [monthOffset])

  const calendarCells = useMemo(() => {
    const markers = timelineData?.calendar_markers || []
    const year = calendarDate.getFullYear()
    const month = calendarDate.getMonth()
    const firstDayIndex = new Date(year, month, 1).getDay()
    const startDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1
    const totalDays = new Date(year, month + 1, 0).getDate()
    const prevMonthTotalDays = new Date(year, month, 0).getDate()
    const cells = []

    for (let i = startDay - 1; i >= 0; i--) {
      cells.push({ dayNum: prevMonthTotalDays - i, isCurrentMonth: false, date: null, markers: [] })
    }

    for (let day = 1; day <= totalDays; day++) {
      const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const dayMarkers = markers.filter(marker => String(marker.date).slice(0, 10) === isoDate)
      cells.push({
        dayNum: day,
        isCurrentMonth: true,
        date: isoDate,
        isToday: isoDate === new Date().toISOString().slice(0, 10),
        markers: dayMarkers,
        eventCount: dayMarkers.length,
      })
    }

    while (cells.length < 42) {
      cells.push({ dayNum: cells.length - startDay - totalDays + 1, isCurrentMonth: false, date: null, markers: [] })
    }

    return cells
  }, [calendarDate, timelineData])

  const achieved = timelineData?.achieved_milestones || []
  const check = timelineData?.check
  const monthTitle = calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-[#131b2e]">Project Timeline</h2>
          <p className="text-base text-[#464555] mt-1">{timelineData?.project?.name || project?.name || 'Current project'} timeline, task dates, and milestone record.</p>
        </div>
        <button onClick={handleRefreshTimeline} disabled={loading || cooldownRemaining > 0 || dailyRemaining === 0} className="bg-[#3525cd] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
          <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'sync'}</span>
          {loading ? 'Refreshing...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Refresh Timeline')}
        </button>
      </div>

      <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 overflow-hidden">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h3 className="text-2xl font-semibold text-[#131b2e]">Flow Timeline Chart</h3>
            <p className="text-sm text-[#515f74] mt-1">Generated from project dates, task due dates, and timeline milestones.</p>
          </div>
          {check && (
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${check.is_behind ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#e6f8ee] text-[#0f7a4b]'}`}>
              {check.is_behind ? 'Behind expected pace' : 'On track'}
            </span>
          )}
        </div>

        {chartEvents.length > 0 ? (
          <div className="overflow-x-auto pb-2">
            <div className="relative flex min-w-max items-start px-3 pt-2">
              <div className="absolute left-3 right-3 top-[30px] h-0.5 bg-[#c7c4d8]" />
              {chartEvents.map((event, index) => (
                <div key={`${event.id}-${index}`} className="relative z-10 flex w-52 shrink-0 flex-col items-center">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-full border-2 bg-white shadow-sm ${markerStyle(event.type, event.status)}`}>
                    <span className="material-symbols-outlined text-lg">{event.type === 'deadline' ? 'flag' : event.type === 'milestone' ? 'timeline' : event.status === 'done' ? 'task_alt' : 'event'}</span>
                  </div>
                  <div className="mt-4 w-44 rounded-lg border border-[#eaedff] bg-[#faf8ff] p-3 text-center">
                    <p className="text-[11px] font-bold uppercase text-[#515f74]">{formatDate(event.date)}</p>
                    <h4 className="mt-1 truncate text-sm font-semibold text-[#131b2e]" title={event.title}>{event.title}</h4>
                    <p className="mt-1 truncate text-xs text-[#515f74]" title={event.assignee || event.description || event.type}>{event.assignee || event.description || event.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-6 text-sm text-[#515f74]">
            Add task due dates to generate the project flow timeline.
          </div>
        )}
      </section>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left side: 3/4 width - Calendar */}
        <section className="flex-1 bg-white rounded-xl border border-[#c7c4d8] shadow-sm overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-[#c7c4d8] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-2xl font-semibold text-[#131b2e]">{monthTitle}</h3>
              <p className="text-sm text-[#515f74] mt-1">Calendar markers update from the timeline agent every 12 hours.</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[#c7c4d8] bg-[#faf8ff] p-1">
              <button onClick={() => setMonthOffset(prev => prev - 1)} className="p-2 hover:bg-[#f2f3ff] rounded-md transition-colors" aria-label="Previous month"><span className="material-symbols-outlined">chevron_left</span></button>
              <button onClick={() => setMonthOffset(0)} className="px-4 py-2 text-sm font-semibold hover:bg-[#f2f3ff] rounded-md transition-colors text-[#131b2e]">Today</button>
              <button onClick={() => setMonthOffset(prev => prev + 1)} className="p-2 hover:bg-[#f2f3ff] rounded-md transition-colors" aria-label="Next month"><span className="material-symbols-outlined">chevron_right</span></button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#c7c4d8] bg-[#f2f3ff]">
            {DAY_LABELS.map(day => (
              <div key={day} className="py-3 text-center text-sm font-bold text-[#515f74]">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 auto-rows-[132px] bg-[#faf8ff]">
            {calendarCells.map((cell, index) => (
              <div key={index} className={`border-r border-b border-[#c7c4d8] p-2 text-sm relative ${cell.isCurrentMonth ? 'text-[#131b2e]' : 'text-[#515f74]/40'} ${cell.isToday ? 'bg-[#eaedff]/60 font-bold' : ''}`}>
                <div className="flex items-center justify-between">
                  <span className={cell.isToday ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#3525cd] text-white' : ''}>{cell.dayNum}</span>
                  {cell.eventCount > 0 && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3525cd] text-[10px] font-bold text-white">
                      {cell.eventCount}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex max-h-[92px] flex-col gap-1 overflow-y-auto">
                  {cell.markers.map((marker, markerIndex) => (
                    <div key={`${marker.id}-${markerIndex}`} className={`truncate rounded border-l-2 px-1.5 py-0.5 text-[10px] font-semibold ${markerStyle(marker.type, marker.status)}`} title={marker.title}>
                      {marker.title}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right side: 1/4 width - Milestones Archive */}
        <aside className="w-full lg:w-80 flex-shrink-0 space-y-6">
          <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6">
            <div className="mb-4">
              <h3 className="text-2xl font-semibold text-[#131b2e]">Milestones Achieved</h3>
              <p className="text-sm text-[#515f74] mt-1">A record of what has already happened, generated by the summariser flow.</p>
            </div>
            <div className="space-y-3">
              {achieved.length > 0 ? achieved.map((item, index) => (
                <div key={`${item.title}-${index}`} className="rounded-lg border border-[#eaedff] bg-[#faf8ff] p-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <h4 className="text-sm font-semibold text-[#131b2e]">{item.title}</h4>
                    <time className="text-xs font-bold text-[#515f74]">{formatDate(item.date, { month: 'short', day: 'numeric', year: 'numeric' })}</time>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[#464555]">{item.summary}</p>
                </div>
              )) : (
                <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#515f74]">
                  No achieved milestones have been recorded yet.
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
