import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, AreaChart, Area } from 'recharts'
import GithubPanel from './GithubPanel.jsx'
import ConflictWorkspace from '../conflicts/ConflictWorkspace.jsx'

function ProgressRing({ value, label, color = '#38bdf8' }) {
  return (
    <div className="h-28 w-28">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="82%" outerRadius="100%" data={[{ value }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={999} fill={color} background={{ fill: 'rgba(148,163,184,0.12)' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="-mt-28 flex h-28 w-28 flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold text-slate-50">{value}%</span>
        <span className="text-[11px] uppercase tracking-[0.24em] text-slate-400">{label}</span>
      </div>
    </div>
  )
}

function activityTypeClass(type) {
  return type === 'commit' ? 'bg-sky-400' : 'bg-emerald-400'
}

export default function GlobalProgressView({
  project,
  members,
  projectId,
  tasks,
  projectProgress,
  memberStats,
  deadlineHealth,
  githubSnapshot,
  activityTimeline,
  activitySeries,
  heatmap,
  currentUserId,
  isLeader,
  initialConflictId,
  onRefresh,
}) {
  const overallAtRisk = deadlineHealth.isAtRisk

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_35%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)]">
      <header className="border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Global view</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-50">{project?.name || 'The project'}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">Team-wide progress, member contribution, and GitHub activity in one place.</p>
          </div>
          <button
            type="button"
            onClick={() => onRefresh()}
            className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-100 transition-colors hover:bg-cyan-400/20"
          >
            Refresh data
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <section className={`rounded-3xl border p-6 shadow-2xl ${overallAtRisk ? 'border-rose-500/30 bg-rose-950/30' : 'border-slate-800 bg-slate-900/80'}`}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1">{deadlineHealth.daysRemaining} days remaining</span>
                {overallAtRisk && <span className="rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-700">At risk</span>}
              </div>
              <h2 className="text-3xl font-semibold text-slate-50">{projectProgress}% complete</h2>
              <p className="max-w-2xl text-sm text-slate-400">Expected progress: {deadlineHealth.expectedProgress}% by the deadline.</p>
              <div className="w-full max-w-3xl">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                  <span>Overall progress</span>
                  <span>{projectProgress}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className={`h-full rounded-full bg-gradient-to-r ${overallAtRisk ? 'from-rose-500 via-amber-400 to-orange-400' : 'from-sky-500 via-cyan-400 to-emerald-400'}`} style={{ width: `${projectProgress}%` }} />
                </div>
              </div>
            </div>
            <ProgressRing value={projectProgress} label="Project" color={overallAtRisk ? '#fb7185' : '#22d3ee'} />
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-50">Member contribution</h2>
              <p className="text-sm text-slate-500">Task completion, GitHub activity, and combined score.</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {memberStats.map((entry) => (
              <article key={entry.user.id} className="flex h-full flex-col rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/10">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={entry.user.avatar_url || `https://api.dicebear.com/9.x/thumbs/svg?seed=${entry.user.name}`}
                      alt={entry.user.name}
                      className="h-12 w-12 rounded-2xl border border-slate-700 object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-50">{entry.user.name}</h3>
                        {entry.user.role && (
                          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                            {entry.user.role}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{entry.user.github_username || 'No GitHub username'}</p>
                    </div>
                  </div>
                  {entry.inactive && (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-5">
                  <ProgressRing value={entry.taskProgress.percentage} label="Tasks" color="#60a5fa" />
                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                        <span>Tasks done</span>
                        <span>{entry.taskProgress.completed}/{entry.taskProgress.total}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400" style={{ width: `${entry.taskProgress.percentage}%` }} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                      <div className="rounded-xl bg-slate-950/70 p-3">
                        <div>Commits</div>
                        <div className="mt-1 text-lg font-semibold text-slate-100">{entry.githubScore.commits}</div>
                      </div>
                      <div className="rounded-xl bg-slate-950/70 p-3">
                        <div>PRs merged</div>
                        <div className="mt-1 text-lg font-semibold text-slate-100">{entry.githubScore.prs_merged}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                    <span>Combined score</span>
                    <span>{entry.combinedScore}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400" style={{ width: `${entry.combinedScore}%` }} />
                  </div>
                </div>
              </article>
            ))}
          </div>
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

        <section className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/10">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">Activity timeline</h2>
                <p className="text-sm text-slate-500">Recent commits and task completions sorted by time.</p>
              </div>
            </div>

            <div className="relative space-y-4 pl-4">
              <div className="absolute left-2 top-2 bottom-2 w-px bg-slate-700" />
              {activityTimeline.length > 0 ? activityTimeline.map((event) => (
                <article key={event.id} className="relative rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <span className={`absolute -left-[18px] top-5 h-3 w-3 rounded-full border-2 border-slate-900 ${activityTypeClass(event.type)}`} />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-100">{event.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{event.type === 'commit' ? 'GitHub commit' : 'Task completion'}</p>
                    </div>
                    <span className="text-xs text-slate-500">{new Date(event.time).toLocaleString()}</span>
                  </div>
                </article>
              )) : (
                <div className="rounded-2xl border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-500">
                  No recent activity yet.
                </div>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-100">Weekly activity trend</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activitySeries}>
                    <CartesianGrid stroke="rgba(100,116,139,0.15)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(51,65,85,0.8)', borderRadius: 12, color: '#e2e8f0' }} />
                    <Area type="monotone" dataKey="total" stroke="#38bdf8" fill="rgba(56,189,248,0.16)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <GithubPanel projectId={project?.id} githubSnapshot={githubSnapshot} heatmap={heatmap} onRefresh={onRefresh} />
        </section>
      </main>
    </div>
  )
}