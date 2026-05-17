import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useProject } from '../hooks/useProject.js'
import { useProgress } from '../hooks/useProgress.js'
import { useConflicts } from '../hooks/useConflicts.js'
import KanbanBoard from '../components/tasks/KanbanBoard.jsx'
import TeamPanel from '../components/team/TeamPanel.jsx'
import GithubPanel from '../components/dashboard/GithubPanel.jsx'
import ProgressMonitor from '../components/dashboard/ProgressMonitor.jsx'
import ConflictWorkspace from '../components/conflicts/ConflictWorkspace.jsx'
import AIInsightsPanel from '../components/ai/AIInsightsPanel.jsx'
import TimelinePanel from '../components/ai/TimelinePanel.jsx'
import Sidebar from '../components/layout/Sidebar.jsx'
import { github as githubApi } from '../lib/api.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const TABS = [
  { id: 'kanban', label: 'Task Manager', mobileLabel: 'Tasks' },
  { id: 'team', label: 'Team', mobileLabel: 'Team' },
  { id: 'github', label: 'GitHub', mobileLabel: 'GitHub' },
  { id: 'progress', label: 'Progress', mobileLabel: 'Progress' },
  { id: 'conflicts', label: 'Conflicts', mobileLabel: 'Conflicts' },
  { id: 'ai', label: 'AI Insights', mobileLabel: 'AI' },
  { id: 'timeline', label: 'Timeline', mobileLabel: 'Timeline' },
]

