import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useProjects } from '../hooks/useProjects.js'
import ProjectCard from '../components/dashboard/ProjectCard.jsx'
import CreateProjectModal from '../components/dashboard/CreateProjectModal.jsx'

function SkeletonCard() {
  return (
    <div className="animate-pulse bg-surface-container-lowest border border-surface-container rounded-xl p-5 soft-shadow">
      <div className="h-4 w-2/3 rounded bg-surface-container mb-3" />
      <div className="h-3 w-full rounded bg-surface-container-low mb-2" />
      <div className="h-3 w-4/5 rounded bg-surface-container-low mb-4" />
      <div className="h-1.5 w-full rounded-full bg-surface-container mb-4" />
      <div className="flex items-center justify-between">
        <div className="h-6 w-6 rounded-lg bg-surface-container" />
        <div className="h-5 w-20 rounded-full bg-surface-container-low" />
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { userId, userProfile, signOut } = useAuth()
  const { projects, loading, error, refetch } = useProjects(userId)
  const [showCreate, setShowCreate] = useState(false)
  const navigate = useNavigate()

  const avatarLetter = (userProfile?.name || userProfile?.email || 'U').charAt(0).toUpperCase()
  
  const ledProjects = projects.filter(p => 
    p.project_members?.some(m => m.users?.id === userId && m.role === 'leader')
  )
  const assignedProjects = projects.filter(p => 
    p.project_members?.some(m => m.users?.id === userId && m.role === 'member')
  )

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-15 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-15 blur-[100px] z-0" />

      {/* Header */}
      <header className="fixed top-0 left-0 w-full h-[64px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-sm font-bold">
            N
          </div>
          <span className="font-headline-md text-[18px] tracking-tight">Nexus</span>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary hidden sm:inline">
            Dashboard
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim rounded-lg px-4 py-2.5 transition-all shadow-md"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Project</span>
          </button>

          <div className="flex items-center gap-2">
            {userProfile?.avatar_url ? (
              <img src={userProfile.avatar_url} alt={userProfile.name} className="w-8 h-8 rounded-lg border border-outline-variant object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xs font-bold text-white">
                {avatarLetter}
              </div>
            )}
            <span className="text-sm font-semibold text-on-surface hidden sm:inline max-w-[120px] truncate">
              {userProfile?.name || 'User'}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="text-xs font-semibold text-outline hover:text-error border border-outline-variant/50 hover:border-error/30 rounded-lg px-2.5 py-1.5 transition-all"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-24 pb-12 relative z-0">
        <div className="mb-8">
          <h1 className="font-headline-xl text-[28px] text-on-surface mb-1">
            Welcome back{userProfile?.name ? `, ${userProfile.name.split(' ')[0]}` : ''} 👋
          </h1>
          <p className="text-body-md text-on-surface-variant">
            Here are your projects. Click one to open the workspace.
          </p>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : error ? (
          <div className="bg-error-container border border-error/30 rounded-xl px-6 py-5 text-center">
            <p className="text-sm font-bold text-error mb-1">Failed to load projects</p>
            <p className="text-xs text-error/70 mb-4 font-medium">{error}</p>
            <button
              onClick={refetch}
              className="text-xs font-semibold text-error border border-error/30 hover:bg-error/10 rounded-lg px-4 py-2 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4">🚀</div>
            <h2 className="font-headline-lg text-on-surface mb-2">No projects yet</h2>
            <p className="text-body-md text-on-surface-variant mb-6 max-w-sm">
              Create your first project to start coordinating with your team using Nexus.
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim rounded-lg px-6 py-3 transition-all shadow-md"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Create Your First Project
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {ledProjects.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-on-surface mb-4">Your projects</h2>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {ledProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      currentUserId={userId}
                      onClick={() => navigate(`/project/${project.id}`, { state: { forceLeader: true } })}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {assignedProjects.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-on-surface mb-4">Projects assigned to you</h2>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {assignedProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      currentUserId={userId}
                      onClick={() => navigate(`/project/${project.id}`, { state: { forceLeader: false } })}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Project Modal */}
      {showCreate && (
        <CreateProjectModal
          currentUserId={userId}
          onClose={() => setShowCreate(false)}
          onSuccess={() => {
            setShowCreate(false)
            refetch()
          }}
        />
      )}
    </div>
  )
}
