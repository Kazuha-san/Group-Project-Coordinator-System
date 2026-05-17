import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../components/ui/ToastProvider.jsx'
import { supabase } from '../lib/supabase.js'

export default function LoginPage() {
  const { user, userProfile, isLoading, developerBypass } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isLoading && user) {
      navigate(userProfile?.role === 'teammate' ? '/member' : '/dashboard', { replace: true })
    }
  }, [user, userProfile, isLoading, navigate])

  const handleLogin = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    })
    if (error) {
      console.error('Login error:', error.message)
      addToast(`Sign-in failed: ${error.message}`, 'error')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading Nexus…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background text-on-surface font-body-md antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4">
      {/* Background Gradient Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-30 blur-[100px] z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-30 blur-[100px] z-0" />

      {/* Header */}
      <header className="fixed top-0 left-0 w-full h-[56px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-sm font-bold">
            N
          </div>
          <span className="font-headline-md text-[18px] tracking-tight">Nexus</span>
        </div>
        <a
          className="text-sm font-semibold text-primary hover:text-on-primary-fixed-variant transition-colors flex items-center gap-1"
          href="#"
        >
          Build with Nexus <span className="material-symbols-outlined text-[16px]">north_east</span>
        </a>
      </header>

      <main className="w-full max-w-[420px] z-10 flex flex-col items-center pt-16 pb-10">
        {/* Hero */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="text-6xl sm:text-7xl font-black tracking-tighter bg-gradient-to-r from-primary via-primary-fixed-dim to-secondary bg-clip-text text-transparent mb-6 drop-shadow-sm select-none">
            Nexus
          </div>

          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-outline-variant" />
            <span className="font-label-md text-outline uppercase tracking-widest text-[10px]">
              AI Project Coordination
            </span>
            <div className="h-px w-8 bg-outline-variant" />
          </div>
          <h1 className="font-headline-xl text-[26px] mb-3 text-on-surface leading-tight font-extrabold">
            Do your best work with your team
          </h1>
          <p className="text-[13px] text-on-surface-variant max-w-[280px] font-medium">
            AI-powered group project coordinator for student teams.
          </p>
        </div>

        {/* Auth Card */}
        <div className="w-full bg-surface-container-lowest rounded-2xl p-6 soft-shadow border border-surface-container flex flex-col gap-4">
          <div className="text-center mb-2">
            <h2 className="text-sm font-bold text-on-surface">Sign in to your account</h2>
            <p className="text-xs text-outline font-medium mt-0.5">Choose your preferred login provider</p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => handleLogin('google')}
              className="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-on-surface font-bold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors shadow-sm"
            >
              <svg fill="none" height="18" viewBox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4" />
                <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853" />
                <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z" fill="#FBBC05" />
                <path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335" />
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() => handleLogin('github')}
              className="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-on-surface font-bold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors shadow-sm"
            >
              <svg className="w-5 h-5 text-on-surface" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              Continue with GitHub
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  developerBypass()
                  navigate('/dashboard')
                }}
                className="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-outline font-bold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors shadow-sm"
              >
                Developer Bypass
              </button>
            </div>
          </div>

          <p className="text-[11px] text-outline text-center leading-relaxed mt-2 font-medium">
            By continuing, you agree to our{' '}
            <a className="underline hover:text-on-surface-variant font-bold" href="#">Terms</a>{' '}
            and{' '}
            <a className="underline hover:text-on-surface-variant font-bold" href="#">Privacy Policy</a>
          </p>
        </div>
      </main>
    </div>
  )
}

