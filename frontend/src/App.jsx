import KanbanBoard from './components/tasks/KanbanBoard'

/**
 * App.jsx — Temporary dev wrapper.
 * Pass ?project_id=<uuid>&user_id=<uuid> in the URL during development.
 * Auth integration will replace this with real session data.
 */
export default function App() {
  const params = new URLSearchParams(window.location.search)
  const projectId = params.get('project_id') || ''
  const currentUserId = params.get('user_id') || ''

  if (!projectId) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-4xl">📋</div>
          <h1 className="text-xl font-semibold text-slate-200">Task Board</h1>
          <p className="text-sm text-slate-500">
            Append <code className="bg-slate-800 px-1 rounded text-slate-300">?project_id=YOUR_UUID</code> to the URL to load a project.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <KanbanBoard projectId={projectId} currentUserId={currentUserId} />
    </div>
  )
}
