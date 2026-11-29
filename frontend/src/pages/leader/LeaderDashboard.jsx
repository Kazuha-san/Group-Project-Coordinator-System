import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import { useApp } from '@/contexts/AppContext'
import { GITHUB_CONNECTOR_ENABLED, GOOGLE_DRIVE_ENABLED } from '@/config/features'
import DashboardLayout from '@/components/layout/DashboardLayout'

const OverviewPage = lazy(() => import('@/pages/leader/OverviewPage'))
const WorkspacePage = lazy(() => import('@/pages/leader/WorkspacePage'))
const TaskManagement = lazy(() => import('@/pages/leader/TaskManagement'))
const TeamManagement = lazy(() => import('@/pages/leader/TeamManagement'))
const ConflictFeedPage = lazy(() => import('@/pages/leader/ConflictFeedPage'))
const ConflictDetailsPage = lazy(() => import('@/pages/leader/ConflictDetailsPage'))
const ConnectorMonitorPage = lazy(() => import('@/pages/connectors/ConnectorMonitorPage'))
const TimelineManagement = lazy(() => import('@/pages/leader/TimelineManagement'))
const BroadcastPage = lazy(() => import('@/pages/leader/BroadcastPage'))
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

const leaderNavItems = [
  { path: 'overview', icon: 'dashboard', label: 'Overview' },
  { path: 'workspace', icon: 'dns', label: 'Specifications' },
  { path: 'broadcasts', icon: 'campaign', label: 'Broadcasts' },
  { path: 'tasks', icon: 'grid_view', label: 'Task Management' },
  { path: 'team', icon: 'groups', label: 'Team Management' },
  { path: 'conflicts', icon: 'crisis_alert', label: 'Conflict Feed' },
  { path: 'connector', icon: 'terminal', label: 'Monitors' },
  { path: 'timeline', icon: 'timeline', label: 'Timeline View' },
  { path: 'review', icon: 'rate_review', label: 'Review Panel' },
]

export default function LeaderDashboard() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { getProjectById, conflictList, selectProject, kanbanColumns, user, yourProjects } = useApp()
  const basePath = `/project/${projectId}/leader`

  useEffect(() => {
    selectProject(projectId)
  }, [projectId, selectProject])

  const project = getProjectById(projectId)

  // Role guard: if the project exists and current user is not the leader, redirect to member dashboard
  const currentProject = yourProjects.find(p => p.id === projectId)
  if (currentProject && currentProject.leader_id !== user?.id) {
    return <Navigate to={`/project/${projectId}/team/overview`} replace />
  }

  const projectName = project ? project.name : 'Project'
  const activeConflicts = conflictList.filter(c => c.status !== 'resolved').length

  // Determine which connectors are available
  const hasGithub = GITHUB_CONNECTOR_ENABLED && (!!project?.connectors?.github || !!project?.github_repo_url || !!project?.githubUrl)
  const hasDrive = GOOGLE_DRIVE_ENABLED && (!!project?.connectors?.drive || !!project?.drive_folder_url || !!project?.driveFolderUrl)

  // Only show connector nav item if at least one connector is configured
  const showConnectorItem = hasGithub || hasDrive

  const filteredNavItems = leaderNavItems.filter(item => {
    if (item.path === 'connector' && !showConnectorItem) return false
    return true
  })

  const navItems = filteredNavItems.map(item => {
    let badge = item.badge
    if (item.path === 'conflicts') {
      badge = activeConflicts > 0 ? String(activeConflicts) : undefined
    } else if (item.path === 'review') {
      // Count tasks in_review from kanbanColumns - only count tasks that are actually awaiting review
      const inReviewColumn = kanbanColumns.find(c => c.id === 'in_review')
      const reviewCount = inReviewColumn ? inReviewColumn.tasks.filter(t => t.status === 'in_review').length : 0
      badge = reviewCount > 0 ? String(reviewCount) : undefined
    }
    return {
      ...item,
      path: `${basePath}/${item.path}`,
      badge,
    }
  })
  const headerActions = (
    <button 
      onClick={() => navigate(`/project/${projectId}/team/overview`)}
      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#464555] border border-[#c7c4d8] rounded-lg hover:bg-[#eaedff] hover:text-[#3525cd] hover:border-[#3525cd] transition-all"
    >
      <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
      <span className="hidden sm:inline">Switch to Member View</span>
    </button>
  )

  return (
    <DashboardLayout
      title="Leader Dashboard"
      navItems={navItems}
      projectName={projectName}
      headerActions={headerActions}
    >
      <Routes>
        <Route path="overview" element={<LazyPage component={OverviewPage} />} />
        <Route path="dashboard" element={<Navigate to={`${basePath}/overview`} replace />} />
        <Route path="ai-insights" element={<Navigate to={`${basePath}/overview?view=ai`} replace />} />
        <Route path="workspace" element={<LazyPage component={WorkspacePage} />} />
        <Route path="broadcasts" element={<LazyPage component={BroadcastPage} />} />
        <Route path="tasks" element={<LazyPage component={TaskManagement} />} />
        <Route path="team" element={<LazyPage component={TeamManagement} />} />
        <Route path="conflicts" element={<LazyPage component={ConflictFeedPage} />} />
        <Route path="conflicts/:conflictId" element={<LazyPage component={ConflictDetailsPage} />} />
        <Route path="connector" element={<LazyPage component={ConnectorMonitorPage} />} />
        <Route path="timeline" element={<LazyPage component={TimelineManagement} />} />
        <Route path="review" element={<LazyPage component={ReviewPanel} />} />
        <Route path="review/:taskId" element={<LazyPage component={ReviewPanel} />} />
        <Route path="*" element={<Navigate to={`${basePath}/overview`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}
