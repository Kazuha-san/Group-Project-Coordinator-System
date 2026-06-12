import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import CreateProjectWizard from '@/components/common/CreateProjectWizard'
import UserDropdown from '@/components/common/UserDropdown'
import Notifications from '@/components/common/Notifications'
import InboxPanel from '@/components/common/InboxPanel'
import AIAssistantPulse from '@/components/common/AIAssistantPulse'
import useClickOutside from '@/hooks/useClickOutside'

function ProjectCard({ project, onClick, onDelete, onLeave }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const isLeader = project.role === 'leader'
  const deadlineDate = new Date(project.deadline)
  const formattedDeadline = deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen)

  return (
    <div onClick={onClick} className="bg-white border border-[#e2e8f0] rounded-[14px] p-5 cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-[#c7d2fe] hover:-translate-y-0.5 relative group">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[15px] font-bold text-[#131b2e] tracking-tight">{project.name}</span>
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${isLeader ? 'bg-[#fff7ed] text-[#c2410c] border-[#fed7aa]' : 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]'}`}>
            {isLeader ? '🏆 Leader' : 'Member'}
          </span>
        </div>
        <div ref={menuRef} className="relative shrink-0" onClick={e => e.stopPropagation()}>
          {isLeader ? (
            <>
              <button
                type="button"
                aria-label="Project actions"
                onClick={() => setMenuOpen(v => !v)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#94a3b8] hover:text-[#1e293b] hover:bg-[#f8fafc] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">more_vert</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-10 z-20 w-44 rounded-xl border border-[#e2e8f0] bg-white shadow-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onDelete?.()
                    }}
                    className="w-full text-left px-4 py-3 text-sm font-semibold text-[#b91c1c] hover:bg-[#fff1f2]"
                  >
                    Delete Project
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onLeave?.()}
              className="text-xs font-semibold px-3 py-1.5 rounded-full border border-[#fca5a5] bg-[#fff1f2] text-[#b91c1c] hover:bg-[#fee2e2] transition-colors"
            >
              Leave Project
            </button>
          )}
        </div>
      </div>
      <p className="text-[13px] text-[#515f74] leading-relaxed mb-4 line-clamp-2">{project.description}</p>

      <div className="flex justify-between items-center mb-2">
        <span className="text-xs text-[#94a3b8] font-medium">Progress</span>
        <span className="text-xs text-[#515f74] font-semibold">{project.tasksCompleted}/{project.totalTasks} tasks</span>
      </div>
      <div className="h-[5px] bg-[#e2e8f0] rounded-full overflow-hidden mb-4">
        <div className="h-full bg-[#4f46e5] rounded-full transition-all duration-500" style={{ width: `${project.progress}%` }} />
      </div>

      <div className="h-px bg-[#e2e8f0] mb-3" />

      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white" style={{ background: project.owner?.color || '#888' }}>
          {project.owner?.initials || '??'}
        </div>
        <span className="text-[13px] font-medium text-[#131b2e]">{project.owner?.name || 'Unnamed'}</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs text-[#515f74] font-medium">
          <span className="material-symbols-outlined text-sm">group</span>
          {project.members} members
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#515f74] font-medium">
          <span className="material-symbols-outlined text-sm">calendar_today</span>
          {formattedDeadline}
        </div>
      </div>
    </div>
  )
}

