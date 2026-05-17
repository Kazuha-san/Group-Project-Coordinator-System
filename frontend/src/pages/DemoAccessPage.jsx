import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../components/ui/ToastProvider.jsx'

const demoAccounts = [
  {
    id: 'mock-dev-user-id',
    label: 'Alex Rivera',
    email: 'alex@nexus.local',
    github_username: 'alexr',
    role: 'Leader',
    route: '/dashboard',
    accent: 'from-primary to-primary-container',
  },
  {
    id: 'member-2',
    label: 'Sarah Chen',
    email: 'sarah@nexus.local',
    github_username: 'sarahc',
    role: 'Teammate',
    route: '/member',
    accent: 'from-secondary to-secondary-fixed',
  },
]

export default function DemoAccessPage() {
  const { user, userProfile, isLoading, developerBypass } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState(demoAccounts[0].id)

  const selectedAccount = demoAccounts.find((account) => account.id === selectedAccountId) || demoAccounts[0]

  useEffect(() => {
    if (!isLoading && user) {
      navigate(userProfile?.role === 'teammate' ? '/member' : '/dashboard', { replace: true })
    }
  }, [user, userProfile, isLoading, navigate])

  const handleContinue = () => {
    const enteredUsername = username.trim().toLowerCase()
    const selectedUsername = selectedAccount.email.toLowerCase()

    if (enteredUsername !== selectedUsername || !password.trim()) {
      addToast('Enter the matching username and any password to continue.', 'error')
      return
    }

    developerBypass({
      id: selectedAccount.id,
      email: selectedAccount.email,
      name: selectedAccount.label,
      github_username: selectedAccount.github_username,
      avatar_url: '',
      role: selectedAccount.role.toLowerCase(),
    })

    navigate(selectedAccount.route, { replace: true })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading demo access…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-on-surface relative overflow-hidden px-4 py-8 sm:py-10">
      <div className="absolute top-[-10%] left-[-10%] h-[38%] w-[38%] rounded-full bg-primary-fixed-dim opacity-25 blur-[110px]" />
      <div className="absolute bottom-[-12%] right-[-10%] h-[36%] w-[36%] rounded-full bg-secondary-fixed opacity-25 blur-[110px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-2xl items-center justify-center">
        <section className="w-full rounded-[28px] border border-surface-container bg-surface-container-lowest/95 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-container text-sm font-bold text-white">N</div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-outline">Demo access</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight text-on-surface sm:text-4xl">Choose leader or teammate</h1>
            </div>
          </div>

          <p className="mt-5 max-w-xl text-sm leading-6 text-on-surface-variant sm:text-base">
            Use this separate page to sign into the two demo accounts. Pick a role, enter the matching username once, type any password once, and continue.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {demoAccounts.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => {
                  setSelectedAccountId(account.id)
                  setUsername(account.email)
                  setPassword('demo123')
                }}
                className={`rounded-2xl border px-4 py-4 text-left transition-all ${selectedAccountId === account.id ? 'border-primary bg-primary/5 shadow-md' : 'border-outline-variant bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container-low'}`}
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${account.accent} text-white font-black`}>
                  {account.label.charAt(0)}
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-on-surface">{account.label}</div>
                    <div className="mt-1 text-sm text-outline">@{account.github_username}</div>
                  </div>
                  <span className="rounded-full bg-surface-container px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    {account.role}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="grid gap-3">
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter username"
                className="h-12 rounded-xl border border-outline-variant bg-white px-4 text-sm text-on-surface outline-none transition-colors focus:border-primary"
              />
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                placeholder="Enter password"
                className="h-12 rounded-xl border border-outline-variant bg-white px-4 text-sm text-on-surface outline-none transition-colors focus:border-primary"
              />
              <button
                type="button"
                onClick={handleContinue}
                className="h-12 rounded-xl bg-primary text-sm font-bold text-on-primary shadow-md transition-colors hover:bg-primary-fixed-dim"
              >
                Continue as {selectedAccount.role}
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 text-sm font-semibold text-outline hover:text-on-surface"
            >
              Back to login
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}