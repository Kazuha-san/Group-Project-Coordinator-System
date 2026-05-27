import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { API_BASE_URL } from '../services/api'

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
  const { login, oauthLogin, isLoggedIn, authLoading } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [panelVisible, setPanelVisible] = useState(false)
  const apiBase = API_BASE_URL

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/projects', { replace: true })
    }
  }, [isLoggedIn, navigate])

  const handlePasswordSubmit = async (event) => {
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

  const handleEmailContinue = async (event) => {
    event?.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return showToast('Enter an email address', 'error')
    setSubmitting(true)
    try {
      const res = await fetch(`${apiBase}/api/users/check-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = await res.json()
      if (res.ok && data.exists) {
        setShowPassword(true)
      } else {
        navigate('/signup', { state: { email: trimmed } })
      }
    } catch (err) {
      showToast('Unable to check email. Try again later.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOAuthLogin = async (provider) => {
    try {
      await oauthLogin(provider)
    } catch (err) {
      const rawMessage = String(err?.message || '')
      const normalized = rawMessage.toLowerCase()

      if (normalized.includes('redirect') && normalized.includes('allow')) {
        showToast('Google sign-in redirect URL is not allowed in Supabase Auth settings.', 'error')
        return
      }

      if (normalized.includes('provider') && (normalized.includes('disable') || normalized.includes('enabled'))) {
        showToast('Google provider is not enabled in Supabase Auth providers.', 'error')
        return
      }

      if (normalized.includes('supabase env vars are not configured')) {
        showToast('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in frontend environment variables.', 'error')
        return
      }

      showToast(rawMessage || `Could not start ${provider} sign-in.`, 'error')
    }
  }

  const closePanel = () => setPanelVisible(false)

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      closePanel()
    }
  }

  const featurePills = ['AI-powered', 'Team sync', 'GitHub connected']

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf7ff] text-[#0f172a] antialiased">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(147,197,253,0.66),transparent_28%),radial-gradient(circle_at_80%_20%,rgba(196,181,253,0.66),transparent_26%),radial-gradient(circle_at_82%_82%,rgba(34,211,238,0.52),transparent_28%),linear-gradient(135deg,#f5f8ff_0%,#efeaff_46%,#e4fbff_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.4)_0%,rgba(255,255,255,0)_40%,rgba(255,255,255,0.3)_100%)]" />

      <div className="absolute -left-20 top-24 h-56 w-56 rounded-full bg-[#93c5fd]/25 blur-3xl animate-float-slow" />
      <div className="absolute right-[-4rem] top-36 h-72 w-72 rounded-full bg-[#c4b5fd]/25 blur-3xl animate-float-reverse" />
      <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#67e8f9]/20 blur-3xl animate-float-slow" />

      <header className="relative z-10 h-14 px-5 sm:h-16 sm:px-8 flex items-center glass-effect border-b border-white/70 shadow-[0_8px_28px_rgba(37,99,235,0.06)]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 overflow-hidden rounded-[10px] border border-white/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
            <img src="/nexus-logo.png" alt="Nexus" className="h-full w-full object-cover" />
          </div>
          <div>
            <p className="font-[600] text-[15px] tracking-[-0.02em] text-[#0f172a] sm:text-[16px]" style={{ fontFamily: 'Syne, sans-serif' }}>Nexus Connect</p>
            <p className="text-[11px] font-medium text-[#64748b]" style={{ fontFamily: 'DM Sans, sans-serif' }}>AI-powered project coordination</p>
          </div>
        </div>
      </header>

      <main className="relative z-10 min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <section className="w-full max-w-[620px] text-center animate-fade-in">
          <div className="mx-auto relative overflow-hidden rounded-[28px] border border-white/70 bg-white/50 px-5 py-10 shadow-[0_28px_90px_rgba(37,99,235,0.13),0_4px_24px_rgba(124,58,237,0.08)] backdrop-blur-[18px] sm:px-10 sm:py-14">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.7)_0%,rgba(255,255,255,0)_42%)] pointer-events-none" />

            <div className="relative mx-auto mb-6 h-20 w-20 overflow-hidden rounded-[28px] shadow-[0_18px_44px_rgba(37,99,235,0.25)] ring-1 ring-white/80 animate-float-slow sm:h-24 sm:w-24">
              <img src="/nexus-logo.png" alt="Nexus" className="h-full w-full object-cover" />
            </div>

            <p className="inline-flex items-center gap-2 rounded-full border border-[#8bc5ff]/35 bg-white/55 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.24em] text-[#5167cf] shadow-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              <span className="h-2 w-2 rounded-full bg-[#06b6d4] shadow-[0_0_0_6px_rgba(6,182,212,0.14)]" />
              Team coordination system
            </p>

            <h1 className="mt-5 bg-[linear-gradient(90deg,#2563eb_0%,#7c3aed_52%,#06b6d4_100%)] bg-clip-text text-[clamp(42px,7.2vw,66px)] font-black leading-[0.95] tracking-[-0.05em] text-transparent" style={{ fontFamily: 'Syne, sans-serif' }}>
              Nexus Connect
            </h1>

            <p className="mx-auto mt-4 max-w-[32rem] text-[16px] leading-[1.7] text-[#24334d] sm:text-[18px]" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Coordinate the project before it coordinates you.
            </p>

            <div className="mt-8 flex flex-col items-center gap-5">
              <button
                onClick={() => setPanelVisible(true)}
                className="group relative inline-flex h-14 w-full max-w-[240px] items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#5b21b6_0%,#2563eb_100%)] px-8 text-[15px] font-bold text-white shadow-[0_10px_30px_rgba(37,99,235,0.34)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_38px_rgba(37,99,235,0.44)]"
                style={{ fontFamily: 'Syne, sans-serif' }}
              >
                <span className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.26)_0%,transparent_55%)] opacity-80" />
                <span className="relative">Get started</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {featurePills.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-full border border-[#8fc8ff]/30 bg-white/55 px-3 py-1 text-[11px] font-semibold tracking-[0.02em] text-[#5262c7] shadow-sm"
                    style={{ fontFamily: 'DM Sans, sans-serif' }}
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {panelVisible && (
          <div className="fixed left-1/2 bottom-8 transform -translate-x-1/2 w-full max-w-[440px] animate-slide-up z-40">
            <div className="bg-surface-container-lowest/95 border border-outline-variant rounded-2xl shadow-xl p-6 sm:p-7">
              <div className="mb-6">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-outline">Welcome back</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-on-surface">Sign in to Nexus Connect</h2>
                <p className="mt-1 text-sm font-medium text-on-surface-variant">Use your email or a connected provider.</p>
              </div>

              <form className="space-y-4" onSubmit={showPassword ? handlePasswordSubmit : handleEmailContinue}>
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

                {showPassword && (
                  <label className="block">
                    <span className="text-xs font-bold text-secondary">Password</span>
                    <input
                      className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                      autoComplete="current-password"
                      type="password"
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                  </label>
                )}

                <button
                  className="h-11 w-full rounded-lg bg-primary text-white text-sm font-extrabold shadow-md transition hover:bg-primary-container disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  type="submit"
                  disabled={authLoading || submitting}
                >
                  {(authLoading || submitting) && <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                  {showPassword ? 'Sign in' : 'Continue'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-outline-variant" />
                <span className="text-[10px] font-black uppercase tracking-wider text-outline">or</span>
                <div className="h-px flex-1 bg-outline-variant" />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => handleOAuthLogin('google')}
                  className="h-11 rounded-lg bg-white border border-outline-variant text-on-surface font-bold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors shadow-sm"
                >
                  <ProviderIcon provider={'google'} />
                  Continue with Google
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
