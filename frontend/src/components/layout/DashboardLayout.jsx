import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import UserDropdown from '@/components/common/UserDropdown'
import Notifications from '@/components/common/Notifications'
import CreateProjectWizard from '@/components/common/CreateProjectWizard'
import AIAssistantPulse from '@/components/common/AIAssistantPulse'
import { useApp } from '@/contexts/AppContext'

export default function DashboardLayout({ children, title = 'Nexus', navItems = [], projectName = '' }) {
  const { user: currentUser } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sidebarCollapsed')) || false
    } catch (e) {
      return false
    }
  })

  useEffect(() => {
    try { localStorage.setItem('sidebarCollapsed', JSON.stringify(collapsed)) } catch (e) {}
  }, [collapsed])

  return (
    <div className="bg-[#faf8ff] text-[#131b2e] font-sans min-h-screen overflow-x-hidden flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 h-full ${collapsed ? 'w-[72px]' : 'w-[280px]'} bg-white border-r border-[#c7c4d8] flex flex-col py-6 z-40 transition-all duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        {/* Logo */}
        <div className={`${collapsed ? 'justify-center px-0' : 'px-6'} mb-6 flex items-center gap-3`}>
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] flex items-center justify-center">
            <img src="/nexus-logo.png" alt="Nexus" className="h-full w-full object-contain" />
          </div>
          {!collapsed && (
            <div>
              <h1 className="font-extrabold text-lg text-[#3525cd] tracking-tight">Nexus</h1>
              {projectName && <p className="text-xs text-[#464555] truncate max-w-[160px]">{projectName}</p>}
            </div>
          )}
        </div>

        {/* Back to Projects */}
        <div className="px-4 mb-2">
          <button
            onClick={() => navigate('/projects')}
            className="w-full flex items-center gap-2 text-sm font-medium text-[#515f74] hover:text-[#3525cd] hover:bg-[#f2f3ff] px-3 py-2 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            {!collapsed && <span>All Projects</span>}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 flex flex-col gap-1">
          {navItems.map(item => {
            const active = location.pathname.includes(item.path)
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
                {!collapsed && <span>{item.label}</span>}
                {item.badge && (
                  <span className="ml-auto text-xs font-bold bg-[#ffdad6] text-[#93000a] px-2 py-0.5 rounded-full">{item.badge}</span>
                )}
              </button>
            )
          })}
        </nav>

        {/* User Footer */}
        <div className="px-4 pt-4 border-t border-[#c7c4d8] mt-auto">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#eaedff] cursor-pointer" onClick={() => navigate('/profile')}>
            <div className="w-10 h-10 rounded-full bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm">{currentUser.initials}</div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#131b2e] truncate">{currentUser.name}</p>
                <p className="text-xs text-[#464555] truncate">{currentUser.role}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col h-full overflow-hidden ${collapsed ? 'md:ml-[72px]' : 'md:ml-[280px]'}`}>
        {/* Top Bar */}
        <header className="bg-white border-b border-[#c7c4d8] flex justify-between items-center px-4 md:px-8 h-16 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-[#464555] hover:bg-[#eaedff] rounded-lg" onClick={() => setSidebarOpen(true)}>
              <span className="material-symbols-outlined">menu</span>
            </button>
            <button className="hidden md:inline-flex p-2 text-[#464555] hover:bg-[#eaedff] rounded-lg" onClick={() => setCollapsed(c => !c)} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <span className="material-symbols-outlined">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
            </button>
            <h2 className="font-bold text-lg text-[#131b2e] hidden sm:block">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Notifications />
            <UserDropdown user={currentUser} />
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
        <span className="material-symbols-outlined text-white text-2xl">{showAI ? 'close' : 'auto_awesome'}</span>
      </button>

      {/* Create Project Wizard */}
      {showCreateProject && <CreateProjectWizard onClose={() => setShowCreateProject(false)} />}
    </div>
  )
}
