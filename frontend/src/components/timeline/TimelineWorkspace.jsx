import { useCallback, useMemo, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { isCoolingDown, setCooldown, timeRemaining, formatCooldown } from '@/lib/cooldown'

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

// ─── Fallback Timeline Builder ─────────────────────────────────────────────────

function buildFallbackTimeline(project, upcomingDeadlines) {
  if (!project) return null
  const today = new Date().toISOString().slice(0, 10)
  const events = []
  if (project.created_at) {
    events.push({
      id: 'project-start',
      date: project.created_at.slice(0, 10),
      type: 'project',
      title: 'Project Started',
      description: `${project.name || 'Project'} workspace was created.`,
      status: 'done',
    })
  }
  if (upcomingDeadlines) {
    upcomingDeadlines.forEach((task) => {
      if (task.due_date) {
        events.push({
          id: task.id,
          date: task.due_date.slice(0, 10),
          type: 'task',
          title: task.title || 'Task due',
          description: task.description || '',
          status: task.status === 'done' ? 'done' : task.status === 'in_review' ? 'in_review' : task.status === 'in_progress' ? 'in_progress' : 'upcoming',
          assignee: task.assignee || 'Unassigned',
        })
      }
    })
  }
  if (project.deadline) {
    events.push({
      id: 'project-deadline',
      date: project.deadline.slice(0, 10),
      type: 'deadline',
      title: 'Project Deadline',
      description: `Final deadline for ${project.name || 'this project'}.`,
      status: project.deadline < today ? 'overdue' : 'upcoming',
    })
  }
  events.sort((a, b) => parseDate(a.date) - parseDate(b.date))
  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      created_at: project.created_at,
      deadline: project.deadline,
    },
    generated_at: new Date().toISOString() + 'Z',
    refresh_interval_hours: 12,
    timeline_events: events,
    calendar_markers: events.map(e => ({
      id: e.id,
      date: e.date,
      title: e.title,
      type: e.type,
      status: e.status,
      assignee: e.assignee,
    })),
    achieved_milestones: [],
    check: {
      is_behind: false,
    },
  }
}

// ─── Calendar Marker Chip Styles ───────────────────────────────────────────────

function markerChipStyle(type, status) {
  if (status === 'overdue') return 'bg-[#ffdad6] text-[#93000a]'
  if (status === 'done') return 'bg-[#e9f9f0] text-[#0f7a4b]'
  if (type === 'deadline') return 'bg-[#fff3e8] text-[#7b2f00]'
  if (type === 'milestone') return 'bg-[#e8f5ff] text-[#0369a1]'
  return 'bg-[#eaedff] text-[#3525cd]'
}

function markerDotColor(type, status) {
  if (status === 'overdue') return '#dc2626'
  if (status === 'done') return '#16a34a'
  if (type === 'deadline') return '#d97706'
  if (type === 'milestone') return '#0284c7'
  return '#4f46e5'
}

