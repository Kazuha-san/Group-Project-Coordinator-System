import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'

export default function NewUserSetup() {
  const navigate = useNavigate()
  const { signup, isLoggedIn, authLoading } = useApp()
  const { showToast } = useToast()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/projects')
    }
  }, [isLoggedIn, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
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

    try {
      await signup(username, password)
      showToast('Account created successfully! Check your email to confirm.', 'success')
      navigate('/')
    } catch (err) {
      setError(err.message || 'Signup failed')
      showToast(err.message || 'Signup failed', 'error')
    }
  }

  return (
    <div className="min-h-screen font-sans antialiased flex flex-col" style={{ backgroundColor: '#f0ece4' }}>
      <header className="flex justify-between items-center px-12 py-4 max-w-7xl mx-auto w-full">
        <div className="font-bold text-2xl text-[#4b41e1]">Nexus</div>
        <button className="text-sm font-semibold text-[#4b41e1] hover:bg-[#eff4ff] transition-colors px-4 py-2 rounded-lg">
          Build With Nexus ↗
        </button>
      </header>

      <main className="flex-grow flex flex-col items-center justify-center px-4 py-12">
        <div className="flex gap-2 mb-8">
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
        </div>

        <div className="bg-white rounded-2xl border border-[#8d7168]/50 shadow-sm p-6 md:p-8 w-full max-w-md">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-[#0b1c30]">Almost there!</h1>
            <span className="bg-[#e2dfff] text-[#4b41e1] px-2.5 py-1 rounded-full text-xs font-bold tracking-wide">New account</span>
          </div>
          <p className="text-sm text-[#59413a] mb-8">Set up your email and password to finish</p>

          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Your email address</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50 text-[#0b1c30]"
                placeholder="e.g. alex@university.edu" type="email" value={username} onChange={e => setUsername(e.target.value)} required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Create password</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50 text-[#0b1c30]"
                placeholder="At least 8 characters" type="password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Re-enter password</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50 text-[#0b1c30]"
                placeholder="Confirm your password" type="password" value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setError('') }} required
              />
            </div>
            {error && <p className="text-sm text-[#ba1a1a] font-medium">{error}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="mt-4 w-full bg-[#007f36] hover:bg-[#006329] text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm disabled:opacity-50"
            >
              {authLoading ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Creating account...
                </>
              ) : (
                <>
                  Complete sign up
                  <span className="material-symbols-outlined text-lg">check</span>
                </>
              )}
            </button>
            <p className="text-center text-[11px] text-[#59413a]">Your account will be securely created via Supabase.</p>
          </form>
        </div>

        <button onClick={() => navigate('/')} className="mt-8 text-sm font-semibold text-[#4b41e1] hover:text-[#645efb] transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-base">arrow_left_alt</span>
          Back to start
        </button>
      </main>
    </div>
  )
}

