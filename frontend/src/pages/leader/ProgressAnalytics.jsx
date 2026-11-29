import { useMemo } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

function groupByWeek(items, getDate) {
  const map = {}
  for (const item of items) {
    const date = getDate(item)
    if (!date || isNaN(date)) continue
    const monday = new Date(date)
    monday.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    monday.setHours(0, 0, 0, 0)
    const key = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    if (!map[key]) map[key] = { week: key, timestamp: monday.getTime(), items: [] }
    map[key].items.push(item)
  }
  return Object.values(map).sort((a, b) => a.timestamp - b.timestamp)
}

function resolveCompletionDate(task) {
  const created = task.created_at ? new Date(task.created_at) : null
  const updated = task.updated_at ? new Date(task.updated_at) : null
  const due = task.due_date ? new Date(task.due_date) : null

  if (updated && created && updated - created > 60000) return updated
  if (due && !isNaN(due)) return due
  return created
}

function buildLeadTimeData(doneTasks) {
  const validTasks = doneTasks.filter(task => task.created_at)
  return groupByWeek(validTasks, task => new Date(task.created_at)).map(({ week, items }) => {
    const averageHours = items.reduce((sum, task) => {
      const completedAt = resolveCompletionDate(task)
      const createdAt = new Date(task.created_at)
      return sum + (completedAt ? Math.max(0, completedAt - createdAt) : 0)
    }, 0) / items.length / 3600000

    return { week, averageHours: Math.round(averageHours * 10) / 10, count: items.length }
  })
}

function buildCompletionTrendData(doneTasks) {
  const validTasks = doneTasks.filter(task => task.created_at)
  return groupByWeek(validTasks, resolveCompletionDate)
    .map(({ week, items }) => ({ week, completed: items.length }))
}

function ChartTooltip({ active, payload, label, formatter, unit }) {
  if (!active || !payload?.length) return null
  const value = payload[0]?.value
  const display = formatter ? formatter(value) : `${value}${unit || ''}`
  return (
    <div className="bg-white border border-[#e5e7eb] rounded-lg shadow-md px-3 py-2 text-xs">
      <p className="text-[#6b7280] mb-1">{label}</p>
      <p className="font-semibold text-[#131b2e]">{display}</p>
    </div>
  )
}

function EmptyChart({ message }) {
  return (
    <div className="flex flex-col items-center justify-center h-40 gap-2">
      <span className="material-symbols-outlined text-[#c7c4d8] text-4xl">bar_chart</span>
      <p className="text-sm text-[#9ca3af]">{message}</p>
    </div>
  )
}

