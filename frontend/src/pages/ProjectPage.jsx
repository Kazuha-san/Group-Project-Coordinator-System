import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useProject } from '../hooks/useProject.js'
import { useProgress } from '../hooks/useProgress.js'
import KanbanBoard from '../components/tasks/KanbanBoard.jsx'
import TeamPanel from '../components/team/TeamPanel.jsx'
import GithubPanel from '../components/dashboard/GithubPanel.jsx'
import ProgressMonitor from '../components/dashboard/ProgressMonitor.jsx'
import ConflictWorkspace from '../components/conflicts/ConflictWorkspace.jsx'
import AIInsightsPanel from '../components/ai/AIInsightsPanel.jsx'
import TimelinePanel from '../components/ai/TimelinePanel.jsx'
import { github as githubApi } from '../lib/api.js'

const TABS = [
  { id: 'kanban', label: '📋 Kanban', mobileLabel: 'Kanban' },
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
  const { userId } = useAuth()
  const { project, members, isLeader, loading: projectLoading, error: projectError, refetch: refetchProject } = useProject(projectId, userId)
  const progress = useProgress(projectId, userId)
  const [activeTab, setActiveTab] = useState('kanban')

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
    try { await githubApi.pollSnapshot(projectId) } catch {}
    progress.refetch()
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-10 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-10 blur-[100px] z-0" />

      {/* Header */}
      <header className="fixed top-0 left-0 w-full h-[64px] flex items-center justify-between px-4 sm:px-6 z-20 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => navigate('/dashboard')} className="flex-shrink-0 text-outline hover:text-on-surface transition-colors p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-sm font-bold flex-shrink-0">N</div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-on-surface truncate">{project?.name || 'Project'}</h1>
            <div className="flex items-center gap-2 text-xs text-outline">
              {project?.deadline && <span>📅 {formatDeadline(project.deadline)}</span>}
              <span>·</span>
              <span>{progress.projectProgress}%</span>
            </div>
          </div>
        </div>

        {/* Member avatars + progress */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex -space-x-2">
            {members.slice(0, 4).map((m) => (
              m.avatar_url ? (
                <img key={m.id} src={m.avatar_url} alt={m.name} className="w-7 h-7 rounded-full border-2 border-background object-cover" />
              ) : (
                <div key={m.id} className="w-7 h-7 rounded-full border-2 border-background bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-[10px] font-bold text-white">
                  {m.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
              )
            ))}
            {members.length > 4 && (
              <div className="w-7 h-7 rounded-full border-2 border-background bg-surface-container flex items-center justify-center text-[10px] font-bold text-outline">+{members.length - 4}</div>
            )}
          </div>
          {isLeader && <span className="hidden sm:inline text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">👑 Leader</span>}
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="fixed top-[64px] left-0 w-full z-10 bg-background/80 backdrop-blur-xl border-b border-surface-container">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
            {TABS.map((tab) => (
              <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 rounded-full px-3 sm:px-4 py-1.5 text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                  activeTab === tab.id ? 'bg-primary text-on-primary shadow-sm scale-105' : 'text-outline hover:text-on-surface hover:bg-surface-container-low'
                }`}>
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.mobileLabel}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-[130px] pb-12 z-10 relative">
        {activeTab === 'kanban' && (
          <KanbanBoard projectId={projectId} currentUserId={userId} embedMode />
        )}
        {activeTab === 'team' && (
          <TeamPanel projectId={projectId} members={members} isLeader={isLeader} currentUserId={userId} onRefetch={refetchProject} />
        )}
        {activeTab === 'github' && (
          <GithubPanel projectId={projectId} githubSnapshot={progress.githubSnapshot} heatmap={progress.heatmap} onRefresh={handleGithubRefresh} />
        )}
        {activeTab === 'progress' && (
          <ProgressMonitor projectProgress={progress.projectProgress} memberStats={progress.memberStats} deadlineHealth={progress.deadlineHealth} tasks={progress.tasks} />
        )}
        {activeTab === 'conflicts' && (
          <ConflictWorkspace projectId={projectId} projectName={project?.name} currentUserId={userId} isLeader={isLeader} members={members} tasks={progress.tasks} />
        )}
        {activeTab === 'ai' && (
          <AIInsightsPanel projectId={projectId} userId={userId} />
        )}
        {activeTab === 'timeline' && (
          <TimelinePanel projectId={projectId} deadline={project?.deadline} />
        )}
      </main>
    </div>
  )
}
