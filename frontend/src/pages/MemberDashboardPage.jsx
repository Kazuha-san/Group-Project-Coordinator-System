import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useProjects } from '../hooks/useProjects.js'
import ProjectCard from '../components/dashboard/ProjectCard.jsx'
import { useState } from 'react'

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">👥</div>
      <h2 className="font-headline-lg text-on-surface mb-2">No member projects yet</h2>
      <p className="text-body-md text-on-surface-variant max-w-md">You don't have any projects assigned. Ask your team leader to invite you to a project or create one if you have permissions.</p>
    </div>
  )
}

export default function MemberDashboardPage() {
  const { userId, userProfile, signOut } = useAuth()
  const { projects, loading, error, refetch } = useProjects(userId)
  const navigate = useNavigate()
  const [sortBy, setSortBy] = useState('recent')

  const avatarLetter = (userProfile?.name || userProfile?.email || 'U').charAt(0).toUpperCase()
  const visibleProjects = [...projects].sort((left, right) => {
    if (sortBy === 'alpha') return (left.name || '').localeCompare(right.name || '')
    return new Date(right.created_at || 0) - new Date(left.created_at || 0)
  })

  const ledProjects = visibleProjects.filter(p => p.leader_id === userId)
  const assignedProjects = visibleProjects.filter(p => p.leader_id !== userId)

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-15 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-15 blur-[100px] z-0" />

      <header className="fixed top-0 left-0 w-full h-[64px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-sm font-bold">N</div>
          <span className="font-headline-md text-[18px] tracking-tight">Nexus</span>
          <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary hidden sm:inline">Member View</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {userProfile?.avatar_url ? (
              <img src={userProfile.avatar_url} alt={userProfile.name} className="w-8 h-8 rounded-lg border border-outline-variant object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xs font-bold text-white">{avatarLetter}</div>
            )}
            <span className="text-sm font-semibold text-on-surface hidden sm:inline max-w-[120px] truncate">{userProfile?.name || 'User'}</span>
            <button type="button" onClick={() => navigate('/dashboard')} className="text-xs font-semibold text-outline hover:text-on-surface border border-outline-variant/50 hover:border-outline rounded-lg px-2.5 py-1.5 transition-all">Leader View</button>
            <button type="button" onClick={signOut} className="text-xs font-semibold text-outline hover:text-error border border-outline-variant/50 hover:border-error/30 rounded-lg px-2.5 py-1.5 transition-all">Logout</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-24 pb-12 relative z-0">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline-xl text-[28px] text-on-surface mb-1">Your assigned projects</h1>
            <p className="text-body-md text-on-surface-variant">Quick access to projects where you're a team member and your assigned work.</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="rounded-md border border-surface-container px-3 py-2 text-sm">
              <option value="recent">Most recent</option>
              <option value="alpha">Alphabetical</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0,1,2].map((i) => (
              <div key={i} className="animate-pulse bg-surface-container-lowest border border-surface-container rounded-xl p-5 soft-shadow" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-error-container border border-error/30 rounded-xl px-6 py-5 text-center">
            <p className="text-sm font-bold text-error mb-1">Failed to load projects</p>
            <p className="text-xs text-error/70 mb-4 font-medium">{error}</p>
            <button onClick={refetch} className="text-xs font-semibold text-error border border-error/30 hover:bg-error/10 rounded-lg px-4 py-2 transition-colors">Try Again</button>
          </div>
        ) : projects.length === 0 ? (
          <EmptyState />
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
                      onClick={() => navigate(`/project/${project.id}`)}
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
                      onClick={() => navigate(`/project/${project.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
