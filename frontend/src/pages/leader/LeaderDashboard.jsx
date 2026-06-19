import { useParams, useNavigate, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import { useApp } from '@/contexts/AppContext'
import DashboardLayout from '@/components/layout/DashboardLayout'
import ProgressDashboard from '@/pages/leader/ProgressDashboard'
import WorkspacePage from '@/pages/leader/WorkspacePage'
import TaskManagement from '@/pages/leader/TaskManagement'
import TeamManagement from '@/pages/leader/TeamManagement'
import ConflictFeedPage from '@/pages/leader/ConflictFeedPage'
import ConflictDetailsPage from '@/pages/leader/ConflictDetailsPage'
import ConnectorMonitorPage from '@/pages/connectors/ConnectorMonitorPage'
import TimelineManagement from '@/pages/leader/TimelineManagement'
import BroadcastPage from '@/pages/leader/BroadcastPage'
import ReviewPanel from '@/pages/leader/ReviewPanel'

// Lazy load AIInsightsPage to defer recharts and other heavy dependencies
const AIInsightsPage = lazy(() => import('@/pages/leader/AIInsightsPage'))

// Skeleton fallback for lazy-loaded pages
function PageSkeleton() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-5">
      <div><div className="h-9 w-48 bg-[#f2f3ff] rounded-xl animate-pulse mb-2" /><div className="h-4 w-96 bg-[#f2f3ff] rounded animate-pulse" /></div>
      <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 animate-pulse space-y-4"><div className="h-6 bg-[#e5e7eb] rounded w-2/5" /><div className="space-y-2"><div className="h-3 bg-[#e5e7eb] rounded" /><div className="h-3 bg-[#e5e7eb] rounded" /></div></div>
    </div>
  )
}

const leaderNavItems = [
  { path: 'dashboard', icon: 'dashboard', label: 'Progress Dashboard' },
  { path: 'workspace', icon: 'dns', label: 'Workspace' },
  { path: 'broadcasts', icon: 'campaign', label: 'Broadcasts' },
  { path: 'tasks', icon: 'grid_view', label: 'Task Management' },
  { path: 'team', icon: 'groups', label: 'Team Management' },
  { path: 'ai-insights', icon: 'auto_awesome', label: 'AI Insights' },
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
  const hasGithub = !!project?.connectors?.github || !!project?.github_repo_url || !!project?.githubUrl
  const hasDrive = !!project?.connectors?.drive || !!project?.drive_folder_url || !!project?.driveFolderUrl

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
        <Route path="dashboard" element={<ProgressDashboard />} />
        <Route path="workspace" element={<WorkspacePage />} />
        <Route path="broadcasts" element={<BroadcastPage />} />
        <Route path="tasks" element={<TaskManagement />} />
        <Route path="team" element={<TeamManagement />} />
        <Route path="ai-insights" element={<Suspense fallback={<PageSkeleton />}><AIInsightsPage /></Suspense>} />
        <Route path="conflicts" element={<ConflictFeedPage />} />
        <Route path="conflicts/:conflictId" element={<ConflictDetailsPage />} />
        <Route path="connector" element={<ConnectorMonitorPage />} />
        <Route path="timeline" element={<TimelineManagement />} />
        <Route path="review" element={<ReviewPanel />} />
        <Route path="review/:taskId" element={<ReviewPanel />} />
        <Route path="*" element={<Navigate to={`${basePath}/dashboard`} replace />} />
      </Routes>
    </DashboardLayout>
  )
}
