import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import CreateProjectWizard from '@/components/common/CreateProjectWizard'
import UserDropdown from '@/components/common/UserDropdown'
import Notifications from '@/components/common/Notifications'

function ProjectCard({ project, onClick }) {
  const isLeader = project.role === 'leader'
  const deadlineDate = new Date(project.deadline)
  const formattedDeadline = deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <div onClick={onClick} className="bg-white border border-[#e2e8f0] rounded-[14px] p-5 cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-[#c7d2fe] hover:-translate-y-0.5 relative group">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[15px] font-bold text-[#131b2e] tracking-tight">{project.name}</span>
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${isLeader ? 'bg-[#fff7ed] text-[#c2410c] border-[#fed7aa]' : 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]'}`}>
            {isLeader ? '🏆 Leader' : 'Member'}
          </span>
        </div>
        <svg className="w-[22px] h-[22px] text-[#94a3b8] group-hover:text-[#1e293b] transition-colors shrink-0" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
        </svg>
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
  const { yourProjects, assignedProjects, user: currentUser, selectProject } = useApp()
  const [showCreate, setShowCreate] = useState(false)

  /* TODO: BACKEND INTEGRATION - GET /api/projects?userId=currentUser.id */

  return (
    <div className="min-h-screen bg-[#f1f5fb]">
      {/* Navbar */}
      <nav className="bg-white border-b border-[#e2e8f0] h-[60px] flex items-center justify-between px-7 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[9px] bg-[#4f46e5] flex items-center justify-center text-white text-sm font-extrabold tracking-tight">P</div>
          <span className="text-[17px] font-bold text-[#131b2e] tracking-tight">Nexus</span>
          <span className="bg-[#eef2ff] text-[#4f46e5] text-[11px] font-semibold px-2.5 py-0.5 rounded-md uppercase tracking-wide">Dashboard</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-1.5 bg-[#4f46e5] text-white border-none rounded-[10px] px-4 py-2 text-[13px] font-semibold cursor-pointer transition-all hover:bg-[#4338ca] shadow-md hover:shadow-lg">
            <span className="material-symbols-outlined text-lg">add</span>
            New Project
          </button>
          <Notifications />
          <UserDropdown user={currentUser} />
        </div>
      </nav>

      {/* Page Body */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-[28px] font-extrabold text-[#131b2e] tracking-tight mb-1.5">Welcome back, {currentUser.name.split(' ')[0]} 👋</h1>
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
                />
              ))}
              {yourProjects.length === 0 && (
                <div className="bg-white border-2 border-dashed border-[#e2e8f0] rounded-[14px] p-8 text-center">
                  <p className="text-sm text-[#94a3b8]">No projects yet. Create your first project!</p>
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
                />
              ))}
              {assignedProjects.length === 0 && (
                <div className="bg-white border-2 border-dashed border-[#e2e8f0] rounded-[14px] p-8 text-center">
                  <p className="text-sm text-[#94a3b8]">No assigned projects yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showCreate && <CreateProjectWizard onClose={() => setShowCreate(false)} />}
    </div>
  )
}
