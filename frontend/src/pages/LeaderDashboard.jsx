import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useApp } from '@/contexts/AppContext'
import DashboardLayout from '@/components/layout/DashboardLayout'
import ProgressDashboard from '@/pages/leader/ProgressDashboard'
import TaskManagement from '@/pages/leader/TaskManagement'
import TeamManagement from '@/pages/leader/TeamManagement'
import AIInsightsPage from '@/pages/leader/AIInsightsPage'
import ConflictFeedPage from '@/pages/leader/ConflictFeedPage'
import ConflictDetailsPage from '@/pages/leader/ConflictDetailsPage'
import GithubMonitorPage from '@/pages/leader/GithubMonitorPage'
import TimelineManagement from '@/pages/leader/TimelineManagement'
import BroadcastPage from '@/pages/leader/BroadcastPage'

const leaderNavItems = [
  { path: 'dashboard', icon: 'dashboard', label: 'Progress Dashboard' },
  { path: 'broadcasts', icon: 'campaign', label: 'Broadcasts' },
  { path: 'tasks', icon: 'grid_view', label: 'Task Management' },
  { path: 'team', icon: 'groups', label: 'Team Management' },
  { path: 'ai-insights', icon: 'auto_awesome', label: 'AI Insights' },
  { path: 'conflicts', icon: 'crisis_alert', label: 'Conflict Feed', badge: '2' },
  { path: 'github', icon: 'terminal', label: 'GitHub Monitor' },
  { path: 'timeline', icon: 'timeline', label: 'Timeline Management' },
]

export default function LeaderDashboard() {
  const { projectId } = useParams()
  const { getProjectById, conflictList, selectProject } = useApp()
  const basePath = `/project/${projectId}/leader`

  useEffect(() => {
    selectProject(projectId)
  }, [projectId, selectProject])

  const project = getProjectById(projectId)
  const projectName = project ? project.name : 'Project'
  const activeConflicts = conflictList.filter(c => c.status !== 'resolved').length

  const navItems = leaderNavItems.map(item => {
    let badge = item.badge
    if (item.path === 'conflicts') {
      badge = activeConflicts > 0 ? String(activeConflicts) : undefined
    }
    return {
      ...item,
      path: `${basePath}/${item.path}`,
      badge,
    }
  })

  return (
    <DashboardLayout
      title="Leader Dashboard"
      navItems={navItems}
      projectName={projectName}
    >
      <Routes>
        <Route path="dashboard" element={<ProgressDashboard />} />
        <Route path="broadcasts" element={<BroadcastPage />} />
        <Route path="tasks" element={<TaskManagement />} />
        <Route path="team" element={<TeamManagement />} />
        <Route path="ai-insights" element={<AIInsightsPage />} />
        <Route path="conflicts" element={<ConflictFeedPage />} />
        <Route path="conflicts/:conflictId" element={<ConflictDetailsPage />} />
        <Route path="github" element={<GithubMonitorPage />} />
        <Route path="timeline" element={<TimelineManagement />} />
        <Route path="*" element={<Navigate to={`${basePath}/dashboard`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}

