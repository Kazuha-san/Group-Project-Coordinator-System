import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
  { id: 'kanban', label: '📋 Task Manager', mobileLabel: 'Tasks' },
  { id: 'team', label: '👥 Team', mobileLabel: 'Team' },
  { id: 'github', label: '🔗 GitHub', mobileLabel: 'GitHub' },
  { id: 'progress', label: '📊 Progress', mobileLabel: 'Progress' },
  { id: 'conflicts', label: '⚔️ Conflicts', mobileLabel: 'Conflicts' },
  { id: 'ai', label: '🧠 AI Insights', mobileLabel: 'AI' },
  { id: 'timeline', label: '📅 Timeline', mobileLabel: 'Timeline' },
]

function formatDeadline(dateStr) {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function ProjectPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { userId, session, userProfile } = useAuth()
  const { project, members, isLeader, loading: projectLoading, error: projectError, refetch: refetchProject } = useProject(projectId, userId)
  const progress = useProgress(projectId, userId)
  const { conflicts: memberConflicts } = useConflicts(projectId, userId)
  const [activeTab, setActiveTab] = useState(isLeader ? 'kanban' : 'dashboard')
  const [memberSteps, setMemberSteps] = useState([])
  const [stepsLoading, setStepsLoading] = useState(false)

  useEffect(() => {
    // ensure active tab defaults correctly when isLeader resolves
    setActiveTab(isLeader ? 'kanban' : 'dashboard')
  }, [isLeader])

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
    if (projectId?.startsWith('demo')) {
      progress.refetch()
      return
    }
    try { await githubApi.pollSnapshot(projectId) } catch {}
    progress.refetch()
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-10 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-10 blur-[100px] z-0" />

      {/* Left Sidebar + Content Layout */}
      <Sidebar projectName={project?.name} isLeader={isLeader} userProfile={userProfile} active={activeTab} onSelect={(id) => setActiveTab(id)} />

      {/* Content */}
      <div className="ml-64">
        <main className="mx-auto max-w-7xl px-6 pt-8 pb-12 z-0 relative">
          {/* Leader view sections */}
          {isLeader && (
            <div>
              {activeTab === 'kanban' && <div className="min-h-[60vh]"><KanbanBoard projectId={projectId} currentUserId={userId} isLeader={true} /></div>}
              {activeTab === 'dashboard' && <ProgressMonitor projectProgress={progress.projectProgress} memberStats={progress.memberStats} deadlineHealth={progress.deadlineHealth} tasks={progress.tasks} />}
              {activeTab === 'team' && <TeamPanel projectId={projectId} members={members} isLeader={isLeader} currentUserId={userId} onRefetch={refetchProject} />}
              {activeTab === 'github' && <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />}
              {activeTab === 'conflicts' && <ConflictWorkspace projectId={projectId} projectName={project?.name} currentUserId={userId} isLeader={isLeader} members={members} tasks={progress.tasks} />}
              {activeTab === 'ai' && <AIInsightsPanel projectId={projectId} userId={userId} />}
              {activeTab === 'timeline' && <TimelinePanel projectId={projectId} deadline={project?.deadline} />}
            </div>
          )}

          {/* Member view sections */}
          {!isLeader && (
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
                              if (projectId?.startsWith('demo')) {
                                setMemberSteps([
                                  'Finish the Vercel deployment verification task and post a short update.',
                                  'Review the active Supabase integration work and pair with Sarah if needed.',
                                  'Send Marcus a quick check-in on any blocked items before the deadline.',
                                ])
                                return
                              }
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
                              // ignore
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
                                  <button className="text-xs text-primary font-semibold">→</button>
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
                        <KanbanBoard projectId={projectId} currentUserId={userId} embedMode isLeader={false} />
                      </div>
                    </div>
                  </div>

                  <aside>
                    <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-4 soft-shadow mb-4">
                      <h4 className="font-semibold">GitHub Activity</h4>
                      <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />
                    </div>

                    <div className="rounded-xl border border-surface-container bg-surface-container-lowest p-4 soft-shadow">
                      <h4 className="font-semibold">My Conflicts</h4>
                      <div className="mt-3 space-y-3">
                        {memberConflicts.length === 0 ? (
                          <div className="text-xs text-outline">No conflicts found.</div>
                        ) : (
                          memberConflicts.map((conflict) => (
                            <div key={conflict.id} className="rounded-md border p-3 bg-white text-sm flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-medium text-on-surface truncate">{conflict.title || conflict.description || 'Conflict'}</div>
                                <div className="text-xs text-outline truncate">{conflict.type || 'member_conflict'}</div>
                              </div>
                              <span className="text-[10px] font-semibold uppercase px-2 py-1 rounded-full bg-surface-container text-outline">{conflict.status || 'open'}</span>
                            </div>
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
              {activeTab === 'conflicts' && <ConflictWorkspace projectId={projectId} projectName={project?.name} currentUserId={userId} isLeader={isLeader} members={members} tasks={progress.tasks} />}
              {activeTab === 'github' && <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