function formatDeadline(dateStr) {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function MiniKanban({ tasks }) {
  const columns = [
    { id: 'todo', title: 'To Do' },
    { id: 'in_progress', title: 'In Progress' },
    { id: 'done', title: 'Done' }
  ]
  return (
    <div className="grid grid-cols-3 gap-3">
      {columns.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id)
        return (
          <div key={col.id} className="bg-surface-container-low border border-surface-container rounded-lg p-2">
            <h4 className="text-[10px] uppercase font-bold text-outline mb-2">{col.title} ({colTasks.length})</h4>
            <div className="space-y-2">
              {colTasks.map(t => (
                <div key={t.id} className="bg-surface-container-lowest border border-outline-variant rounded p-2 text-xs shadow-sm">
                  <div className="font-medium truncate text-on-surface">{t.title}</div>
                  <div className="flex justify-between items-center mt-1.5">
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-surface-container font-semibold uppercase">{t.priority}</span>
                    {t.deadline && <span className="text-[9px] text-outline font-medium">{formatDeadline(t.deadline)}</span>}
                  </div>
                </div>
              ))}
              {colTasks.length === 0 && <div className="text-[10px] text-outline text-center py-3">Empty</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function PersonalProgress({ tasks }) {
  const total = tasks.length
  const done = tasks.filter(t => t.status === 'done').length
  const pct = total === 0 ? 0 : Math.round((done / total) * 100)
  
  return (
    <div>
      <div className="flex justify-between items-center mb-2 text-sm">
        <span className="font-semibold text-on-surface">Completion</span>
        <span className="font-bold text-primary">{pct}%</span>
      </div>
      <div className="h-2 bg-surface-container rounded-full overflow-hidden mb-4">
        <div className="h-full bg-gradient-to-r from-primary to-secondary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-surface-container-lowest rounded-lg p-2 border border-surface-container">
          <div className="font-black text-lg text-on-surface">{tasks.filter(t => t.status === 'todo').length}</div>
          <div className="text-[9px] font-bold text-outline uppercase tracking-wider mt-0.5">To Do</div>
        </div>
        <div className="bg-surface-container-lowest rounded-lg p-2 border border-surface-container">
          <div className="font-black text-lg text-on-surface">{tasks.filter(t => t.status === 'in_progress').length}</div>
          <div className="text-[9px] font-bold text-outline uppercase tracking-wider mt-0.5">In Prog</div>
        </div>
        <div className="bg-surface-container-lowest rounded-lg p-2 border border-surface-container">
          <div className="font-black text-lg text-on-surface">{done}</div>
          <div className="text-[9px] font-bold text-outline uppercase tracking-wider mt-0.5">Done</div>
        </div>
      </div>
    </div>
  )
}

export default function ProjectPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const forceLeader = state?.forceLeader ?? null
  const { userId, session, userProfile } = useAuth()
  const { project, members, isLeader, loading: projectLoading, error: projectError, refetch: refetchProject } = useProject(projectId, userId)
  const progress = useProgress(projectId, userId)
  const { conflicts: memberConflicts } = useConflicts(projectId, userId)
  const [activeTab, setActiveTab] = useState(null)
  const [memberSteps, setMemberSteps] = useState([])
  const [stepsLoading, setStepsLoading] = useState(false)

  const displayAsLeader = forceLeader !== null ? forceLeader : isLeader

  useEffect(() => {
    if (!projectLoading && activeTab === null) {
      setActiveTab('dashboard')
    }
  }, [projectLoading])

  if (projectLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading project…</p>
        </div>
      </div>
    )
  }

  if (projectError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-lg w-full rounded-xl border border-error-container bg-surface-container-lowest p-6 text-center soft-shadow">
          <p className="font-headline-md text-error mb-2">Failed to load project</p>
          <p className="text-body-md text-on-surface-variant mb-4">{projectError}</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/dashboard')} className="text-sm font-semibold text-outline border border-outline-variant rounded-lg px-4 py-2 hover:bg-surface-container-low transition-colors">Back to Dashboard</button>
            <button onClick={refetchProject} className="text-sm font-semibold text-primary border border-primary/20 rounded-lg px-4 py-2 hover:bg-primary/10 transition-colors">Retry</button>
          </div>
        </div>
      </div>
    )
  }
  const handleGithubRefresh = async () => {
    try { await githubApi.pollSnapshot(projectId) } catch { }
    progress.refetch()
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-10 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-10 blur-[100px] z-0" />

      {activeTab !== null && (
        <>
          <Sidebar
            projectName={project?.name}
            isLeader={displayAsLeader}
            userProfile={userProfile}
            active={activeTab}
            onSelect={(id) => {
              console.log('Sidebar clicked tab:', id)
              setActiveTab(id)
            }}
          />

          {/* Content */}
          <div className="ml-64">
            <main className="mx-auto max-w-7xl px-6 pt-8 pb-12 z-0 relative">
              {/* Leader view sections */}
              {displayAsLeader && (
                <div>
                  {activeTab === 'kanban' && <div className="min-h-[60vh]"><KanbanBoard projectId={projectId} currentUserId={userId} isLeader={true} /></div>}
                  {activeTab === 'dashboard' && <ProgressMonitor projectProgress={progress.projectProgress} memberStats={progress.memberStats} deadlineHealth={progress.deadlineHealth} tasks={progress.tasks} />}
                  {activeTab === 'team' && <TeamPanel projectId={projectId} members={members} isLeader={displayAsLeader} currentUserId={userId} onRefetch={refetchProject} />}
                  {activeTab === 'github' && <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />}
                  {activeTab === 'conflicts' && <ConflictWorkspace projectId={projectId} projectName={project?.name} currentUserId={userId} isLeader={displayAsLeader} members={members} tasks={progress.tasks} />}
                  {activeTab === 'ai' && <AIInsightsPanel projectId={projectId} userId={userId} />}
                  {activeTab === 'timeline' && <TimelinePanel projectId={projectId} deadline={project?.deadline} />}
                </div>
              )}

              {/* Member view sections */}
              {!displayAsLeader && (
                <div>
                  {/* Member Dashboard */}
                  {activeTab === 'dashboard' && (
                    <div className="grid gap-6 lg:grid-cols-[1.4fr,0.9fr]">
                      <div>
                        <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow mb-6">
                          <div className="flex items-start justify-between">
                            <div>
                              <h2 className="font-headline-lg">My AI Next Steps</h2>
                              <p className="text-xs text-on-surface-variant">Personalized, actionable steps the AI recommends for you.</p>
                            </div>
                            <div>
                              <button onClick={async () => {
                                setStepsLoading(true)
                                setMemberSteps([])
                                try {
                                  const accessToken = session?.access_token
                                  const res = await fetch(`${API_URL}/api/agents/steps/${projectId}/${userId}`, {
                                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
                                  })
                                  if (res.ok) {
                                    const txt = await res.text()
                                    try {
                                      const json = JSON.parse(txt)
                                      setMemberSteps(json.steps || json || [])
                                    } catch {
                                      // fallback: split by newlines
                                      const lines = txt.split(/\n+/).map(s => s.trim()).filter(Boolean)
                                      setMemberSteps(lines)
                                    }
                                  }
                                } catch (e) {
                                  setMemberSteps(['Error: Failed to fetch steps.'])
                                } finally { setStepsLoading(false) }
                              }} className="rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary">Refresh Steps</button>
                            </div>
                          </div>

                          <div className="mt-4 space-y-3">
                            {stepsLoading ? <div className="text-sm text-outline">Loading steps…</div> : (
                              memberSteps.length === 0 ? <div className="text-sm text-outline">No steps yet. Click Refresh Steps.</div> : (
                                <ol className="list-decimal list-inside space-y-2">
                                  {memberSteps.map((s, i) => (
                                    <li key={i} className="bg-white border rounded-lg p-3 shadow-sm flex items-start justify-between">
                                      <div className="mr-3 text-sm">{typeof s === 'string' ? s : (s.text || JSON.stringify(s))}</div>
                                      <button onClick={() => setActiveTab('kanban')} className="text-xs text-primary font-semibold hover:underline">→</button>
                                    </li>
                                  ))}
                                </ol>
                              )
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-6 soft-shadow">
                          <h3 className="font-semibold mb-3">My Tasks</h3>
                          <div>
                            <MiniKanban tasks={progress.tasks.filter(t => t.assigned_to === userId)} />
                          </div>
                        </div>
                      </div>

                      <aside>
                        <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-4 soft-shadow mb-4">
                          <h4 className="font-semibold mb-3">Personal Progress</h4>
                          <PersonalProgress tasks={progress.tasks.filter(t => t.assigned_to === userId)} />
                        </div>

                        <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-4 soft-shadow">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold">My Conflicts</h4>
                            <button onClick={() => { setActiveTab('conflicts') }} className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wide">Raise Conflict</button>
                          </div>
                          <div className="space-y-3">
                            {memberConflicts.filter(c => c.raised_by_user_id === userId || c.against_user_id === userId).length === 0 ? (
                              <div className="text-xs text-outline">No conflicts found.</div>
                            ) : (
                              memberConflicts.filter(c => c.raised_by_user_id === userId || c.against_user_id === userId).map((conflict) => (
                                <button key={conflict.id} onClick={() => setActiveTab('conflicts')} className="w-full text-left rounded-md border p-3 bg-white text-sm flex items-center justify-between gap-3 transition-colors hover:border-primary/50 hover:bg-surface-container-lowest">
                                  <div className="min-w-0">
                                    <div className="font-medium text-on-surface truncate">{conflict.title || conflict.description || 'Conflict'}</div>
                                    <div className="text-xs text-outline truncate">{conflict.type || 'member_conflict'}</div>
                                  </div>
                                  <span className="flex-shrink-0 text-[10px] font-semibold uppercase px-2 py-1 rounded-full bg-surface-container text-outline">{conflict.status || 'open'}</span>
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </aside>
                    </div>
                  )}

                  {/* Other member tabs */}
                  {activeTab === 'kanban' && <KanbanBoard projectId={projectId} currentUserId={userId} embedMode={false} isLeader={false} />}
                  {activeTab === 'timeline' && <TimelinePanel projectId={projectId} deadline={project?.deadline} />}
                  {activeTab === 'conflicts' && <ConflictWorkspace projectId={projectId} projectName={project?.name} currentUserId={userId} isLeader={displayAsLeader} members={members} tasks={progress.tasks} />}
                  {activeTab === 'github' && <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />}
                </div>
              )}
            </main>
          </div>
        </>
      )}
    </div>
  )
}
