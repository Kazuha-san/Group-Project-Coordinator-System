import { useMemo } from 'react'
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import GithubPanel from './GithubPanel.jsx'
import ConflictWorkspace from '../conflicts/ConflictWorkspace.jsx'

function ProgressRing({ value, label, color = '#38bdf8' }) {
  return (
    <div className="h-36 w-36">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="82%" outerRadius="100%" data={[{ value }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={999} fill={color} background={{ fill: 'rgba(148,163,184,0.12)' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="-mt-36 flex h-36 w-36 flex-col items-center justify-center text-center">
        <span className="text-3xl font-semibold text-slate-50">{value}%</span>
        <span className="text-[11px] uppercase tracking-[0.24em] text-slate-400">{label}</span>
      </div>
    </div>
  )
}

export default function LocalProgressView({
  project,
  members,
  projectId,
  currentUserId,
  isLeader,
  initialConflictId,
  tasks,
  projectProgress,
  memberStats,
  deadlineHealth,
  githubSnapshot,
  activitySeries,
  heatmap,
  onRefresh,
}) {
  const currentMember = memberStats.find((entry) => entry.user.id === currentUserId) || memberStats[0] || null
  const teamScores = memberStats.map((entry) => ({
    name: entry.user.name,
    score: entry.combinedScore,
    highlighted: entry.user.id === currentUserId,
  }))

  const todoTasks = (tasks || []).filter((task) => task.assigned_to === currentUserId && task.status === 'todo')
  const inProgressTasks = (tasks || []).filter((task) => task.assigned_to === currentUserId && task.status === 'in_progress')

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(251,191,36,0.12),_transparent_30%),linear-gradient(180deg,_#020617_0%,_#111827_100%)]">
      <header className="border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Local view</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-slate-50">{project?.name || 'The project'}</h1>
              <p className="mt-1 text-sm text-slate-400">Your progress is highlighted first, with team context below.</p>
            </div>
            <button
              type="button"
              onClick={() => onRefresh()}
              className="rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm font-medium text-amber-100 transition-colors hover:bg-amber-400/20"
            >
              Refresh data
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <section className="grid gap-6 lg:grid-cols-[0.85fr,1.15fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/10">
            <div className="flex flex-col items-center text-center">
              <ProgressRing value={currentMember?.combinedScore || 0} label="Your score" color="#f59e0b" />
              <div className="mt-4 space-y-1">
                <h2 className="text-xl font-semibold text-slate-50">{currentMember?.user.name || 'You'}</h2>
                <p className="text-sm text-slate-500">{currentMember?.user.github_username || 'No GitHub username linked'}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-500">Tasks</div>
                <div className="mt-1 text-2xl font-semibold text-slate-50">{currentMember?.taskProgress.percentage || 0}%</div>
              </div>
              <div className="rounded-2xl bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-500">Commits</div>
                <div className="mt-1 text-2xl font-semibold text-slate-50">{currentMember?.githubScore.commits || 0}</div>
              </div>
              <div className="rounded-2xl bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-500">Combined</div>
                <div className="mt-1 text-2xl font-semibold text-slate-50">{currentMember?.combinedScore || 0}%</div>
              </div>
            </div>

            <div className={`mt-6 rounded-2xl border p-4 ${deadlineHealth.isAtRisk ? 'border-rose-500/30 bg-rose-950/20' : 'border-slate-800 bg-slate-950/60'}`}>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Deadline health</span>
                <span className={deadlineHealth.isAtRisk ? 'text-rose-300' : 'text-emerald-300'}>
                  {deadlineHealth.daysRemaining} days left
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full rounded-full ${deadlineHealth.isAtRisk ? 'bg-gradient-to-r from-rose-500 to-amber-400' : 'bg-gradient-to-r from-sky-500 to-emerald-400'}`} style={{ width: `${projectProgress}%` }} />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/10">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">Your open work</h2>
                <p className="text-sm text-slate-500">Only todo and in-progress tasks assigned to you.</p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
                {todoTasks.length + inProgressTasks.length} open
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <h3 className="text-sm font-semibold text-slate-100">To do</h3>
                <div className="mt-3 space-y-3">
                  {todoTasks.length > 0 ? todoTasks.map((task) => (
                    <div key={task.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                      <p className="text-sm font-medium text-slate-100">{task.title}</p>
                      <p className="mt-1 text-xs text-slate-500">Due {task.due_date || 'soon'}</p>
                    </div>
                  )) : (
                    <p className="rounded-xl border border-dashed border-slate-800 px-3 py-5 text-center text-xs text-slate-500">No todo tasks assigned.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <h3 className="text-sm font-semibold text-slate-100">In progress</h3>
                <div className="mt-3 space-y-3">
                  {inProgressTasks.length > 0 ? inProgressTasks.map((task) => (
                    <div key={task.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                      <p className="text-sm font-medium text-slate-100">{task.title}</p>
                      <p className="mt-1 text-xs text-slate-500">Due {task.due_date || 'soon'}</p>
                    </div>
                  )) : (
                    <p className="rounded-xl border border-dashed border-slate-800 px-3 py-5 text-center text-xs text-slate-500">No in-progress tasks assigned.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr,0.9fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/10">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-slate-50">Team comparison</h2>
              <p className="text-sm text-slate-500">Your combined score is highlighted against the team.</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teamScores} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke="rgba(100,116,139,0.15)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(51,65,85,0.8)', borderRadius: 12, color: '#e2e8f0' }} />
                  <Bar dataKey="score" radius={[10, 10, 0, 0]}>
                    {teamScores.map((entry) => (
                      <Cell key={entry.name} fill={entry.highlighted ? '#f59e0b' : '#38bdf8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <GithubPanel projectId={project?.id} githubSnapshot={githubSnapshot} heatmap={heatmap} onRefresh={onRefresh} />
        </section>

        <ConflictWorkspace
          projectId={projectId}
          projectName={project?.name}
          currentUserId={currentUserId}
          isLeader={isLeader}
          members={members}
          tasks={tasks}
          initialConflictId={initialConflictId}
        />
      </main>
    </div>
  )
}