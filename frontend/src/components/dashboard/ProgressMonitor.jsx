import { useMemo } from 'react'
import {
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

function ProgressRing({ value, label, size = 96, color = '#4648d4' }) {
  return (
    <div style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="82%" outerRadius="100%" data={[{ value }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={999} fill={color} background={{ fill: 'rgba(70,74,212,0.08)' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="flex flex-col items-center justify-center text-center" style={{ marginTop: -size, height: size, width: size }}>
        <span className="text-lg font-semibold text-on-surface">{value}%</span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-outline">{label}</span>
      </div>
    </div>
  )
}

function HealthBadge({ deadlineHealth, projectProgress }) {
  const daysRemaining = deadlineHealth?.daysRemaining ?? 0
  const isAtRisk = deadlineHealth?.isAtRisk

  if (daysRemaining < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-error text-on-error px-3 py-1 text-xs font-bold uppercase tracking-wide">
        ⚠ Overdue
      </span>
    )
  }
  if (isAtRisk) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed px-3 py-1 text-xs font-bold uppercase tracking-wide">
        ⏰ At Risk
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 text-secondary px-3 py-1 text-xs font-bold uppercase tracking-wide">
      ✓ On Track
    </span>
  )
}

export default function ProgressMonitor({
  projectProgress,
  memberStats,
  deadlineHealth,
  tasks,
}) {
  // Build weekly task completion data for chart
  const weeklyData = useMemo(() => {
    const taskList = tasks || []
    const counts = new Map()
    for (const task of taskList) {
      if (task.status !== 'done' && task.status !== 'completed') continue
      const key = (task.created_at || task.due_date || '').slice(0, 10)
      if (!key) continue
      counts.set(key, (counts.get(key) || 0) + 1)
    }

    const days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const key = date.toISOString().slice(0, 10)
      days.push({
        day: key.slice(5),
        completed: counts.get(key) || 0,
      })
    }
    return days
  }, [tasks])

  const taskList = tasks || []
  const totalTasks = taskList.length
  const doneTasks = taskList.filter((t) => t.status === 'done' || t.status === 'completed').length
  const inProgressTasks = taskList.filter((t) => t.status === 'in_progress').length
  const todoTasks = taskList.filter((t) => t.status === 'todo').length

  return (
    <div className="space-y-6">
      {/* Header row: overall progress + deadline health */}
      <section className={`rounded-xl p-6 soft-shadow border ${deadlineHealth?.isAtRisk ? 'border-error bg-error-container/30' : 'border-surface-container bg-surface-container-lowest'}`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <HealthBadge deadlineHealth={deadlineHealth} projectProgress={projectProgress} />
              <span className="rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 text-xs font-semibold text-on-surface-variant">
                {deadlineHealth?.daysRemaining ?? 0} days remaining
              </span>
            </div>
            <h2 className="font-headline-xl text-[28px] text-on-surface">{projectProgress}% complete</h2>
            <div className="flex items-center gap-4 text-xs text-on-surface-variant font-medium">
              <span>{doneTasks} done</span>
              <span>·</span>
              <span>{inProgressTasks} in progress</span>
              <span>·</span>
              <span>{todoTasks} to do</span>
            </div>
            <div className="w-full max-w-3xl pt-2">
              <div className="h-3 overflow-hidden rounded-full bg-surface-container">
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${deadlineHealth?.isAtRisk ? 'from-error to-orange-400' : 'from-primary to-secondary'}`}
                  style={{ width: `${projectProgress}%` }}
                />
              </div>
            </div>
          </div>
          <ProgressRing value={projectProgress} label="Project" color={deadlineHealth?.isAtRisk ? '#ba1a1a' : '#4648d4'} />
        </div>
      </section>

      {/* Per-member cards */}
      <section>
        <h2 className="font-headline-lg text-on-surface mb-1">Member Progress</h2>
        <p className="text-body-md text-on-surface-variant mb-4">Individual task completion and contribution stats.</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(memberStats || []).map((entry) => {
            const memberTasks = (tasks || []).filter((t) => t.assigned_to === entry.user.id)
            const memberDone = memberTasks.filter((t) => t.status === 'done' || t.status === 'completed').length
            const memberInProgress = memberTasks.filter((t) => t.status === 'in_progress').length
            const memberTodo = memberTasks.filter((t) => t.status === 'todo').length

            return (
              <article key={entry.user.id} className="rounded-xl border border-surface-container bg-surface-container-lowest p-5 soft-shadow">
                <div className="flex items-center gap-3 mb-4">
                  <img
                    src={entry.user.avatar_url || `https://api.dicebear.com/9.x/thumbs/svg?seed=${entry.user.name}`}
                    alt={entry.user.name}
                    className="h-10 w-10 rounded-lg border border-outline-variant object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-on-surface truncate">{entry.user.name}</h3>
                    {entry.user.role && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">{entry.user.role}</span>
                    )}
                  </div>
                  {entry.inactive && (
                    <span className="rounded-full bg-tertiary-fixed text-on-tertiary-fixed px-2 py-0.5 text-[10px] font-semibold uppercase">Inactive</span>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <ProgressRing value={entry.taskProgress.percentage} label="Tasks" size={80} />
                  <div className="flex-1 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-secondary/10 px-3 py-2 border border-secondary/20">
                      <span className="text-secondary font-semibold">Done</span>
                      <span className="font-bold text-on-surface">{memberDone}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2 border border-primary/20">
                      <span className="text-primary font-semibold">In Progress</span>
                      <span className="font-bold text-on-surface">{memberInProgress}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-surface-container px-3 py-2 border border-surface-container-high">
                      <span className="text-outline font-semibold">To Do</span>
                      <span className="font-bold text-on-surface">{memberTodo}</span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Completion chart */}
      <section className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
        <h2 className="font-headline-lg text-on-surface mb-1">Task Completion Trend</h2>
        <p className="text-body-md text-on-surface-variant mb-4">Tasks completed per day over the last 7 days.</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData}>
              <CartesianGrid stroke="rgba(118,117,134,0.1)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #eceef0', borderRadius: 8, color: '#191c1e' }} />
              <Bar dataKey="completed" fill="#4648d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