export default function ProjectView() {
  const navigate = useNavigate()
  const { yourProjects, assignedProjects, user: currentUser, selectProject, deleteProject, leaveProject, unreadInboxCount } = useApp()
  const { showToast } = useToast()
  const [showCreate, setShowCreate] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [isInboxOpen, setIsInboxOpen] = useState(false)

  /* TODO: BACKEND INTEGRATION - GET /api/projects?userId=currentUser.id */

  return (
    <div className="min-h-screen bg-[#f1f5fb]">
      {/* Navbar */}
      <nav className="bg-white border-b border-[#e2e8f0] h-[60px] flex items-center justify-between px-7 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 overflow-hidden rounded-[9px] border border-white/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] flex items-center justify-center">
            <img src="/nexus-logo.png" alt="Nexus" className="h-full w-full object-cover" />
          </div>
          <span className="text-[17px] font-bold text-[#131b2e] tracking-tight">Nexus</span>
          <span className="bg-[#eef2ff] text-[#4f46e5] text-[11px] font-semibold px-2.5 py-0.5 rounded-md uppercase tracking-wide">Dashboard</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-1.5 bg-[#4f46e5] text-white border-none rounded-[10px] px-4 py-2 text-[13px] font-semibold cursor-pointer transition-all hover:bg-[#4338ca] shadow-md hover:shadow-lg">
            <span className="material-symbols-outlined text-lg">add</span>
            New Project
          </button>
          <button
            type="button"
            onClick={() => setIsInboxOpen(true)}
            className="relative grid h-10 w-10 place-items-center rounded-full text-[#464555] transition-colors hover:bg-[#eaedff]"
            aria-label="Invites Inbox"
          >
            <span className="material-symbols-outlined">inbox</span>
            {unreadInboxCount > 0 && (
              <span className="absolute right-0.5 top-0.5 min-w-5 h-5 rounded-full bg-[#ba1a1a] px-1 text-[10px] font-bold leading-5 text-white ring-2 ring-white">
                {unreadInboxCount > 99 ? '99+' : unreadInboxCount}
              </span>
            )}
          </button>
          <Notifications />
          <UserDropdown user={currentUser} />
        </div>
      </nav>

      {/* Page Body */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-[28px] font-extrabold text-[#131b2e] tracking-tight mb-1.5">Welcome back, {currentUser?.name ? currentUser.name.split(' ')[0] : 'there'} 👋</h1>
        <p className="text-sm text-[#515f74] mb-9">Here are your projects. Click one to open the workspace.</p>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Your Projects */}
          <div>
            <h2 className="text-lg font-bold text-[#131b2e] tracking-tight mb-3.5">Your Projects</h2>
            <div className="flex flex-col gap-3.5">
              {yourProjects.map(p => (
                <ProjectCard
                  key={p.id}
                  project={{...p, role: 'leader'}}
                  onClick={() => {
                    selectProject(p.id)
                    navigate(`/project/${p.id}/leader/dashboard`)
                  }}
                  onDelete={() => setProjectToDelete(p)}
                />
              ))}
              {yourProjects.length === 0 && (
                <div className="bg-white rounded-[14px] p-8 text-center">
                  <p className="text-[16px] font-semibold text-[#131b2e]">No projects created</p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Projects */}
          <div>
            <h2 className="text-lg font-bold text-[#131b2e] tracking-tight mb-3.5">Assigned Projects</h2>
            <div className="flex flex-col gap-3.5">
              {assignedProjects.map(p => (
                <ProjectCard
                  key={p.id}
                  project={{...p, role: 'member'}}
                  onClick={() => {
                    selectProject(p.id)
                    navigate(`/project/${p.id}/team/overview`)
                  }}
                  onLeave={async () => {
                    if (window.confirm(`Leave ${p.name}?`)) {
                      await leaveProject(p.id)
                    }
                  }}
                />
              ))}
              {assignedProjects.length === 0 && (
                <div className="bg-white rounded-[14px] p-8 text-center">
                  <p className="text-[16px] font-semibold text-[#131b2e]">No projects assigned</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AIAssistantPulse />

      {showCreate && <CreateProjectWizard onClose={() => setShowCreate(false)} />}
      <InboxPanel isOpen={isInboxOpen} onClose={() => setIsInboxOpen(false)} />

      {projectToDelete && (
        <div className="fixed inset-0 z-[999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !deleteLoading && setProjectToDelete(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl font-bold text-[#111827]">Delete project</h2>
                <p className="text-sm text-[#475569] mt-2">This action cannot be undone. All project data will be removed.</p>
              </div>
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="text-[#475569] hover:text-[#111827] rounded-full p-2"
                aria-label="Close delete confirmation"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 mb-5">
              <p className="text-sm text-[#1f2937]">Are you sure you want to delete <span className="font-semibold">{projectToDelete.name}</span>?</p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-2xl border border-[#d1d5db] bg-white text-[#374151] hover:bg-[#f8fafc] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!projectToDelete) return
                  setDeleteLoading(true)
                  try {
                    await deleteProject(projectToDelete.id)
                    showToast(`Deleted ${projectToDelete.name}`, 'success')
                    setProjectToDelete(null)
                  } catch (err) {
                    showToast(err?.message || 'Failed to delete project.', 'error')
                  } finally {
                    setDeleteLoading(false)
                  }
                }}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-2xl bg-[#b91c1c] text-white hover:bg-[#991b1b] transition-colors disabled:opacity-60"
              >
                {deleteLoading ? 'Deleting…' : 'Delete project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
