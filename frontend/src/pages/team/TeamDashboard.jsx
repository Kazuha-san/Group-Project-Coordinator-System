import { lazy, Suspense, useEffect } from 'react'
import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { GITHUB_CONNECTOR_ENABLED, GOOGLE_DRIVE_ENABLED } from '@/config/features'
import DashboardLayout from '@/components/layout/DashboardLayout'

const TeamOverview = lazy(() => import('@/pages/team/TeamOverview'))
const AssignedTasks = lazy(() => import('@/pages/team/AssignedTasks'))
const TimelineView = lazy(() => import('@/pages/team/TimelineView'))
const TeamWorkspacePage = lazy(() => import('@/pages/team/TeamWorkspacePage'))
const ConnectorMonitorPage = lazy(() => import('@/pages/connectors/ConnectorMonitorPage'))
const TeamConflictPage = lazy(() => import('@/pages/team/TeamConflictPage'))
const ConflictDetailsPage = lazy(() => import('@/pages/leader/ConflictDetailsPage'))
const TeamBroadcastPage = lazy(() => import('@/pages/team/TeamBroadcastPage'))
const ReviewPanel = lazy(() => import('@/pages/leader/ReviewPanel'))

function PageSkeleton() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-5">
      <div><div className="h-9 w-48 bg-[#f2f3ff] rounded-xl animate-pulse mb-2" /><div className="h-4 w-96 bg-[#f2f3ff] rounded animate-pulse" /></div>
      <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 animate-pulse space-y-4"><div className="h-6 bg-[#e5e7eb] rounded w-2/5" /><div className="space-y-2"><div className="h-3 bg-[#e5e7eb] rounded" /><div className="h-3 bg-[#e5e7eb] rounded" /></div></div>
    </div>
  )
}

function LazyPage({ component: Component }) {
  return <Suspense fallback={<PageSkeleton />}><Component /></Suspense>
}

const teamNavItems = [
  { path: 'overview', icon: 'dashboard', label: 'Personal Overview' },
  { path: 'workspace', icon: 'dns', label: 'Specifications' },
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
  const canReview = project?.isAdmin || false

  // Determine which connectors are available
  const hasGithub = GITHUB_CONNECTOR_ENABLED && (!!project?.connectors?.github || !!project?.github_repo_url || !!project?.githubUrl)
  const hasDrive = GOOGLE_DRIVE_ENABLED && (!!project?.connectors?.drive || !!project?.drive_folder_url || !!project?.driveFolderUrl)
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
        <Route path="overview" element={<LazyPage component={TeamOverview} />} />
        <Route path="workspace" element={<LazyPage component={TeamWorkspacePage} />} />
        {canReview && <Route path="review" element={<LazyPage component={ReviewPanel} />} />}
        {canReview && <Route path="review/:taskId" element={<LazyPage component={ReviewPanel} />} />}
        <Route path="announcements" element={<LazyPage component={TeamBroadcastPage} />} />
        <Route path="tasks" element={<LazyPage component={AssignedTasks} />} />
        <Route path="timeline" element={<LazyPage component={TimelineView} />} />
        <Route path="connector" element={<LazyPage component={ConnectorMonitorPage} />} />
        <Route path="conflicts" element={<LazyPage component={TeamConflictPage} />} />
        <Route path="conflicts/:conflictId" element={<LazyPage component={ConflictDetailsPage} />} />
        <Route path="*" element={<Navigate to={`${basePath}/overview`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}
