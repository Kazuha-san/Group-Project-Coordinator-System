import { useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import AIAssistantPulse from './AIAssistantPulse'
import CreateProjectWizard from './CreateProjectWizard'

const navItems = [
  { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { path: '/kanban', icon: 'grid_view', label: 'Team Board' },
  { path: '/team', icon: 'groups', label: 'Team Management' },
  { path: '/timeline', icon: 'timeline', label: 'Project Timeline' },
  { path: '/progress', icon: 'analytics', label: 'My Progress' },
  { path: '/conflicts', icon: 'crisis_alert', label: 'Conflict Feed' },
  { path: '/github', icon: 'terminal', label: 'GitHub' },
]

export default function DashboardLayout({ children, title = 'ProjectSync' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <div className="bg-[#faf8ff] text-[#131b2e] font-sans h-screen overflow-hidden flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-[280px] bg-white border-r border-[#c7c4d8] flex flex-col py-6 z-40 transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        {/* Logo */}
        <div className="px-6 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#4f46e5] text-white flex items-center justify-center">
            <span className="material-symbols-outlined fill text-xl">hub</span>
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-[#3525cd] tracking-tight">ProjectSync</h1>
            <p className="text-xs text-[#464555] uppercase tracking-wider">Academic Portal</p>
          </div>
        </div>

        {/* New Project Button */}
        <div className="px-4 mb-4">
          <button
            onClick={() => { setShowCreateProject(true); setSidebarOpen(false) }}
            className="w-full bg-[#3525cd] hover:bg-[#4f46e5] active:scale-95 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-all text-sm shadow-sm"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            New Project
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 flex flex-col gap-1">
          {navItems.map(item => {
            const active = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); setSidebarOpen(false) }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 border-l-4
                  ${active
                    ? 'bg-[#e2e7ff] text-[#3525cd] border-[#3525cd] font-bold'
                    : 'text-[#464555] border-transparent hover:bg-[#f2f3ff] hover:text-[#3525cd]'
                  }`}
              >
                <span className={`material-symbols-outlined ${active ? 'fill' : ''}`}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* User Footer */}
        <div className="px-4 pt-4 border-t border-[#c7c4d8] mt-auto">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#eaedff] cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm">AG</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#131b2e] truncate">Dr. Alan Grant</p>
              <p className="text-xs text-[#464555] truncate">Coordinator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:ml-[280px] h-full overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-[#c7c4d8] flex justify-between items-center px-4 md:px-8 h-16 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-[#464555] hover:bg-[#eaedff] rounded-lg" onClick={() => setSidebarOpen(true)}>
              <span className="material-symbols-outlined">menu</span>
            </button>
            <h2 className="font-bold text-lg text-[#131b2e] hidden sm:block">{title}</h2>
          </div>
          <div className="flex items-center gap-2 relative">
            <button className="p-2 text-[#464555] hover:bg-[#eaedff] rounded-full relative transition-colors">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#ba1a1a] rounded-full border border-white" />
            </button>
            <div
              className={`w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-sm font-bold cursor-pointer border-2 transition-colors select-none ${profileOpen ? 'border-[#4f46e5] ring-4 ring-[#4f46e5]/10' : 'border-transparent'}`}
              onClick={() => setProfileOpen(!profileOpen)}
            >
              AG
            </div>

            {/* Profile Dropdown */}
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                <div className="absolute top-12 right-0 w-60 bg-white rounded-2xl border border-[#e2e8f0] shadow-xl z-50 overflow-hidden transform origin-top-right transition-all">
                  <div className="p-4 border-b border-[#f1f5f9]">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center font-bold text-base shrink-0">AG</div>
                      <div>
                        <div className="text-sm font-semibold text-[#1e293b]">Dr. Alan Grant</div>
                        <div className="text-xs text-[#94a3b8] mt-0.5">Project Coordinator</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 p-2 bg-[#f8fafc] rounded-lg mt-1">
                      <div className="w-7 h-7 rounded-md bg-[#eef2ff] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-sm text-[#4f46e5]">alternate_email</span>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-0.5">Username</div>
                        <div className="text-xs font-semibold text-[#334155]">dr.alan_grant</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 bg-[#f8fafc] rounded-lg mt-1.5">
                      <div className="w-7 h-7 rounded-md bg-[#f1f5f9] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-sm text-[#334155]">code</span>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-0.5">GitHub</div>
                        <div className="text-xs font-semibold text-[#334155]">@alan-grant-dev</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group">
                      <div className="w-7 h-7 rounded-md bg-[#f0fdf4] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-[#16a34a]">person</span>
                      </div>
                      <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">View Profile</span>
                    </button>
                    <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#f8fafc] transition-colors group">
                      <div className="w-7 h-7 rounded-md bg-[#eff6ff] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-[#3b82f6]">settings</span>
                      </div>
                      <span className="text-sm text-[#475569] group-hover:text-[#1e293b]">Settings</span>
                    </button>
                  </div>

                  <div className="h-px bg-[#f1f5f9] mx-3 my-1" />

                  <div className="px-3 pb-3 pt-1">
                    <button
                      onClick={() => navigate('/')}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-[#fff5f5] border border-[#fecaca] hover:bg-[#fee2e2] transition-colors group"
                    >
                      <div className="w-7 h-7 rounded-md bg-[#fee2e2] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-[#dc2626]">logout</span>
                      </div>
                      <span className="text-sm font-semibold text-[#dc2626]">Log out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>

      {/* AI Assistant */}
      {showAI && <AIAssistantPulse onClose={() => setShowAI(false)} />}
      <button
        onClick={() => setShowAI(!showAI)}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full ai-gradient-bg shadow-xl flex items-center justify-center hover:shadow-2xl transition-all hover:scale-105 z-50 border-4 border-white"
      >
        <span className="material-symbols-outlined text-white text-2xl">auto_awesome</span>
      </button>

      {/* Create Project Wizard — accessible from any page via sidebar */}
      {showCreateProject && <CreateProjectWizard onClose={() => setShowCreateProject(false)} />}
    </div>
  )
}
