import { useProgress } from './hooks/useProgress'
import GlobalProgressView from './components/dashboard/GlobalProgressView'
import LocalProgressView from './components/dashboard/LocalProgressView'

/**
 * App.jsx — Temporary dev wrapper.
 * Pass ?project_id=<uuid>&user_id=<uuid> in the URL during development.
 * Auth integration will replace this with real session data.
 */
export default function App() {
  const params = new URLSearchParams(window.location.search)
  const projectId = params.get('project_id') || ''
  const currentUserId = params.get('user_id') || ''
  const initialConflictId = params.get('conflict_id') || ''
  const progress = useProgress(projectId, currentUserId)

  if (!projectId) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="text-center space-y-3 max-w-md">
          <div className="text-4xl">📈</div>
          <h1 className="text-xl font-semibold text-slate-200">The project</h1>
          <p className="text-sm text-slate-500">
            Append <span className="bg-slate-800 px-1 rounded text-slate-300">?project_id=YOUR_UUID</span> to the URL to load a project.
          </p>
        </div>
      </div>
    )
  }

  if (progress.loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-cyan-400/40 border-t-cyan-300 animate-spin" />
          <p className="text-sm text-slate-400">Loading progress dashboard…</p>
        </div>
      </div>
    )
  }

  if (progress.error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-lg w-full rounded-2xl border border-rose-500/30 bg-rose-950/40 p-6 text-center">
          <p className="text-sm font-semibold text-rose-300 mb-1">Failed to load the project</p>
          <p className="text-xs text-rose-200/70">{progress.error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {progress.isLeader || !currentUserId ? (
        <GlobalProgressView
          project={progress.project}
          members={progress.members}
          projectId={projectId}
          tasks={progress.tasks}
          projectProgress={progress.projectProgress}
          memberStats={progress.memberStats}
          deadlineHealth={progress.deadlineHealth}
          githubSnapshot={progress.githubSnapshot}
          activityTimeline={progress.activityTimeline}
          activitySeries={progress.activitySeries}
          heatmap={progress.heatmap}
          currentUserId={currentUserId}
          isLeader={progress.isLeader || !currentUserId}
          initialConflictId={initialConflictId}
          onRefresh={progress.refetch}
        />
      ) : (
        <LocalProgressView
          project={progress.project}
          members={progress.members}
          projectId={projectId}
          currentUserId={currentUserId}
          isLeader={progress.isLeader}
          initialConflictId={initialConflictId}
          tasks={progress.tasks}
          projectProgress={progress.projectProgress}
          memberStats={progress.memberStats}
          deadlineHealth={progress.deadlineHealth}
          githubSnapshot={progress.githubSnapshot}
          activitySeries={progress.activitySeries}
          heatmap={progress.heatmap}
          onRefresh={progress.refetch}
        />
      )}
    </div>
  )
}
