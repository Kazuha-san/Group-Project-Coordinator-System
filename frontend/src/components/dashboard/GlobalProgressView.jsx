import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, AreaChart, Area } from 'recharts'
import { useState } from 'react'
import GithubPanel from './GithubPanel.jsx'
import ConflictWorkspace from '../conflicts/ConflictWorkspace.jsx'
import KanbanBoard from '../tasks/KanbanBoard.jsx'
import TeamPanel from '../team/TeamPanel.jsx'

function ProgressRing({ value, label, color = '#4648d4' }) {
  return (
    <div className="h-28 w-28">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="82%" outerRadius="100%" data={[{ value }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={999} fill={color} background={{ fill: 'rgba(70,74,212,0.08)' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="-mt-28 flex h-28 w-28 flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold text-on-surface">{value}%</span>
        <span className="text-[11px] uppercase tracking-[0.24em] text-outline">{label}</span>
      </div>
    </div>
  )
}

function activityTypeClass(type) {
  return type === 'commit' ? 'bg-primary' : 'bg-secondary'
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
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Gradient Blobs for depth */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-20 blur-[100px] z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-20 blur-[100px] z-0"></div>

      <header className="fixed top-0 left-0 w-full h-[64px] flex items-center justify-between px-6 z-10 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3">
          <img
            alt="ProjectSync Logo"
            className="w-8 h-8 rounded-lg object-cover"
            src="https://lh3.googleusercontent.com/aida/ADBb0ujbFg2pyWBSzqTbd3kyIMbw-Na50v2UmWyQmXNO90zR7Hbsgj5SNLg4iyaaagh2tecqFPJplfxuq5LoC4NsC7PetjF1mPtxli2bN2IET3Z1R557BvDvd09ehU4FXW7nJfpzN60Y3HFcKi_FMHJWxB1gx-_YiySWmhcaAxhG-Btz3Xz-b-LyTtP02C_Kn8jtQtjNyH1rzFcjCKRG_i7EOeSP60GeSorxfu4fONRtRTJOe60QmoTfrDl5iU2J"
          />
          <div>
            <span className="font-headline-md text-[18px] tracking-tight mr-2">Nexus</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
              Global Monitor
            </span>
          </div>
        </div>

        {/* Dynamic Navigation Tabs inside the Header */}
        <nav className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-full border border-surface-container/60">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'overview'
                ? 'bg-primary text-on-primary shadow-sm scale-105'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            📊 Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'tasks'
                ? 'bg-primary text-on-primary shadow-sm scale-105'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            📋 Tasks (Kanban)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'team'
                ? 'bg-primary text-on-primary shadow-sm scale-105'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            👥 Team
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('conflicts')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'conflicts'
                ? 'bg-primary text-on-primary shadow-sm scale-105'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            ⚔️ Conflicts
          </button>
        </nav>
        
        <div className="flex items-center gap-4 mr-36">
          <span className="font-headline-md text-sm text-on-surface truncate max-w-[140px] hidden sm:inline">
            {project?.name || 'Project Dashboard'}
          </span>
          <button
            type="button"
            onClick={() => onRefresh()}
            className="rounded-full border border-primary bg-primary text-on-primary font-label-md px-4 py-2 hover:scale-[1.02] active:scale-[0.98] transition-transform shadow-md"
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-24 pb-12 sm:px-6 z-10 relative">
        {activeTab === 'overview' && (
          <>
            <section className={`rounded-xl p-6 soft-shadow border ${overallAtRisk ? 'border-error bg-error-container/30' : 'border-surface-container bg-surface-container-lowest'}`}>
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                    <span className="rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 font-semibold">{deadlineHealth.daysRemaining} days remaining</span>
                    {overallAtRisk && <span className="rounded-full bg-error text-on-error px-3 py-1 font-semibold uppercase tracking-wider text-[10px]">At risk</span>}
                  </div>
                  <h2 className="font-headline-xl text-[30px] text-on-surface">{projectProgress}% complete</h2>
                  <p className="max-w-2xl text-body-md text-on-surface-variant">Expected progress: {deadlineHealth.expectedProgress}% by the deadline.</p>
                  <div className="w-full max-w-3xl pt-2">
                    <div className="mb-2 flex items-center justify-between text-xs text-on-surface-variant font-medium">
                      <span>Overall progress</span>
                      <span>{projectProgress}%</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-surface-container">
                      <div className={`h-full rounded-full bg-gradient-to-r ${overallAtRisk ? 'from-error to-orange-400' : 'from-primary to-secondary'}`} style={{ width: `${projectProgress}%` }} />
                    </div>
                  </div>
                </div>
                <ProgressRing value={projectProgress} label="Project" color={overallAtRisk ? '#ba1a1a' : '#4648d4'} />
              </div>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-headline-lg text-on-surface">Member contribution</h2>
                  <p className="text-body-md text-on-surface-variant">Task completion, GitHub activity, and combined score.</p>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {memberStats.map((entry) => (
                  <article key={entry.user.id} className="flex h-full flex-col rounded-xl border border-surface-container bg-surface-container-lowest p-5 soft-shadow">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={entry.user.avatar_url || `https://api.dicebear.com/9.x/thumbs/svg?seed=${entry.user.name}`}
                          alt={entry.user.name}
                          className="h-12 w-12 rounded-lg border border-outline-variant object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-on-surface">{entry.user.name}</h3>
                            {entry.user.role && (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                {entry.user.role}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-outline">{entry.user.github_username || 'No GitHub username'}</p>
                        </div>
                      </div>
                      {entry.inactive && (
                        <span className="rounded-full bg-tertiary-fixed text-on-tertiary-fixed px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">
                          Inactive
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-center gap-5">
                      <ProgressRing value={entry.taskProgress.percentage} label="Tasks" color="#4648d4" />
                      <div className="flex-1 space-y-3">
                        <div>
                          <div className="mb-1 flex items-center justify-between text-xs text-on-surface-variant font-medium">
                            <span>Tasks done</span>
                            <span>{entry.taskProgress.completed}/{entry.taskProgress.total}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-surface-container-low">
                            <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary" style={{ width: `${entry.taskProgress.percentage}%` }} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-on-surface-variant">
                          <div className="rounded-lg bg-surface-container-low p-3 border border-surface-container">
                            <div className="text-[10px] font-semibold uppercase text-outline">Commits</div>
                            <div className="mt-1 text-lg font-semibold text-on-surface">{entry.githubScore.commits}</div>
                          </div>
                          <div className="rounded-lg bg-surface-container-low p-3 border border-surface-container">
                            <div className="text-[10px] font-semibold uppercase text-outline">PRs merged</div>
                            <div className="mt-1 text-lg font-semibold text-on-surface">{entry.githubScore.prs_merged}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="mb-1 flex items-center justify-between text-xs text-on-surface-variant font-medium">
                        <span>Combined score</span>
                        <span>{entry.combinedScore}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-container-low">
                        <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary" style={{ width: `${entry.combinedScore}%` }} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
              <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-headline-lg text-on-surface">Activity timeline</h2>
                    <p className="text-body-md text-on-surface-variant">Recent commits and task completions sorted by time.</p>
                  </div>
                </div>

                <div className="relative space-y-4 pl-4">
                  <div className="absolute left-2 top-2 bottom-2 w-px bg-outline-variant" />
                  {activityTimeline.length > 0 ? activityTimeline.map((event) => (
                    <article key={event.id} className="relative rounded-lg border border-surface-container bg-surface-container-low p-4">
                      <span className={`absolute -left-[18px] top-5 h-3 w-3 rounded-full border-2 border-surface-container-lowest ${activityTypeClass(event.type)}`} />
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-on-surface">{event.label}</p>
                          <p className="mt-1 text-xs text-outline">{event.type === 'commit' ? 'GitHub commit' : 'Task completion'}</p>
                        </div>
                        <span className="text-xs text-outline">{new Date(event.time).toLocaleString()}</span>
                      </div>
                    </article>
                  )) : (
                    <div className="rounded-lg border border-dashed border-outline-variant px-4 py-8 text-center text-sm text-outline">
                      No recent activity yet.
                    </div>
                  )}
                </div>

                <div className="mt-6 rounded-lg border border-surface-container bg-surface-container-low p-4">
                  <h3 className="mb-3 text-sm font-semibold text-on-surface">Weekly activity trend</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activitySeries}>
                        <CartesianGrid stroke="rgba(118,117,134,0.1)" vertical={false} />
                        <XAxis dataKey="day" tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #eceef0', borderRadius: 8, color: '#191c1e' }} />
                        <Area type="monotone" dataKey="total" stroke="#4648d4" fill="rgba(70,72,212,0.08)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <GithubPanel projectId={project?.id} githubSnapshot={githubSnapshot} heatmap={heatmap} onRefresh={onRefresh} />
            </section>
          </>
        )}

        {activeTab === 'tasks' && (
          <div className="rounded-2xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
            <KanbanBoard projectId={projectId} currentUserId={currentUserId} embedMode={true} />
          </div>
        )}

        {activeTab === 'team' && (
          <div className="rounded-2xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2 mb-2">
              👥 Team Coordinator
            </h2>
            <p className="text-xs text-outline font-medium mb-6">
              View team members, assign project roles, and invite new students.
            </p>
            <TeamPanel
              projectId={projectId}
              members={members}
              isLeader={isLeader}
              currentUserId={currentUserId}
              onRefetch={onRefresh}
            />
          </div>
        )}

        {activeTab === 'conflicts' && (
          <div className="rounded-2xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
            <ConflictWorkspace
              projectId={projectId}
              projectName={project?.name}
              currentUserId={currentUserId}
              isLeader={isLeader}
              members={members}
              tasks={tasks}
              initialConflictId={initialConflictId}
            />
          </div>
        )}
      </main>
    </div>
  )
}