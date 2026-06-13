import { useEffect } from 'react'
import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import DashboardLayout from '@/components/layout/DashboardLayout'
import TeamOverview from '@/pages/team/TeamOverview'
import AssignedTasks from '@/pages/team/AssignedTasks'
import TimelineView from '@/pages/team/TimelineView'
import TeamWorkspacePage from '@/pages/team/TeamWorkspacePage'
import ConnectorMonitorPage from '@/pages/connectors/ConnectorMonitorPage'
import TeamConflictPage from '@/pages/team/TeamConflictPage'
import ConflictDetailsPage from '@/pages/leader/ConflictDetailsPage'
import TeamBroadcastPage from '@/pages/team/TeamBroadcastPage'
import ReviewPanel from '@/pages/leader/ReviewPanel'

const teamNavItems = [
  { path: 'overview', icon: 'dashboard', label: 'Personal Overview' },
  { path: 'workspace', icon: 'dns', label: 'Workspace' },
  { path: 'announcements', icon: 'campaign', label: 'Announcements' },
  { path: 'tasks', icon: 'task_alt', label: 'Assigned Tasks' },
  { path: 'timeline', icon: 'timeline', label: 'Timeline View' },
  { path: 'connector', icon: 'terminal', label: 'Monitors' },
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
  const canReview = project?.can_review || false

  // Determine which connectors are available
  const hasGithub = !!project?.connectors?.github || !!project?.github_repo_url || !!project?.githubUrl
  const hasDrive = !!project?.connectors?.drive || !!project?.drive_folder_url || !!project?.driveFolderUrl
  const showConnectorItem = hasGithub || hasDrive

  const filteredNavItems = teamNavItems.filter(item => {
    if (item.path === 'connector' && !showConnectorItem) return false
    return true
  })

  // Add Review Panel nav item for admins
  const navItemsWithReview = canReview
    ? [...filteredNavItems.slice(0, 2), { path: 'review', icon: 'rate_review', label: 'Review Panel' }, ...filteredNavItems.slice(2)]
    : filteredNavItems

  const navItems = navItemsWithReview.map(item => ({ ...item, path: `${basePath}/${item.path}` }))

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
        <Route path="workspace" element={<TeamWorkspacePage />} />
        {canReview && <Route path="review" element={<ReviewPanel />} />}
        {canReview && <Route path="review/:taskId" element={<ReviewPanel />} />}
        <Route path="announcements" element={<TeamBroadcastPage />} />
        <Route path="tasks" element={<AssignedTasks />} />
        <Route path="timeline" element={<TimelineView />} />
        <Route path="connector" element={<ConnectorMonitorPage />} />
        <Route path="conflicts" element={<TeamConflictPage />} />
        <Route path="conflicts/:conflictId" element={<ConflictDetailsPage />} />
        <Route path="*" element={<Navigate to={`${basePath}/overview`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}
