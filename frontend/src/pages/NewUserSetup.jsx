import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'

export default function NewUserSetup() {
  const navigate = useNavigate()
  const { signup, isLoggedIn, authLoading } = useApp()
  const { showToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/projects', { replace: true })
    }
  }, [isLoggedIn, navigate])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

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

    setSubmitting(true)
    try {
      await signup(email.trim(), password)
      showToast('Account created. Check your email if confirmation is enabled.', 'success')
      navigate('/')
    } catch (err) {
      const message = err.message || 'Signup failed'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-surface antialiased relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[48vh] bg-[radial-gradient(circle_at_24%_18%,#c3c0ff_0,transparent_32%),radial-gradient(circle_at_80%_22%,#ffdbcc_0,transparent_28%),linear-gradient(135deg,#faf8ff_0%,#eef2ff_55%,#faf8ff_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[44vh] bg-[linear-gradient(180deg,rgba(250,248,255,0)_0%,#faf8ff_62%)]" />

      <header className="relative z-10 h-16 px-5 sm:px-8 flex items-center justify-between glass-effect border-b border-outline-variant/70">
        <Link to="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary text-white flex items-center justify-center font-extrabold shadow-sm">N</div>
          <div>
            <p className="text-[17px] font-extrabold tracking-tight text-primary">Nexus</p>
            <p className="hidden sm:block text-[11px] font-semibold text-outline -mt-0.5">New account</p>
          </div>
        </Link>
        <Link to="/" className="text-sm font-bold text-primary hover:text-primary-container transition-colors">
          Back to sign in
        </Link>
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
                autoComplete="new-password"
                type="password"
                value={password}
                onChange={event => {
                  setPassword(event.target.value)
                  setError('')
                }}
                placeholder="At least 8 characters"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-secondary">Confirm password</span>
              <input
                className="mt-1.5 h-11 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-sm font-medium text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-fixed"
                autoComplete="new-password"
                type="password"
                value={confirmPassword}
                onChange={event => {
                  setConfirmPassword(event.target.value)
                  setError('')
                }}
                placeholder="Re-enter password"
                required
              />
            </label>

            {error && (
              <div className="rounded-lg border border-error-container bg-error-container px-3 py-2 text-sm font-bold text-on-error-container">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading || submitting}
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
