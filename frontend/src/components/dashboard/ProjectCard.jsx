import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase.js'

/**
 * ProjectCard — shown in the main dashboard, lists all user projects.
 *
 * Props:
 *   project       — project object (with project_members array)
 *   currentUserId — UUID of the current user
 *   onClick()     — navigate to this project's dashboard
 */
export default function ProjectCard({ project, currentUserId, onClick }) {
  const [taskStats, setTaskStats] = useState({ total: 0, done: 0 })

  // Fetch task progress
  useEffect(() => {
    async function fetchTasks() {
      const { data } = await supabase
        .from('tasks')
        .select('status')
        .eq('project_id', project.id)
      if (data) {
        setTaskStats({ total: data.length, done: data.filter((t) => t.status === 'done').length })
      }
    }
    fetchTasks()
  }, [project.id])

  const members = project.project_members || []
  const memberCount = members.length
  const isLeader = project.leader_id === currentUserId
  const progress = taskStats.total > 0 ? Math.round((taskStats.done / taskStats.total) * 100) : 0

  // Deadline urgency
  const deadlineDays = project.deadline
    ? Math.ceil((new Date(project.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null
  const isUrgent = deadlineDays !== null && deadlineDays <= 3 && deadlineDays >= 0
  const isOverdue = deadlineDays !== null && deadlineDays < 0

  function formatDeadline(dateStr) {
    if (!dateStr) return null
    const [y, m, d] = dateStr.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    })
  }

  // Leader info
  const leaderMember = members.find((m) => m.users?.id === project.leader_id)
  const leaderName = leaderMember?.users?.name || 'Unknown'
  const leaderAvatar = leaderMember?.users?.avatar_url

  return (
    <button
      type="button"
      id={`project-card-${project.id}`}
      onClick={onClick}
      className="w-full text-left bg-surface-container-lowest border border-surface-container hover:border-primary rounded-xl p-5 transition-all duration-200 hover:shadow-xl soft-shadow hover:-translate-y-0.5 group"
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
              {project.name}
            </h3>
            {isLeader && (
              <span className="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                👑 Leader
              </span>
            )}
          </div>
        </div>

        {/* GitHub link */}
        {project.github_repo_url && (
          <a
            href={project.github_repo_url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex-shrink-0 text-outline hover:text-primary transition-colors"
            title="Open GitHub repo"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12" />
            </svg>
          </a>
        )}
      </div>

      {/* Description */}
      <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed mb-4">
        {project.description}
      </p>

      {/* Progress bar */}
      {taskStats.total > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-outline font-semibold">Progress</span>
            <span className="text-xs text-on-surface-variant font-semibold">
              {taskStats.done}/{taskStats.total} tasks
            </span>
          </div>
          <div className="h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer: leader + members + deadline */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Leader avatar */}
        <div className="flex items-center gap-2">
          {leaderAvatar ? (
            <img src={leaderAvatar} alt={leaderName} className="w-6 h-6 rounded-lg border border-outline-variant" />
          ) : (
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-[10px] font-bold text-white">
              {leaderName.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="text-xs text-on-surface-variant font-medium truncate max-w-[100px]">{leaderName}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Member count */}
          <span className="text-xs text-on-surface-variant font-medium">
            👥 {memberCount} member{memberCount !== 1 ? 's' : ''}
          </span>

          {/* Deadline */}
          {project.deadline && (
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                isOverdue
                  ? 'bg-error-container text-error'
                  : isUrgent
                  ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                  : 'bg-surface-container-low text-outline border border-surface-container'
              }`}
            >
              {isOverdue ? '⚠ Overdue' : isUrgent ? `⏰ ${deadlineDays}d left` : `📅 ${formatDeadline(project.deadline)}`}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
