import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'

function ProviderIcon({ provider }) {
  if (provider === 'google') {
    return (
      <svg fill="none" height="18" viewBox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
        <path d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4" />
        <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853" />
        <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z" fill="#FBBC05" />
        <path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335" />
      </svg>
    )
  }

  return (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

export default function LoginPage() {
  const { login, oauthLogin, developerBypass, isLoggedIn, authLoading } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const showDeveloperBypass = import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEV_BYPASS !== 'false'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/projects', { replace: true })
    }
  }, [isLoggedIn, navigate])

  const handleEmailLogin = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      showToast('Welcome back to Nexus.', 'success')
    } catch (err) {
      showToast(err.message || 'Sign-in failed. Check your email and password.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOAuthLogin = async (provider) => {
    try {
      await oauthLogin(provider)
    } catch (err) {
      showToast(err.message || `Could not start ${provider} sign-in.`, 'error')
    }
  }

  const handleDeveloperBypass = async () => {
    await developerBypass()
    showToast('Local developer session started.', 'info')
  }

  return (
    <div className="min-h-screen bg-background text-on-surface antialiased relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[52vh] bg-[radial-gradient(circle_at_20%_20%,#c3c0ff_0,transparent_32%),radial-gradient(circle_at_82%_18%,#d5e3fc_0,transparent_30%),linear-gradient(135deg,#faf8ff_0%,#eef2ff_52%,#faf8ff_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[44vh] bg-[linear-gradient(180deg,rgba(250,248,255,0)_0%,#faf8ff_62%)]" />

      <header className="relative z-10 h-16 px-5 sm:px-8 flex items-center justify-between glass-effect border-b border-outline-variant/70">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary text-white flex items-center justify-center font-extrabold shadow-sm">N</div>
          <div>
            <p className="text-[17px] font-extrabold tracking-tight text-primary">Nexus</p>
            <p className="hidden sm:block text-[11px] font-semibold text-outline -mt-0.5">AI Project Coordination</p>
          </div>
        </div>
        <Link to="/signup" className="text-sm font-bold text-primary hover:text-primary-container transition-colors">
          Create account
        </Link>
      </header>

      <main className="relative z-10 min-h-[calc(100vh-4rem)] grid lg:grid-cols-[1.04fr_0.96fr] items-center gap-8 px-5 sm:px-8 lg:px-14 py-8">
        <section className="max-w-3xl mx-auto lg:mx-0 animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-white/75 px-3 py-1.5 text-xs font-bold text-secondary shadow-sm">
            <span className="material-symbols-outlined text-[16px] text-primary">auto_awesome</span>
            Built for student teams
          </div>
          <h1 className="mt-6 max-w-2xl text-[42px] sm:text-[56px] lg:text-[68px] leading-[0.96] font-black tracking-tight text-on-background">
            Coordinate the project before it coordinates you.
          </h1>
          <p className="mt-5 max-w-xl text-base sm:text-lg leading-7 text-on-surface-variant font-medium">
            Sign in to manage tasks, teammates, GitHub progress, conflicts, and AI guidance from one focused workspace.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
            {[
              ['task_alt', 'Tasks', 'Track ownership'],
              ['hub', 'GitHub', 'Monitor progress'],
              ['psychology', 'AI', 'Spot blockers'],
            ].map(([icon, label, text]) => (
              <div key={label} className="rounded-xl bg-white/80 border border-outline-variant/70 p-4 shadow-sm animate-slide-up">
                <span className="material-symbols-outlined text-primary text-[22px]">{icon}</span>
                <p className="mt-2 text-sm font-extrabold text-on-surface">{label}</p>
                <p className="text-xs font-semibold text-outline mt-0.5">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="w-full max-w-[440px] mx-auto animate-slide-up">
          <div className="bg-surface-container-lowest/95 border border-outline-variant rounded-2xl shadow-xl p-6 sm:p-7">
            <div className="mb-6">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-outline">Welcome back</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-on-surface">Sign in to Nexus</h2>
              <p className="mt-1 text-sm font-medium text-on-surface-variant">Use your email or a connected provider.</p>
            </div>

            <form className="space-y-4" onSubmit={handleEmailLogin}>
              <label className="block">
                <span className="text-xs font-bold text-secondary">Email</span>
                <input
                  className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                  autoComplete="email"
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="you@university.edu"
                  required
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-secondary">Password</span>
                <input
                  className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                  autoComplete="current-password"
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </label>

              <button
                className="h-11 w-full rounded-lg bg-primary text-white text-sm font-extrabold shadow-md transition hover:bg-primary-container disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                type="submit"
                disabled={authLoading || submitting}
              >
                {(authLoading || submitting) && <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                Continue
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-outline-variant" />
              <span className="text-[10px] font-black uppercase tracking-wider text-outline">or</span>
              <div className="h-px flex-1 bg-outline-variant" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {['google', 'github'].map(provider => (
                <button
                  key={provider}
                  type="button"
                  onClick={() => handleOAuthLogin(provider)}
                  className="h-11 rounded-lg bg-white border border-outline-variant text-on-surface font-bold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors shadow-sm capitalize"
                >
                  <ProviderIcon provider={provider} />
                  {provider}
                </button>
              ))}
            </div>

            {showDeveloperBypass && (
              <button
                type="button"
                onClick={handleDeveloperBypass}
                className="mt-3 h-11 w-full rounded-lg bg-surface-container-low border border-primary text-primary font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">terminal</span>
                Local developer bypass
              </button>
            )}

            <p className="mt-5 text-center text-xs font-medium text-on-surface-variant">
              New here?{' '}
              <Link className="font-extrabold text-primary hover:text-primary-container" to="/signup">
                Create your account
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
