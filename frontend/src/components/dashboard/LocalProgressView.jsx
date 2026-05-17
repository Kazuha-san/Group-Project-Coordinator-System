import { useMemo, useState } from 'react'
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import GithubPanel from './GithubPanel.jsx'
import ConflictWorkspace from '../conflicts/ConflictWorkspace.jsx'
import KanbanBoard from '../tasks/KanbanBoard.jsx'
import TeamPanel from '../team/TeamPanel.jsx'

function ProgressRing({ value, label, color = '#4648d4' }) {
  return (
    <div className="h-36 w-36">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="82%" outerRadius="100%" data={[{ value }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={999} fill={color} background={{ fill: 'rgba(70,74,212,0.08)' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="-mt-36 flex h-36 w-36 flex-col items-center justify-center text-center">
        <span className="text-3xl font-semibold text-on-surface">{value}%</span>
        <span className="text-[11px] uppercase tracking-[0.24em] text-outline">{label}</span>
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
  const [activeTab, setActiveTab] = useState('overview')
  
  const currentMember = memberStats.find((entry) => entry.user.id === currentUserId) || memberStats[0] || null
  const teamScores = memberStats.map((entry) => ({
    name: entry.user.name,
    score: entry.combinedScore,
    highlighted: entry.user.id === currentUserId,
  }))

  const todoTasks = (tasks || []).filter((task) => task.assigned_to === currentUserId && task.status === 'todo')
  const inProgressTasks = (tasks || []).filter((task) => task.assigned_to === currentUserId && task.status === 'in_progress')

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
            <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary">
              Local Monitor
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
            <section className="grid gap-6 lg:grid-cols-[0.85fr,1.15fr]">
              <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow flex flex-col justify-between">
                <div className="flex flex-col items-center text-center">
                  <ProgressRing value={currentMember?.combinedScore || 0} label="Your score" color="#4648d4" />
                  <div className="mt-4 space-y-1">
                    <h2 className="text-xl font-semibold text-on-surface">{currentMember?.user.name || 'You'}</h2>
                    <p className="text-sm text-outline">{currentMember?.user.github_username || 'No GitHub username linked'}</p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
                  <div className="rounded-lg bg-surface-container-low p-4 text-center border border-surface-container">
                    <div className="text-xs text-outline font-semibold uppercase">Tasks</div>
                    <div className="mt-1 text-2xl font-semibold text-on-surface">{currentMember?.taskProgress.percentage || 0}%</div>
                  </div>
                  <div className="rounded-lg bg-surface-container-low p-4 text-center border border-surface-container">
                    <div className="text-xs text-outline font-semibold uppercase">Commits</div>
                    <div className="mt-1 text-2xl font-semibold text-on-surface">{currentMember?.githubScore.commits || 0}</div>
                  </div>
                  <div className="rounded-lg bg-surface-container-low p-4 text-center border border-surface-container">
                    <div className="text-xs text-outline font-semibold uppercase">Combined</div>
                    <div className="mt-1 text-2xl font-semibold text-on-surface">{currentMember?.combinedScore || 0}%</div>
                  </div>
                </div>

                <div className={`mt-6 rounded-lg border p-4 ${deadlineHealth.isAtRisk ? 'border-error bg-error-container/30' : 'border-surface-container bg-surface-container-low'}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-outline font-semibold">Deadline health</span>
                    <span className={deadlineHealth.isAtRisk ? 'text-error font-semibold' : 'text-secondary font-semibold'}>
                      {deadlineHealth.daysRemaining} days left
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-container">
                    <div className={`h-full rounded-full ${deadlineHealth.isAtRisk ? 'bg-error' : 'bg-primary'}`} style={{ width: `${projectProgress}%` }} />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-headline-lg text-on-surface">Your open work</h2>
                    <p className="text-body-md text-on-surface-variant">Only todo and in-progress tasks assigned to you.</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {todoTasks.length + inProgressTasks.length} open
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-surface-container bg-surface-container-low p-4">
                    <h3 className="text-sm font-semibold text-on-surface">To do</h3>
                    <div className="mt-3 space-y-3">
                      {todoTasks.length > 0 ? todoTasks.map((task) => (
                        <div key={task.id} className="rounded-lg border border-surface-container bg-surface-container-lowest p-3 soft-shadow">
                          <p className="text-sm font-medium text-on-surface">{task.title}</p>
                          <p className="mt-1 text-xs text-outline">Due {task.due_date || 'soon'}</p>
                        </div>
                      )) : (
                        <p className="rounded-lg border border-dashed border-outline-variant px-3 py-5 text-center text-xs text-outline">No todo tasks assigned.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-surface-container bg-surface-container-low p-4">
                    <h3 className="text-sm font-semibold text-on-surface">In progress</h3>
                    <div className="mt-3 space-y-3">
                      {inProgressTasks.length > 0 ? inProgressTasks.map((task) => (
                        <div key={task.id} className="rounded-lg border border-surface-container bg-surface-container-lowest p-3 soft-shadow">
                          <p className="text-sm font-medium text-on-surface">{task.title}</p>
                          <p className="mt-1 text-xs text-outline">Due {task.due_date || 'soon'}</p>
                        </div>
                      )) : (
                        <p className="rounded-lg border border-dashed border-outline-variant px-3 py-5 text-center text-xs text-outline">No in-progress tasks assigned.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[1fr,0.9fr]">
              <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
                <div className="mb-4">
                  <h2 className="font-headline-lg text-on-surface">Team comparison</h2>
                  <p className="text-body-md text-on-surface-variant">Your combined score is highlighted against the team.</p>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={teamScores} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid stroke="rgba(118,117,134,0.1)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#767586', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #eceef0', borderRadius: 8, color: '#191c1e' }} />
                      <Bar dataKey="score" radius={[10, 10, 0, 0]}>
                        {teamScores.map((entry) => (
                          <Cell key={entry.name} fill={entry.highlighted ? '#ba1a1a' : '#4648d4'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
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