import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { supabase } from '../lib/supabase'
import { userApi } from '../services/api'
import { useToast } from '../contexts/ToastContext.jsx'
// ThemeToggle removed from header to simplify auth flow

export default function NewUserSetup() {
  const navigate = useNavigate()
  const { user, signup, login, updateProfile, changePassword, markAccountSetupComplete, authLoading, isLoggedIn } = useApp()
  const { showToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Determine if this page was opened as an account completion step
  // (for OAuth users who need to set display name / password)
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const queryEmail = params.get('email') || ''
  const needsSetup = params.get('setup') === '1' || location?.state?.needsSetup

  useEffect(() => {
    if (queryEmail) {
      setEmail(queryEmail)
      return
    }

    if (needsSetup && user?.email) {
      setEmail(user.email)
    }
  }, [needsSetup, queryEmail, user?.email])

  // Prefill email if passed via navigation state
  useEffect(() => {
    if (location?.state?.email) setEmail(location.state.email)
  }, [location])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setInfoMessage('')

    if (!email.trim()) {
      setError('Please enter your email address')
      showToast('Please enter your email address', 'error')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      showToast('Passwords do not match', 'error')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      showToast('Password must be at least 8 characters', 'error')
      return
    }

    if (!username || username.trim().length < 2) {
      setError('Please choose a display name')
      showToast('Please choose a display name', 'error')
      return
    }

    setSubmitting(true)
    try {
      if (needsSetup) {
        // Completed account for an OAuth-created user: update profile and optionally set password
        try {
          await userApi.updateProfile(null, { name: username.trim() })
        } catch (err) {
          console.warn('userApi.updateProfile failed, falling back to context updateProfile', err)
          await updateProfile({ name: username.trim() })
        }
        if (password && password.length >= 8) {
          await changePassword(null, password)
        }
        await markAccountSetupComplete({ name: username.trim() })
        showToast('Account setup complete.', 'success')
        navigate('/projects', { replace: true })
      } else {
        // Regular email/password signup flow
        const displayName = username.trim()
        await signup(email.trim(), password, {
          name: displayName,
          account_setup_complete: true,
        })
        // Immediately sign the user in and set the chosen display name.
        // If email confirmation is required, login can fail until the inbox link is used.
        let signedIn = false
        try {
          await login(email.trim(), password)
          await userApi.syncProfile()
          await updateProfile({ name: displayName })
          signedIn = true
        } catch (innerErr) {
          const msg = String(innerErr?.message || '').toLowerCase()
          const needsEmailConfirmation =
            msg.includes('email not confirmed') ||
            msg.includes('email_not_confirmed') ||
            msg.includes('confirm your email')

          if (needsEmailConfirmation) {
            setInfoMessage('Account created. Please check your email and confirm your account, then sign in.')
            showToast('Account created. Please confirm your email, then sign in.', 'success')
            return
          }

          console.warn('Post-signup signin/profile update failed:', innerErr)
          throw innerErr
        }

        if (signedIn) {
          try {
            await supabase.auth.updateUser({ data: { account_setup_complete: true } })
          } catch (metadataErr) {
            console.warn('Failed to mark account setup complete:', metadataErr)
          }
          showToast('Account created successfully.', 'success')
          navigate('/projects', { replace: true })
        }
      }
    } catch (err) {
      const message = err.message || 'Signup failed'
      if (/session|jwt|token/i.test(message)) {
        const sessionError = 'Session expired, please sign in again.'
        setError(sessionError)
        showToast(sessionError, 'error')
        navigate('/', { replace: true })
      } else {
        setError(message)
        showToast(message, 'error')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleBackToSignIn = async () => {
    try {
      await supabase.auth.signOut({ scope: 'global' })
    } catch (err) {
      console.warn('Failed to sign out while leaving setup flow:', err)
    } finally {
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-surface antialiased relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[48vh] bg-[radial-gradient(circle_at_24%_18%,#c3c0ff_0,transparent_32%),radial-gradient(circle_at_80%_22%,#ffdbcc_0,transparent_28%),linear-gradient(135deg,#faf8ff_0%,#eef2ff_55%,#faf8ff_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[44vh] bg-[linear-gradient(180deg,rgba(250,248,255,0)_0%,#faf8ff_62%)]" />

      <header className="relative z-10 h-16 px-5 sm:px-8 flex items-center justify-between glass-effect border-b border-outline-variant/70">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg overflow-hidden shadow-sm">
            <img src="/nexus-logo.webp" alt="Nexus" className="h-9 w-9 object-cover" />
          </div>
          <div>
            <p className="text-[17px] font-extrabold tracking-tight text-primary">Nexus Connect</p>
            <p className="hidden sm:block text-[11px] font-semibold text-outline -mt-0.5">New account</p>
          </div>
          </Link>
        </div>
        <button type="button" onClick={handleBackToSignIn} className="text-sm font-bold text-primary hover:text-primary-container transition-colors">
          Back to sign in
        </button>
      </header>

      <main className="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-8">
        <section className="w-full max-w-[460px] animate-slide-up">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined">person_add</span>
            </div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-outline">Join Nexus</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-on-surface">Create your workspace login</h1>
            <p className="mt-2 text-sm font-medium text-on-surface-variant">
              Use the email you want connected to your project team.
            </p>
          </div>

          <form className="bg-white/95 border border-outline-variant rounded-2xl shadow-xl p-6 sm:p-7 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-xs font-bold text-secondary">Email</span>
              <input
                className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed disabled:opacity-70"
                autoComplete="email"
                type="email"
                value={email}
                onChange={event => {
                  setEmail(event.target.value)
                  setError('')
                  setInfoMessage('')
                }}
                placeholder="Enter email address"
                disabled={needsSetup}
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-secondary">Display name</span>
              <input
                className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                autoComplete="name"
                type="text"
                value={username}
                onChange={event => setUsername(event.target.value)}
                placeholder="Enter Username"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-secondary">Password</span>
              <div className="relative mt-1.5">
                <input
                  className="h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 pr-11 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                  autoComplete="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={event => {
                    setPassword(event.target.value)
                    setError('')
                    setInfoMessage('')
                  }}
                  placeholder="At least 8 characters"
                  required
                />
                {password && (
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface transition hover:bg-surface/70"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <span className="material-symbols-outlined text-base">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                )}
              </div>
              {password && (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) && (
                <p className="mt-2 text-xs text-on-surface-variant">
                  Password should contain letters, numbers, and symbols.
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-bold text-secondary">Confirm password</span>
              <div className="relative mt-1.5">
                <input
                  className="h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 pr-11 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                  autoComplete="new-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={event => {
                    setConfirmPassword(event.target.value)
                    setError('')
                    setInfoMessage('')
                  }}
                  placeholder="Re-enter password"
                  required
                />
                {confirmPassword && (
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface transition hover:bg-surface/70"
                    onClick={() => setShowConfirmPassword(prev => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    <span className="material-symbols-outlined text-base">
                      {showConfirmPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                )}
              </div>
            </label>

            {infoMessage && (
              <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm font-semibold text-[#166534]">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-error-container bg-error-container px-3 py-2 text-sm font-bold text-on-error-container">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading || submitting || (needsSetup && !isLoggedIn)}
              className="h-11 w-full rounded-lg bg-primary text-white text-sm font-extrabold shadow-md transition hover:bg-primary-container disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {(authLoading || submitting) && <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
              Create account
            </button>

            <p className="text-center text-xs font-medium text-on-surface-variant">
              Already have an account?{' '}
              <Link className="font-extrabold text-primary hover:text-primary-container" to="/">
                Sign in
              </Link>
            </p>
          </form>
        </section>
      </main>
    </div>
  )
}