function LeadTimeChart({ data, taskCount }) {
  if (!data.length) {
    return <EmptyChart message={taskCount > 0 ? 'Tasks found but missing date fields' : 'Complete tasks to see lead time data'} />
  }

  const formatHours = hours => hours < 24 ? `${hours}h avg` : `${(hours / 24).toFixed(1)}d avg`
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="10%" stopColor="#4f46e5" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f4" />
        <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={{ stroke: '#e9e9f0' }} interval="preserveStartEnd" />
        <YAxis
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          tickLine={false}
          axisLine={false}
          tickFormatter={value => value < 24 ? `${value}h` : `${(value / 24).toFixed(0)}d`}
        />
        <Tooltip
          content={({ active, payload, label }) => (
            <ChartTooltip active={active} payload={payload} label={label} formatter={formatHours} />
          )}
        />
        <Area
          type="monotone"
          dataKey="averageHours"
          stroke="#4f46e5"
          strokeWidth={2}
          fill="url(#leadFill)"
          dot={{ r: 3, fill: '#4f46e5', strokeWidth: 0 }}
          activeDot={{ r: 5, fill: '#4f46e5' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

function CompletionTrendChart({ data, taskCount }) {
  if (!data.length) {
    return <EmptyChart message={taskCount > 0 ? 'Tasks found but missing date fields' : 'Complete tasks to see completion trends'} />
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f4" />
        <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={{ stroke: '#e9e9f0' }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          content={({ active, payload, label }) => (
            <ChartTooltip
              active={active}
              payload={payload}
              label={label}
              unit={payload?.[0]?.value === 1 ? ' task' : ' tasks'}
            />
          )}
        />
        <Bar dataKey="completed" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function WorkItemCharts({ kanbanColumns = [] }) {
  const doneTasks = useMemo(
    () => kanbanColumns.find(column => column.id === 'done')?.tasks || [],
    [kanbanColumns]
  )
  const leadTimeData = useMemo(() => buildLeadTimeData(doneTasks), [doneTasks])
  const completionData = useMemo(() => buildCompletionTrendData(doneTasks), [doneTasks])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#131b2e]">Work Item Lead Time</h3>
          <p className="text-xs text-[#9ca3af] mt-0.5">Average time from task creation to completion, by week</p>
        </div>
        <LeadTimeChart data={leadTimeData} taskCount={doneTasks.length} />
        {leadTimeData.length > 0 && (
          <p className="text-[10px] text-[#c4c4d0] mt-2 text-right">Grouped by task creation week</p>
        )}
      </div>

      <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#131b2e]">Work Item Completion Trend</h3>
          <p className="text-xs text-[#9ca3af] mt-0.5">Tasks marked done per week over the project timeline</p>
        </div>
        <CompletionTrendChart data={completionData} taskCount={doneTasks.length} />
        {completionData.length > 0 && (
          <p className="text-[10px] text-[#c4c4d0] mt-2 text-right">Grouped by completion week</p>
        )}
      </div>
    </div>
  )
}

export function ConflictPulse({ conflicts = [] }) {
  if (!conflicts.length) {
    return (
      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-6 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#059669] rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white">check_circle</span>
        </div>
        <div>
          <h4 className="text-base font-semibold text-[#059669]">No Active Conflicts</h4>
          <p className="text-sm text-[#065f46]">All team conflicts have been resolved.</p>
        </div>
      </div>
    )
  }

  const open = conflicts.filter(conflict => conflict.status === 'open').length
  const discussing = conflicts.filter(conflict => conflict.status === 'in_discussion').length
  const resolved = conflicts.filter(conflict => conflict.status === 'resolved').length

  return (
    <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 space-y-4">
      <h3 className="text-base font-semibold text-[#131b2e]">Conflict Pulse</h3>
      <div className="flex flex-wrap gap-2">
        <div className="inline-flex items-center gap-1 bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#ba1a1a]">{open}</span>
          <span className="text-xs text-[#6b7280] ml-1">open</span>
        </div>
        <div className="inline-flex items-center gap-1 bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#92400e]">{discussing}</span>
          <span className="text-xs text-[#6b7280] ml-1">discussing</span>
        </div>
        <div className="inline-flex items-center gap-1 bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg px-3 py-1.5">
          <span className="font-semibold leading-none text-[#059669]">{resolved}</span>
          <span className="text-xs text-[#6b7280] ml-1">resolved</span>
        </div>
      </div>
      <div className="space-y-2 max-h-[280px] overflow-y-auto">
        {conflicts.filter(conflict => conflict.status === 'open').slice(0, 5).map((conflict, index) => (
          <div key={conflict.id || index} className="bg-[#f9fafb] rounded-lg p-3 border border-[#e9e9f0]">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">
                {conflict.type === 'task_conflict' ? 'Task Conflict' : 'Member Conflict'}
              </span>
              <span className={`text-xs font-medium ${conflict.severity === 'critical' || conflict.severity === 'serious' ? 'text-[#ba1a1a]' : 'text-[#6b7280]'}`}>
                {conflict.severity === 'critical' || conflict.severity === 'serious' ? 'Serious' : 'Minor'}
              </span>
            </div>
            <p className="text-sm text-[#131b2e] mb-1 truncate">{conflict.desc}</p>
            <p className="text-xs text-[#6b7280]">Raised by {conflict.person1?.name || conflict.raised_by}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
