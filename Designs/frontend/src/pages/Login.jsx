import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')

  return (
    <div className="bg-[#faf8ff] text-[#131b2e] min-h-screen flex flex-col font-sans antialiased">
      {/* Header */}
      <header className="w-full flex justify-between items-center px-12 py-4 max-w-7xl mx-auto">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 font-bold text-2xl text-[#4b41e1] hover:opacity-80 transition-opacity">
          <span className="material-symbols-outlined fill">auto_awesome_mosaic</span>
          ProjectSync
        </button>
        <div className="text-sm font-semibold text-[#4b41e1] hidden md:block px-4 py-2 rounded-lg hover:bg-[#eff4ff] cursor-pointer transition-colors">
          Build With ProjectSync ↗
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow flex flex-col items-center justify-center px-4 md:px-0">
        <div className="w-full max-w-md flex flex-col items-center">
          {/* Step Dots */}
          <div className="flex gap-3 mb-8">
            <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
            <div className="w-2.5 h-2.5 rounded-full border-2 border-[#4b41e1] bg-transparent" />
          </div>

          {/* Card */}
          <div className="bg-white rounded-2xl w-full p-8 border border-[#8d7168] shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#4b41e1] opacity-20" />
            <h1 className="text-2xl font-semibold text-[#0b1c30] mb-2">Welcome back 👋</h1>
            <p className="text-base text-[#59413a] mb-8">Enter your password to sign in</p>

            <form className="space-y-6" onSubmit={e => { e.preventDefault(); navigate('/dashboard') }}>
              {/* Email */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[#59413a] ml-1">Email</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#59413a] opacity-70">mail</span>
                  <input
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-[#8d7168] bg-[#dce9ff] text-[#59413a] text-sm opacity-80 cursor-not-allowed focus:outline-none"
                    disabled type="email" value="alex.coordinator@university.edu" readOnly
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-semibold text-[#0b1c30]" htmlFor="password">Password</label>
                  <a className="text-sm font-semibold text-[#4b41e1] hover:text-[#645efb] transition-colors" href="#">Forgot password?</a>
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#59413a]">lock</span>
                  <input
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-[#8d7168] bg-white text-[#0b1c30] text-sm focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 outline-none transition-all"
                    id="password" placeholder="••••••••" type="password"
                    value={password} onChange={e => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                className="w-full bg-[#4b41e1] text-white font-semibold py-3.5 rounded-lg hover:bg-[#645efb] hover:shadow-sm transition-all duration-200 text-sm"
              >
                Log in
              </button>

              {/* Divider */}
              <div className="flex items-center my-6">
                <div className="flex-grow border-t border-[#e1bfb5]" />
                <span className="px-4 text-xs text-[#59413a] uppercase tracking-wider">OR</span>
                <div className="flex-grow border-t border-[#e1bfb5]" />
              </div>

              {/* Google Button */}
              <button
                type="button"
                className="w-full bg-white border border-[#8d7168] text-[#0b1c30] font-semibold py-3.5 rounded-lg hover:bg-[#eff4ff] transition-colors duration-200 flex items-center justify-center gap-2 text-sm"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
            </form>

            {/* Footer Note */}
            <div className="mt-6 pt-6 border-t border-[#e1bfb5]/50 text-center">
              <p className="text-xs text-[#59413a] leading-relaxed">
                By signing in, you agree to our Terms of Service and Privacy Policy. Institutional login requires pre-authorization.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              onClick={() => navigate('/setup')}
              className="flex items-center gap-1 text-sm font-semibold text-[#4b41e1] hover:text-[#645efb] transition-colors"
            >
              Don't have an account? Sign up
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1 text-sm text-[#59413a] hover:text-[#0b1c30] transition-colors"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              Back to start
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
