import { useEffect } from 'react'
import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import DashboardLayout from '@/components/layout/DashboardLayout'
import TeamOverview from '@/pages/team/TeamOverview'
import AssignedTasks from '@/pages/team/AssignedTasks'
import TimelineView from '@/pages/team/TimelineView'
import TeamGithubPage from '@/pages/team/TeamGithubPage'
import TeamConflictPage from '@/pages/team/TeamConflictPage'
import ConflictDetailsPage from '@/pages/leader/ConflictDetailsPage'
import TeamBroadcastPage from '@/pages/team/TeamBroadcastPage'
import DriveMonitorPage from '@/pages/leader/DriveMonitorPage'

const teamNavItems = [
  { path: 'overview', icon: 'dashboard', label: 'Personal Overview' },
  { path: 'announcements', icon: 'campaign', label: 'Announcements' },
  { path: 'tasks', icon: 'task_alt', label: 'Assigned Tasks' },
  { path: 'timeline', icon: 'timeline', label: 'Timeline View' },
  { path: 'github', icon: 'terminal', label: 'GitHub Monitor' },
  { path: 'drive', icon: 'folder_shared', label: 'Drive Monitor' },
  { path: 'conflicts', icon: 'crisis_alert', label: 'Conflict Feed' },
]

export default function TeamDashboard() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { getProjectById, selectProject, user: currentUser } = useApp()
  const basePath = `/project/${projectId}/team`

  useEffect(() => {
    selectProject(projectId)
  }, [projectId, selectProject])
  
  const project = getProjectById(projectId)
  const projectName = project ? project.name : 'Project'

  const filteredNavItems = teamNavItems.filter(item => {
    const hasGithub = !!project?.connectors?.github || !!project?.github_repo_url
    const hasDrive = !!project?.connectors?.drive || !!project?.drive_folder_url
    if (item.path === 'github' && !hasGithub) return false
    if (item.path === 'drive' && !hasDrive) return false
    return true
  })

  const navItems = filteredNavItems.map(item => ({ ...item, path: `${basePath}/${item.path}` }))

  const isLeader = project && currentUser && project.leader_id === currentUser.id
  
  const headerActions = isLeader ? (
    <button 
      onClick={() => navigate(`/project/${projectId}/leader/overview`)}
      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#464555] border border-[#c7c4d8] rounded-lg hover:bg-[#eaedff] hover:text-[#3525cd] hover:border-[#3525cd] transition-all"
    >
      <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
      <span className="hidden sm:inline">Switch to Leader View</span>
    </button>
  ) : null

  return (
    <DashboardLayout 
      title="Team Dashboard" 
      navItems={navItems} 
      projectName={projectName}
      headerActions={headerActions}
    >
      <Routes>
        <Route path="overview" element={<TeamOverview />} />
        <Route path="announcements" element={<TeamBroadcastPage />} />
        <Route path="tasks" element={<AssignedTasks />} />
        <Route path="timeline" element={<TimelineView />} />
        <Route path="github" element={<TeamGithubPage />} />
        <Route path="drive" element={<DriveMonitorPage />} />
        <Route path="conflicts" element={<TeamConflictPage />} />
        <Route path="conflicts/:conflictId" element={<ConflictDetailsPage />} />
        <Route path="*" element={<Navigate to={`${basePath}/overview`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}