export default function TimelineWorkspace() {
  const { projectId } = useParams()
  const { user, getProjectById, upcomingDeadlines, insightsBundle, insightsLoading, insightsError, fetchInsightsBundle } = useApp()
  const { showToast } = useToast()
  const project = getProjectById(projectId)
  const [monthOffset, setMonthOffset] = useState(0)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const [expandedDay, setExpandedDay] = useState(null)

  // Derive timelineData from insightsBundle.timeline (same shape as old getDeadline response)
  const timelineData = insightsBundle?.timeline || null

  // Only show full loading if bundle is null AND loading is true; otherwise render last-known data
  const loading = insightsBundle === null && insightsLoading

  // Check if timeline data is unavailable (bundled with error shape)
  const timelineUnavailable = timelineData?.status === 'unavailable' || timelineData?.error

  useEffect(() => {
    if (!projectId) return;
    const updateCooldown = () => {
      const newVal = timeRemaining('summary', projectId, user?.id);
      setCooldownRemaining(prev => (prev !== newVal ? newVal : prev));
    };
    updateCooldown();
    const interval = window.setInterval(updateCooldown, 5000); // update every 5 seconds
    return () => window.clearInterval(interval);
  }, [projectId, user?.id]);

  useEffect(() => {
    if (!projectId) return
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000
    const lastKey = `timeline_last_fetch_${projectId}`
    const lastFetch = localStorage.getItem(lastKey)
    const shouldAutoRefresh = !lastFetch || (Date.now() - parseInt(lastFetch, 10)) >= TWENTY_FOUR_HOURS
    if (shouldAutoRefresh) {
      fetchInsightsBundle(projectId, false).catch(() => {})
      localStorage.setItem(lastKey, Date.now().toString())
    }
  }, [projectId, fetchInsightsBundle])

  const handleRefreshTimeline = async () => {
    if (!projectId) return
    await fetchInsightsBundle(projectId, true)
    setCooldown('summary', projectId, user?.id)
    setCooldownRemaining(timeRemaining('summary', projectId, user?.id))
    localStorage.setItem(`timeline_last_fetch_${projectId}`, Date.now().toString())
    showToast('Refreshing timeline insights...', 'success')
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

  // Render loading state only on initial load; otherwise show last-known data or fallback
  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-bold text-[#131b2e]">Project Timeline</h2>
            <p className="text-base text-[#515f74] mt-1">Generating timeline insights...</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg animate-spin">progress_activity</span>
            <span className="text-sm font-semibold text-[#515f74]">Loading...</span>
          </div>
        </div>

        <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 overflow-hidden">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h3 className="text-2xl font-semibold text-[#131b2e]">Flow Timeline Chart</h3>
              <p className="text-sm text-[#515f74] mt-1">Generated from project dates, task due dates, and timeline milestones.</p>
            </div>
          </div>

          <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-6 text-sm text-[#515f74]">
            Add task due dates to generate the project flow timeline.
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section className="flex-1 bg-white rounded-xl border border-[#c7c4d8] shadow-sm overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-[#e2e7ff] p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-2xl font-semibold text-[#131b2e]">Loading Calendar...</h3>
                <p className="text-sm text-[#515f74] mt-1">Calendar markers update from the timeline agent every 12 hours.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    )
  }

  // Fallback: if bundle was explicitly marked unavailable, use local fallback
  if (timelineUnavailable) {
    const fallback = buildFallbackTimeline(project, upcomingDeadlines)
    if (fallback) {
      // Use fallback without triggering a re-render loop
      return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-[#131b2e]">Project Timeline</h2>
              <p className="text-base text-[#515f74] mt-1">{project?.name || 'Current project'} timeline, task dates, and milestone record.</p>
            </div>
          </div>

          <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 overflow-hidden">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-8">
              <div>
                <h3 className="text-2xl font-semibold text-[#131b2e]">Flow Timeline Chart</h3>
                <p className="text-sm text-[#515f74] mt-1">Generated from project dates, task due dates, and timeline milestones.</p>
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-6 text-sm text-[#515f74]">
              Add task due dates to generate the project flow timeline.
            </div>
          </section>

          <div className="flex flex-col gap-6">
            <section className="flex-1 bg-white rounded-xl border border-[#c7c4d8] shadow-sm overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-[#e2e7ff] p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-[#131b2e]">{monthTitle}</h3>
                  <p className="text-sm text-[#515f74] mt-1">Calendar markers update from the timeline agent every 12 hours.</p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[#c7c4d8] bg-[#f2f3ff] p-1">
                  <button onClick={() => setMonthOffset(prev => prev - 1)} className="p-2 hover:bg-[#eaedff] rounded-md transition-colors" aria-label="Previous month"><span className="material-symbols-outlined text-sm">chevron_left</span></button>
                  <span className="px-4 py-2 text-sm font-semibold text-[#131b2e]">{monthTitle}</span>
                  <button onClick={() => setMonthOffset(prev => prev + 1)} className="p-2 hover:bg-[#eaedff] rounded-md transition-colors" aria-label="Next month"><span className="material-symbols-outlined text-sm">chevron_right</span></button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-[#131b2e]">Project Timeline</h2>
          <p className="text-base text-[#515f74] mt-1">{timelineData?.project?.name || project?.name || 'Current project'} timeline, task dates, and milestone record.</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <button onClick={handleRefreshTimeline} disabled={loading || cooldownRemaining > 0} className="bg-[#3525cd] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'sync'}</span>
            {loading ? 'Refreshing...' : (cooldownRemaining > 0 ? formatCooldown(cooldownRemaining) : 'Refresh')}
          </button>
          <div className="text-[10px] text-[#9ca3af]">Only press during errors or failed loads</div>
        </div>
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
          <div className="overflow-x-auto pb-4">
            <div className="relative flex min-w-max items-start px-3 pt-2">
              <div className="absolute left-3 right-3 top-[30px] h-0.5 bg-[#e2e7ff]" />
              {chartEvents.map((event, index) => (
                <div key={`${event.id}-${index}`} className="relative z-10 flex w-56 shrink-0 flex-col items-center">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-full border-2 bg-white shadow-sm ${markerChipStyle(event.type, event.status)} border-[${markerDotColor(event.type, event.status)}]`}>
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

      <div className="flex flex-col gap-6">
        <section className="flex-1 bg-white rounded-xl border border-[#c7c4d8] shadow-sm overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-[#e2e7ff] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-2xl font-semibold text-[#131b2e]">{monthTitle}</h3>
              <p className="text-sm text-[#515f74] mt-1">Calendar markers update from the timeline agent every 12 hours.</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[#c7c4d8] bg-[#f2f3ff] p-1">
              <button onClick={() => setMonthOffset(prev => prev - 1)} className="p-2 hover:bg-[#eaedff] rounded-md transition-colors" aria-label="Previous month"><span className="material-symbols-outlined text-sm">chevron_left</span></button>
              <span className="px-4 py-2 text-sm font-semibold text-[#131b2e]">{monthTitle}</span>
              <button onClick={() => setMonthOffset(prev => prev + 1)} className="p-2 hover:bg-[#eaedff] rounded-md transition-colors" aria-label="Next month"><span className="material-symbols-outlined text-sm">chevron_right</span></button>
            </div>
          </div>

          {/* Day Labels */}
          <div className="grid grid-cols-7 border-b border-[#e2e7ff] bg-[#faf8ff]">
            {DAY_LABELS.map(day => (
              <div key={day} className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#777587]">{day}</div>
            ))}
          </div>
          
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 auto-rows-[100px] bg-[#fcfcff]">
            {calendarCells.map((cell, index) => {
              const isExpanded = expandedDay === cell.date
              const displayedMarkers = isExpanded ? cell.markers : cell.markers.slice(0, 2)
              const remainingCount = cell.markers.length - displayedMarkers.length
              
              return (
                <div key={index} className={`border-r border-b border-[#e2e7ff] p-2.5 text-sm relative min-h-[100px] overflow-hidden ${cell.isCurrentMonth ? 'text-[#131b2e]' : 'text-[#777587] opacity-40'} ${cell.isToday ? 'bg-[#eaedff]/40' : ''}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-sm font-medium ${cell.isToday ? 'bg-[#3525cd] text-white' : 'text-[#131b2e]'}`}>
                      {cell.dayNum}
                    </span>
                    {cell.eventCount > 0 && (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3525cd] text-[10px] font-bold text-white">
                        {cell.eventCount}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {displayedMarkers.map((marker, markerIndex) => (
                      <div key={`${marker.id}-${markerIndex}`} className={`flex items-center gap-1.5 px-2 py-1 rounded border ${markerChipStyle(marker.type, marker.status)} max-w-full overflow-hidden`}>
                        <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: markerDotColor(marker.type, marker.status) }}></span>
                        <span className="truncate text-[11px] font-medium" title={marker.title}>{marker.title}</span>
                      </div>
                    ))}
                    {remainingCount > 0 && (
                      <button
                        onClick={() => setExpandedDay(isExpanded ? null : cell.date)}
                        className="text-[10px] text-[#777587] font-medium px-2 py-0.5 bg-[#f2f3ff] rounded cursor-pointer hover:bg-[#e8e9f8] transition-colors"
                      >
                        +{remainingCount} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 px-6 py-4 border-t border-[#e2e7ff] bg-[#f9fafb]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#4f46e5]"></span>
              <span className="text-xs text-[#515f74]">Task</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0284c7]"></span>
              <span className="text-xs text-[#515f74]">Milestone</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#d97706]"></span>
              <span className="text-xs text-[#515f74]">Deadline</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#dc2626]"></span>
              <span className="text-xs text-[#515f74]">Overdue</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#16a34a]"></span>
              <span className="text-xs text-[#515f74]">Done</span>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 w-full">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#131b2e]">Milestones Achieved</h3>
            <p className="text-xs text-[#515f74] mt-1">Generated by the summariser flow</p>
          </div>
          {achieved.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-4 px-1 scrollbar-hide">
              {achieved.map((item, index) => (
                <div key={`${item.title}-${index}`} className="flex-shrink-0 w-48 space-y-3">
                  <div className="h-24 rounded-lg border border-[#eaedff] bg-gradient-to-br from-[#faf8ff] to-[#f2f3ff] p-3 flex flex-col justify-between shadow-sm group hover:shadow-md transition-all hover:-translate-y-1">
                    <div>
                      <h4 className="text-[11px] font-semibold text-[#131b2e] leading-snug line-clamp-2">{item.title}</h4>
                      <time className="text-[10px] text-[#777587] mt-2 block">{formatDate(item.date, { month: 'short', day: 'numeric' })}</time>
                    </div>
                    <p className="text-[10px] text-[#464555] leading-relaxed line-clamp-2">{item.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-6 text-center">
              <p className="text-xs text-[#515f74]">No achieved milestones yet</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
