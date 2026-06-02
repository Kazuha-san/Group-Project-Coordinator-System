import { useEffect } from 'react'
import { useParams, Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import DashboardLayout from '@/components/layout/DashboardLayout'
import TeamOverview from '@/pages/team/TeamOverview'
import AssignedTasks from '@/pages/team/AssignedTasks'
import TimelineView from '@/pages/team/TimelineView'
import TeamGithubPage from '@/pages/team/TeamGithubPage'
import TeamConflictPage from '@/pages/team/TeamConflictPage'
import ConflictDetailsPage from '@/pages/leader/ConflictDetailsPage'
import TeamBroadcastPage from '@/pages/team/TeamBroadcastPage'

const teamNavItems = [
  { path: 'overview', icon: 'dashboard', label: 'Personal Overview' },
  { path: 'announcements', icon: 'campaign', label: 'Announcements' },
  { path: 'tasks', icon: 'task_alt', label: 'Assigned Tasks' },
  { path: 'timeline', icon: 'timeline', label: 'Timeline View' },
  { path: 'github', icon: 'terminal', label: 'GitHub Monitor' },
  { path: 'conflicts', icon: 'crisis_alert', label: 'Conflict Feed' },
]

export default function TeamDashboard() {
  const { projectId } = useParams()
  const { getProjectById, selectProject } = useApp()
  const basePath = `/project/${projectId}/team`

  useEffect(() => {
    selectProject(projectId)
  }, [projectId, selectProject])
  
  const project = getProjectById(projectId)
  const projectName = project ? project.name : 'Project'

  const navItems = teamNavItems.map(item => ({ ...item, path: `${basePath}/${item.path}` }))

  return (
    <DashboardLayout title="Team Dashboard" navItems={navItems} projectName={projectName}>
      <Routes>
        <Route path="overview" element={<TeamOverview />} />
        <Route path="announcements" element={<TeamBroadcastPage />} />
        <Route path="tasks" element={<AssignedTasks />} />
        <Route path="timeline" element={<TimelineView />} />
        <Route path="github" element={<TeamGithubPage />} />
        <Route path="conflicts" element={<TeamConflictPage />} />
        <Route path="conflicts/:conflictId" element={<ConflictDetailsPage />} />
        <Route path="*" element={<Navigate to={`${basePath}/overview`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}

