import { useNavigate } from 'react-router-dom'

export default function Sidebar({ projectName, isLeader, userProfile, active, onSelect }) {
  const navigate = useNavigate()

  const leaderItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'kanban', label: 'Task Manager', icon: '📋' },
    { id: 'github', label: 'GitHub', icon: '🔗' },
    { id: 'conflicts', label: 'Conflicts', icon: '⚔️' },
    { id: 'ai', label: 'AI Insights', icon: '🧠' },
    { id: 'team', label: 'Team', icon: '👥' },
    { id: 'timeline', label: 'Timeline', icon: '📅' },
  ]

  const memberItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'kanban', label: 'Tasks', icon: '📋' },
    { id: 'timeline', label: 'Timeline', icon: '📅' },
    { id: 'conflicts', label: 'Conflict Feed', icon: '⚔️' },
    { id: 'github', label: 'GitHub', icon: '🔗' },
  ]

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-surface-container z-50 flex flex-col">
      <div className="px-5 py-6 flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white font-bold">N</div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-on-surface truncate">{projectName || 'Project'}</div>
          <div className="text-[10px] text-primary font-semibold uppercase">AI COORDINATOR</div>
        </div>
      </div>

      <div className="px-4">
        {isLeader && (
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full mb-3 rounded-lg bg-primary text-on-primary font-semibold px-3 py-2 shadow-sm"
          >
            + New Project
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-auto px-2 py-4">
        {isLeader ? (
          <ul className="space-y-1">
            {leaderItems.map((it) => (
              <li key={it.id}>
                <button
                  onClick={() => onSelect(it.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${active === it.id ? 'bg-primary/10 text-primary shadow-inner' : 'text-on-surface hover:bg-surface-container-low'}`}
                >
                  <span className="w-6 text-center text-lg">{it.icon}</span>
                  <span className="truncate">{it.label}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-1">
            {memberItems.map((it) => (
              <li key={it.id}>
                <button
                  onClick={() => onSelect(it.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${active === it.id ? 'bg-primary/10 text-primary shadow-inner' : 'text-on-surface hover:bg-surface-container-low'}`}
                >
                  <span className="w-6 text-center text-lg">{it.icon}</span>
                  <span className="truncate">{it.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="px-4 py-4 border-t border-surface-container">
        <div className="flex items-center gap-3">
          {userProfile?.avatar_url ? (
            <img src={userProfile.avatar_url} alt={userProfile.name} className="w-10 h-10 rounded-lg border border-outline-variant object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold">{(userProfile?.name || 'U').charAt(0)}</div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-on-surface truncate">{userProfile?.name || 'User'}</div>
            <div className="text-xs text-outline truncate">{userProfile?.email || ''}</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
