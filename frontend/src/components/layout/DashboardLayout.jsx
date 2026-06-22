import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import UserDropdown from '@/components/common/UserDropdown'
import Notifications from '@/components/common/Notifications'
import CreateProjectWizard from '@/components/common/CreateProjectWizard'
import WhisperPanel from '@/components/common/WhisperPanel'
import InboxPanel from '@/components/common/InboxPanel'
import TokenWidget from '@/components/common/TokenWidget'
import { useApp } from '@/contexts/AppContext'

export default function DashboardLayout({ children, title = 'Nexus', navItems = [], projectName = '', headerActions = null }) {
  const { user: currentUser, unreadWhisperCount, unreadInboxCount, fetchInbox, tokenUsage } = useApp()
  const safeUser = useMemo(() => currentUser || { initials: '??', name: 'Team Member', role: 'Member' }, [currentUser])
  const navigate = useNavigate()
  const location = useLocation()
  const { projectId } = useParams()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [isWhisperOpen, setIsWhisperOpen] = useState(false)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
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

  useEffect(() => {
    fetchInbox()
    const interval = setInterval(fetchInbox, 120000)
    return () => clearInterval(interval)
  }, [fetchInbox])

  // Memoize handlers to prevent unnecessary re-renders of child components
  const handleToggleCollapse = useCallback(() => setCollapsed(c => !c), [])
  const handleSidebarClose = useCallback(() => setSidebarOpen(false), [])
  const handleNavClick = useCallback((path) => {
    navigate(path)
    setSidebarOpen(false)
  }, [navigate])

  // Memoize the sidebar width class to avoid recalculation
  const sidebarWidthClass = useMemo(() => collapsed ? 'w-[72px]' : 'w-[280px]', [collapsed])
  const contentMarginClass = useMemo(() => collapsed ? 'md:ml-[72px]' : 'md:ml-[280px]', [collapsed])

  return (
    <div className="bg-[#faf8ff] text-[#131b2e] font-sans min-h-screen overflow-x-hidden flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={handleSidebarClose} />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 h-full ${sidebarWidthClass} bg-white border-r border-[#c7c4d8] flex flex-col pt-6 pb-2 z-40 transition-all duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        {/* Logo */}
          <div className={`${collapsed ? 'justify-center px-0' : 'px-6'} mb-6 flex items-center gap-3`}>
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] flex items-center justify-center">
            <img src="/nexus-logo.webp" alt="Nexus" className="h-full w-full object-contain" />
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
                onClick={() => handleNavClick(item.path)}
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
          <div className="rounded-lg hover:bg-[#eaedff] cursor-pointer" onClick={() => navigate('/profile')}>
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3 p-2'} w-full`}>
              <div className="w-10 h-10 rounded-full bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm">
                {safeUser.initials}
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#131b2e] truncate">{safeUser.name}</p>
                  <p className="text-xs text-[#464555] truncate">
                    {safeUser.role_badge || safeUser.role || 'Member'}
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="my-3 -mx-4 border-t border-[#94a3b8]" />
          <div className="flex justify-start">
            <TokenWidget projectId={projectId} collapsed={collapsed} tokenUsage={tokenUsage} />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col h-full overflow-hidden ${contentMarginClass}`}>
        {/* Top Bar */}
        <header className="bg-white border-b border-[#c7c4d8] flex justify-between items-center px-4 md:px-8 h-16 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-[#464555] hover:bg-[#eaedff] rounded-lg" onClick={() => setSidebarOpen(true)}>
              <span className="material-symbols-outlined">menu</span>
            </button>
            <button className="hidden md:inline-flex p-2 text-[#464555] hover:bg-[#eaedff] rounded-lg" onClick={handleToggleCollapse} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <span className="material-symbols-outlined">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
            </button>
            <h2 className="font-bold text-lg text-[#131b2e] hidden sm:block">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
            <button 
              onClick={() => setIsWhisperOpen(true)}
              className="relative p-2 text-[#464555] hover:bg-[#eaedff] hover:text-[#3525cd] rounded-full transition-colors flex items-center justify-center"
              title="Whispers"
            >
              <span className="material-symbols-outlined">forum</span>
              {unreadWhisperCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-[#ba1a1a] text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">
                  {unreadWhisperCount > 9 ? '9+' : unreadWhisperCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsInboxOpen(true)}
              className="relative p-2 text-[#464555] hover:bg-[#eaedff] hover:text-[#3525cd] rounded-full transition-colors flex items-center justify-center"
              title="Invites Inbox"
            >
              <span className="material-symbols-outlined">inbox</span>
              {unreadInboxCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-[#ba1a1a] text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">
                  {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
                </span>
              )}
            </button>
            <Notifications />
            <UserDropdown user={currentUser} />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>

      {/* Create Project Wizard */}
      {showCreateProject && <CreateProjectWizard onClose={() => setShowCreateProject(false)} />}
      
      {/* Inbox Panel */}
      <InboxPanel isOpen={isInboxOpen} onClose={() => setIsInboxOpen(false)} />
      
      {/* Whisper Panel */}
      <WhisperPanel isOpen={isWhisperOpen} onClose={() => setIsWhisperOpen(false)} projectId={projectId} />
    </div>
  )
}
