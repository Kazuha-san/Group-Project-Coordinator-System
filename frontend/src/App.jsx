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
      <div className="min-h-screen bg-background flex items-center justify-center px-4 text-on-surface">
        <div className="text-center space-y-4 max-w-md bg-surface-container-lowest p-8 rounded-2xl soft-shadow border border-surface-container">
          <div className="text-4xl">📊</div>
          <h1 className="font-headline-lg text-on-surface">Select a Project</h1>
          <p className="text-body-md text-on-surface-variant leading-relaxed">
            Please append <span className="bg-surface-container-low px-2 py-0.5 rounded font-mono text-primary text-xs">?project_id=YOUR_UUID</span> to the URL to load a project dashboard.
          </p>
          <div className="pt-4">
            <button
              type="button"
              onClick={onSwitchToDesign}
              className="w-full bg-gradient-to-r from-primary to-surface-tint text-on-primary font-label-md text-label-md py-3 px-6 rounded-lg hover:scale-[1.02] active:scale-[0.98] transition-transform shadow-md"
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
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading progress dashboard…</p>
        </div>
      </div>
    )
  }

  if (progress.error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-lg w-full rounded-xl border border-error-container bg-surface-container-lowest p-6 text-center soft-shadow">
          <p className="font-headline-md text-error mb-2">Failed to load project</p>
          <p className="text-body-md text-on-surface-variant">{progress.error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <div className="fixed right-4 top-4 z-20 flex gap-2">
        <button
          type="button"
          onClick={onSwitchToDesign}
          className="rounded-full border border-primary bg-primary-fixed text-primary font-label-md px-4 py-2 hover:bg-primary hover:text-on-primary transition-colors soft-shadow"
        >
          Design Showcase
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md px-4 py-2 hover:bg-surface-container-low transition-colors soft-shadow"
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
    <div className="bg-background text-on-surface font-body-md antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4">
      {/* Background Gradient Blobs for depth */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-30 blur-[100px] z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-30 blur-[100px] z-0"></div>

      {/* Minimal Header for Entry flow */}
      <header className="fixed top-0 left-0 w-full h-[56px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3">
          <img
            alt="ProjectSync Logo"
            className="w-8 h-8 rounded-lg object-cover"
            src="https://lh3.googleusercontent.com/aida/ADBb0ujbFg2pyWBSzqTbd3kyIMbw-Na50v2UmWyQmXNO90zR7Hbsgj5SNLg4iyaaagh2tecqFPJplfxuq5LoC4NsC7PetjF1mPtxli2bN2IET3Z1R557BvDvd09ehU4FXW7nJfpzN60Y3HFcKi_FMHJWxB1gx-_YiySWmhcaAxhG-Btz3Xz-b-LyTtP02C_Kn8jtQtjNyH1rzFcjCKRG_i7EOeSP60GeSorxfu4fONRtRTJOe60QmoTfrDl5iU2J"
          />
          <span className="font-headline-md text-[18px] tracking-tight">Nexus</span>
        </div>
        <a
          className="text-sm font-semibold text-primary hover:text-on-primary-fixed-variant transition-colors flex items-center gap-1"
          href="#"
        >
          Build with Nexus <span className="material-symbols-outlined text-[16px]">north_east</span>
        </a>
      </header>

      <main className="w-full max-w-[420px] z-10 flex flex-col items-center pt-20 pb-10">
        {/* Hero Copy */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-outline-variant"></div>
            <span className="font-label-md text-outline uppercase tracking-widest text-[10px]">
              AI Project Coordination
            </span>
            <div className="h-px w-8 bg-outline-variant"></div>
          </div>
          <h1 className="font-headline-xl text-[30px] mb-3 text-on-surface">Do your best work with your team</h1>
          <p className="text-[13px] text-on-surface-variant max-w-[280px]">
            AI-powered group project coordinator for student teams.
          </p>

          {/* Social Proof */}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex -space-x-3">
              <img
                alt="Avatar 1"
                className="w-8 h-8 rounded-full border-2 border-background object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCE_AIn8e3Wc2qtX3xYePo7PoCK9NWI2V0OS6LPJ53WxwE9-2DlzUlIiaGeLOfkPipzrVlWOZPtUF5-cAly2hM_cu5DX759xif9TZOH9uRI3j9Y6z6O-N9rVPrqv_dwESpZs6skOcGnQSIBCNmmTx5p_IuRafZexLgypkFz7od2-J1_f2I8_CL_89DwzU7olfSmQvST4x83LuuoCLVuVaunOqzRvM1LBTqdDhierSEz55ctV2_OI5-fZkBL4Lv6Cy2SKWEW0QH8Ct8W"
              />
              <img
                alt="Avatar 2"
                className="w-8 h-8 rounded-full border-2 border-background object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuARAJ71Hnw8LoUZ2kNNid0nHnk9rEqCEUOm4btqHT-Z2dVLV9J5c4RpLuOb6uzi5MKHERgoUDnE6z3UvcTVGaA57xuJuNUz1jnH3UIbn8eHAjQcu2lUyX7wLUSQXYjgFiUUMeJqS3YOTO2CXWpjoFzbHDPN7840ElyjeRG1h1kihbNRVeGofOCee1roJOc4xBGikmOo3BorI4r4qEGcOquLnj3dSejN9vPH3XBiZV89-GR-ePcRa7tEPgRQGvW4IVPMo9i-qhaCMMzV"
              />
              <img
                alt="Avatar 3"
                className="w-8 h-8 rounded-full border-2 border-background object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhaPY5Gpsst74N71T8E1VrB0K0mVd5EgL4oWD9HC3nmsTW5OWkF5lbW0OKQzw_GXJwW6pwdCRS1jzqlXUxL6wyud8FVkb_u0Bv3YAlGY1rLbz9wYFik8G3RSs31S_QLQBOl3cqLXXoxx9lPo8pqwzwxCc2CKuRgimsHcIj9uB4oD8RTQ_11KFGOBngdjtBic0o16Kx0XEhCInLyjN-BIc-1Wetqb-ItLh2_4K3dHBR4Gu5KF6yAANqumiyDvMtYTqt5p_a3GKSPQS9"
              />
              <img
                alt="Avatar 4"
                className="w-8 h-8 rounded-full border-2 border-background object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3TFX52SPRET0zK3XZtO8116eX6y6g6kOkeUUME_zflYHwF30wOjN4wnshnb03t9yQJYgiRe7vUVRnPKmR5g6XEYxSyr06tJxzk7f1ThHaddBDJhT0cSp3Wtx_r1uCwRzLRh4AlASYHlp56SWbD4DeU94WY1khhq2VCqY7eO1u0C86nPtOeh_rDudhvxOaBs77HPWS5nlGNzCJe8DfeNtdkW81tQNyKOXp6hBi-yUS9_u0hfF-Hux6tlI93Ux4thJo8B5h46fGwDzj"
              />
            </div>
            <span className="text-xs font-medium text-on-surface-variant">2,400+ students</span>
          </div>
        </div>

        {/* Auth Bento Card */}
        <div className="w-full bg-surface-container-lowest rounded-xl p-6 soft-shadow border border-surface-container flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <input
              aria-label="Email Address"
              className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-sm placeholder:text-outline transition-all"
              placeholder="Enter your email address"
              type="email"
              disabled
            />
            <button
              type="button"
              className="w-full h-12 rounded-lg bg-surface-variant text-outline font-semibold text-sm flex items-center justify-center transition-transform hover:scale-[1.02] cursor-not-allowed"
              disabled
            >
              Continue with email
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-surface-container-high"></div>
            <span className="text-xs text-outline font-medium uppercase">or</span>
            <div className="flex-1 h-px bg-surface-container-high"></div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onGoogleLogin}
              className="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-on-surface font-semibold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors"
            >
              <svg fill="none" height="18" viewBox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z"
                  fill="#4285F4"
                ></path>
                <path
                  d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z"
                  fill="#34A853"
                ></path>
                <path
                  d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29H0.957275V9.62182C0.347727 10.8286 0 12.18 0 13.6218V13.6218L3.96409 10.71Z"
                  fill="#FBBC05"
                ></path>
                <path
                  d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z"
                  fill="#EA4335"
                ></path>
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={onGithubLogin}
              className="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-on-surface font-semibold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors"
            >
              <svg className="w-5 h-5 text-on-surface" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
              </svg>
              Continue with GitHub
            </button>
          </div>

          {authError && (
            <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-50 p-4 text-sm text-rose-800">
              {authError}
            </p>
          )}

          <p className="text-[11px] text-outline text-center leading-relaxed mt-2">
            By continuing, you agree to our{' '}
            <a className="underline hover:text-on-surface-variant" href="#">
              Terms
            </a>{' '}
            and{' '}
            <a className="underline hover:text-on-surface-variant" href="#">
              Privacy Policy
            </a>
          </p>
        </div>
      </main>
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
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Checking your session…</p>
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
