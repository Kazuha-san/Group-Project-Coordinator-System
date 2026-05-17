import { useEffect, useState } from 'react'
import { useProgress } from './hooks/useProgress.js'
import GlobalProgressView from './components/dashboard/GlobalProgressView.jsx'
import LocalProgressView from './components/dashboard/LocalProgressView.jsx'
import { supabase } from './lib/supabase.js'
import DesignApp from './design_app.jsx'

/**
 * App.jsx — Top-level auth gate and progress dashboard wrapper.
 * Pass ?project_id=<uuid> in the URL during development.
 */
function AuthenticatedApp({ currentUserId, onSwitchToDesign }) {
  const params = new URLSearchParams(window.location.search)
  const projectId = params.get('project_id') || ''
  const initialConflictId = params.get('conflict_id') || ''
  const progress = useProgress(projectId, currentUserId)

  if (!projectId) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="text-center space-y-3 max-w-md">
          <div className="text-4xl">📈</div>
          <h1 className="text-xl font-semibold text-slate-200">The project</h1>
          <p className="text-sm text-slate-500">
            Append <span className="bg-slate-800 px-1 rounded text-slate-300">?project_id=YOUR_UUID</span> to the URL to load a project.
          </p>
          <div style={{ marginTop: 20 }}>
            <button
              type="button"
              onClick={onSwitchToDesign}
              className="rounded-full border border-cyan-500 bg-cyan-950/40 px-4 py-2 text-sm font-medium text-cyan-300 shadow-lg transition-colors hover:bg-cyan-900"
            >
              Go to Design Showcase
            </button>
          </div>
        </div>
      </div>
    )
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (progress.loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-cyan-400/40 border-t-cyan-300 animate-spin" />
          <p className="text-sm text-slate-400">Loading progress dashboard…</p>
        </div>
      </div>
    )
  }

  if (progress.error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-lg w-full rounded-2xl border border-rose-500/30 bg-rose-950/40 p-6 text-center">
          <p className="text-sm font-semibold text-rose-300 mb-1">Failed to load the project</p>
          <p className="text-xs text-rose-200/70">{progress.error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="fixed right-4 top-4 z-20 flex gap-2">
        <button
          type="button"
          onClick={onSwitchToDesign}
          className="rounded-full border border-cyan-500 bg-cyan-950/40 px-4 py-2 text-sm font-medium text-cyan-300 shadow-lg transition-colors hover:bg-cyan-900"
        >
          Design Showcase
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full border border-slate-700 bg-slate-900/90 px-4 py-2 text-sm font-medium text-slate-200 shadow-lg shadow-black/20 transition-colors hover:bg-slate-800"
        >
          Log out
        </button>
      </div>
      {progress.isLeader || !currentUserId ? (
        <GlobalProgressView
          project={progress.project}
          members={progress.members}
          projectId={projectId}
          tasks={progress.tasks}
          projectProgress={progress.projectProgress}
          memberStats={progress.memberStats}
          deadlineHealth={progress.deadlineHealth}
          githubSnapshot={progress.githubSnapshot}
          activityTimeline={progress.activityTimeline}
          activitySeries={progress.activitySeries}
          heatmap={progress.heatmap}
          currentUserId={currentUserId}
          isLeader={progress.isLeader || !currentUserId}
          initialConflictId={initialConflictId}
          onRefresh={progress.refetch}
        />
      ) : (
        <LocalProgressView
          project={progress.project}
          members={progress.members}
          projectId={projectId}
          currentUserId={currentUserId}
          isLeader={progress.isLeader}
          initialConflictId={initialConflictId}
          tasks={progress.tasks}
          projectProgress={progress.projectProgress}
          memberStats={progress.memberStats}
          deadlineHealth={progress.deadlineHealth}
          githubSnapshot={progress.githubSnapshot}
          activitySeries={progress.activitySeries}
          heatmap={progress.heatmap}
          onRefresh={progress.refetch}
        />
      )}
    </div>
  )
}

function LoginScreen({ onGoogleLogin, onGithubLogin, authError }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_32%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)] flex items-center justify-center px-4 text-slate-100">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-black/30 backdrop-blur-xl">
        <div className="mb-6 space-y-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/15 text-2xl">📈</div>
          <h1 className="text-2xl font-semibold text-slate-50">Sign in to continue</h1>
          <p className="text-sm text-slate-400">Use your Google or GitHub account to open the coordinator dashboard.</p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onGoogleLogin}
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
          >
            Continue with Google
          </button>
          <button
            type="button"
            onClick={onGithubLogin}
            className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800"
          >
            Continue with GitHub
          </button>
        </div>

        {authError && (
          <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {authError}
          </p>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [authState, setAuthState] = useState({ status: 'loading', userId: '', token: '', error: '' })
  const [viewMode, setViewMode] = useState('design') // default to the full UI designs dashboard

  useEffect(() => {
    let isMounted = true

    const syncUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const { data, error } = await supabase.auth.getUser()

      if (!isMounted) return

      if (error) {
        const isMissingSession = error.message?.includes('Auth session') || error.name === 'AuthSessionMissingError'
        setAuthState({
          status: 'unauthenticated',
          userId: '',
          token: '',
          error: isMissingSession ? '' : (error.message || 'Failed to load session')
        })
        return
      }

      setAuthState({
        status: data.user ? 'authenticated' : 'unauthenticated',
        userId: data.user?.id || '',
        token: session?.access_token || '',
        error: '',
      })
    }

    syncUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return

      setAuthState({
        status: session?.user ? 'authenticated' : 'unauthenticated',
        userId: session?.user?.id || '',
        token: session?.access_token || '',
        error: '',
      })
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const handleLogin = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}`,
      },
    })

    if (error) {
      setAuthState((current) => ({
        ...current,
        status: 'unauthenticated',
        error: error.message || 'Failed to start sign-in',
      }))
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (authState.status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-cyan-400/40 border-t-cyan-300 animate-spin" />
          <p className="text-sm text-slate-400">Checking your session…</p>
        </div>
      </div>
    )
  }

  if (!authState.userId) {
    return (
      <LoginScreen
        onGoogleLogin={() => handleLogin('google')}
        onGithubLogin={() => handleLogin('github')}
        authError={authState.error}
      />
    )
  }

  if (viewMode === 'design') {
    return (
      <DesignApp
        currentUserId={authState.userId}
        sessionToken={authState.token}
        onLogout={handleLogout}
        onSwitchToLive={() => setViewMode('live')}
      />
    )
  }

  return (
    <AuthenticatedApp
      currentUserId={authState.userId}
      onSwitchToDesign={() => setViewMode('design')}
    />
  )
}
