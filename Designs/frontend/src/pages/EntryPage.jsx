import { useNavigate } from 'react-router-dom'

export default function EntryPage() {
  const navigate = useNavigate()

  return (
    <div
      className="min-h-screen flex flex-col font-sans antialiased"
      style={{ backgroundColor: '#f0ece4', color: '#0b1c30' }}
    >
      {/* Header */}
      <header className="w-full top-0" style={{ backgroundColor: '#f8f9ff' }}>
        <div className="flex justify-between items-center w-full px-6 md:px-12 py-4 max-w-6xl mx-auto">
          {/* Brand Logo */}
          <a
            href="#"
            className="flex items-center gap-2 font-bold text-2xl transition-opacity hover:opacity-80"
            style={{ color: '#4b41e1' }}
          >
            <span className="material-symbols-outlined fill text-3xl">auto_awesome_mosaic</span>
            ProjectSync
          </a>
          {/* CTA */}
          <a
            href="#"
            className="inline-flex items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-200 hover:opacity-80"
            style={{ borderColor: '#8d7168', color: '#9b3100' }}
          >
            Build With ProjectSync ↗
          </a>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 md:px-12 py-12">
        {/* Hero Headline */}
        <h1
          className="text-3xl md:text-5xl font-medium text-center max-w-2xl mx-auto mb-10 leading-tight"
          style={{ fontFamily: 'Literata, serif', color: '#0b1c30' }}
        >
          Do your best work with{' '}
          <span className="font-bold" style={{ color: '#9b3100' }}>
            ProjectSync
          </span>
        </h1>

        {/* Auth Card */}
        <div
          className="w-full max-w-md rounded-2xl border shadow-sm p-6 relative z-10"
          style={{ backgroundColor: '#ffffff', borderColor: '#e1bfb5' }}
        >
          {/* Sub-label */}
          <p className="text-sm font-semibold text-center mb-6" style={{ color: '#59413a' }}>
            Get started with your email below
          </p>

          {/* Email Form */}
          <form
            className="w-full"
            onSubmit={e => {
              e.preventDefault()
              navigate('/login')
            }}
          >
            <div className="mb-4">
              <label className="sr-only" htmlFor="email">Email address</label>
              <input
                className="w-full rounded-lg border px-4 py-3 text-base outline-none transition-all placeholder:opacity-50"
                style={{
                  backgroundColor: '#ffffff',
                  borderColor: '#8d7168',
                  color: '#0b1c30',
                }}
                id="email"
                name="email"
                placeholder="name@university.edu"
                required
                type="email"
                onFocus={e => (e.target.style.borderColor = '#4b41e1')}
                onBlur={e => (e.target.style.borderColor = '#8d7168')}
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg text-white text-sm font-semibold py-3 mb-6 flex items-center justify-center gap-2 transition-all hover:brightness-95 active:scale-[0.98]"
              style={{ backgroundColor: '#c1440e', color: '#ffffff' }}
            >
              Continue with email
              <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center w-full mb-6">
            <div className="flex-1 h-px" style={{ backgroundColor: '#e1bfb5' }} />
            <span className="px-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#59413a' }}>OR</span>
            <div className="flex-1 h-px" style={{ backgroundColor: '#e1bfb5' }} />
          </div>

          {/* Google Button */}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full rounded-lg border text-sm font-semibold py-3 mb-6 flex items-center justify-center gap-3 transition-all hover:opacity-80 active:scale-[0.98]"
            style={{ backgroundColor: '#ffffff', borderColor: '#8d7168', color: '#0b1c30' }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </button>

          {/* Disclaimer */}
          <p className="text-[11px] leading-relaxed text-center px-4" style={{ color: '#59413a' }}>
            By continuing, you agree to ProjectSync's{' '}
            <a className="hover:underline underline-offset-2" href="#" style={{ color: '#4b41e1' }}>Terms of Service</a>
            {' '}and{' '}
            <a className="hover:underline underline-offset-2" href="#" style={{ color: '#4b41e1' }}>Privacy Policy</a>.
          </p>
        </div>

        {/* Tagline */}
        <p className="text-sm text-center max-w-sm mt-8" style={{ color: '#59413a' }}>
          Join thousands of academic coordinators managing complex projects with ease and clarity.
        </p>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 flex justify-center items-center">
        <p className="text-xs tracking-[0.15em] uppercase" style={{ color: '#59413a' }}>By ProjectSync</p>
      </footer>
    </div>
  )
}
