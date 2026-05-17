import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../components/ui/ToastProvider.jsx'

export default function AccountSetupPage() {
  const { userProfile, updateProfile, signOut } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [githubUsername, setGithubUsername] = useState('')
  const [displayName, setDisplayName] = useState(userProfile?.name || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!githubUsername.trim()) {
      setError('GitHub username is required to use Nexus')
      return
    }

    setSubmitting(true)
    try {
      const data = { github_username: githubUsername.trim() }
      if (displayName.trim()) {
        data.name = displayName.trim()
      }
      await updateProfile(data)
      addToast('Profile updated successfully', 'success')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Failed to update profile')
      addToast(err.message || 'Failed to update profile', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-background text-on-surface font-body-md antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4">
      {/* Background blobs */}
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
        <button
          type="button"
          onClick={signOut}
          className="text-sm font-semibold text-outline hover:text-on-surface transition-colors"
        >
          Sign out
        </button>
      </header>

      <main className="w-full max-w-[460px] z-10 flex flex-col items-center pt-16 pb-10">
        {/* Hero */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-2xl font-bold mb-5 shadow-lg">
            🎉
          </div>
          <h1 className="font-headline-xl text-[26px] mb-3 text-on-surface leading-tight font-extrabold">
            Welcome to Nexus!
          </h1>
          <p className="text-[13px] text-on-surface-variant max-w-[320px] font-medium">
            Let's finish setting up your account. We need your GitHub username to connect your contributions.
          </p>
        </div>

        {/* Setup form */}
        <div className="w-full bg-surface-container-lowest rounded-2xl p-6 soft-shadow border border-surface-container">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-error-container border border-error/30 rounded-lg px-4 py-3 text-xs text-error font-medium">
                {error}
              </div>
            )}

            {/* Display Name */}
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full bg-surface-container-low border border-surface-container rounded-lg px-3 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-150 hover:border-outline"
              />
            </div>

            {/* GitHub Username */}
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                GitHub Username <span className="text-error">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="your-github-username"
                  className="w-full bg-surface-container-low border border-surface-container rounded-lg pl-9 pr-3 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-150 hover:border-outline"
                />
              </div>
              <p className="mt-1 text-xs text-outline font-medium">
                This links your commits and PRs to your Nexus profile.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim disabled:opacity-60 rounded-lg py-3 transition-all flex items-center justify-center gap-2 shadow-md"
            >
              {submitting ? 'Setting up…' : 'Complete Setup'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
