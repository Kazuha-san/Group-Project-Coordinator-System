import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { API_BASE_URL, apiFetch } from '../services/api'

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

function BackIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="M12 19L5 12L12 5" />
    </svg>
  )
}

export default function LoginPage() {
  const { login, oauthLogin, isLoggedIn, authLoading, needsAccountSetup, readyToRoute } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const canvasRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [panelVisible, setPanelVisible] = useState(false)
  const [typedSubtitle, setTypedSubtitle] = useState('')
  const panelVisibleRef = useRef(false)
  const apiBase = API_BASE_URL
  const subtitle = 'Coordinate the project before it coordinates you.'

  useEffect(() => {
    if (!readyToRoute || authLoading || needsAccountSetup) return
    if (isLoggedIn) {
      navigate('/projects', { replace: true })
    }
  }, [readyToRoute, authLoading, isLoggedIn, needsAccountSetup, navigate])

  useEffect(() => {
    panelVisibleRef.current = panelVisible
  }, [panelVisible])

  useEffect(() => {
    let index = 0
    const interval = setInterval(() => {
      index += 1
      setTypedSubtitle(subtitle.slice(0, index))
      if (index >= subtitle.length) {
        clearInterval(interval)
      }
    }, 45)

    return () => clearInterval(interval)
  }, [subtitle])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d')
    let W, H, DPR = 1, mouse = { x: 0, y: 0 }
    let animationFrameId

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2)
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = Math.floor(W * DPR)
      canvas.height = Math.floor(H * DPR)
      canvas.style.width = W + 'px'
      canvas.style.height = H + 'px'
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const handleMouseMove = e => { mouse.x = e.clientX; mouse.y = e.clientY }
    document.addEventListener('mousemove', handleMouseMove)

    const trailPalette = [
      ['rgba(37,99,235,', 'rgba(6,182,212,'],
      ['rgba(124,58,237,', 'rgba(37,99,235,'],
      ['rgba(147,51,234,', 'rgba(14,165,233,'],
      ['rgba(6,182,212,', 'rgba(124,58,237,']
    ]

    const trailGroups = [
      { count: 10, originY: .20, slope: .22, lift: .18, spread: 124, width: 1.45, alpha: .44, speed: .00034 },
      { count: 12, originY: .39, slope: .32, lift: .25, spread: 158, width: 1.75, alpha: .48, speed: .00028 },
      { count: 8, originY: .65, slope: -.18, lift: -.08, spread: 104, width: 1.25, alpha: .36, speed: .00038 },
      { count: 7, originY: .08, slope: .10, lift: .14, spread: 84, width: 1.05, alpha: .32, speed: .00044 },
    ]

    const trails = trailGroups.flatMap((group, groupIndex) =>
      Array.from({ length: group.count }, (_, index) => ({
        ...group,
        groupIndex,
        lane: index - (group.count - 1) / 2,
        phase: (index * 1.73 + groupIndex * .91) % 6.28,
        shift: (Math.sin(index * 2.21 + groupIndex) * .5 + .5) * group.spread - group.spread / 2,
        width: group.width + (index % 5) * .08,
        alpha: group.alpha * (.72 + (index % 7) * .055),
        color: trailPalette[(index + groupIndex) % trailPalette.length],
      }))
    )

    function trailPoint(trail, t, time) {
      const arc = Math.sin(t * Math.PI)
      const wave = Math.sin(t * 5.2 + trail.phase + time * trail.speed * 6)
      const x = -W * .16 + W * 1.36 * t + Math.sin(t * Math.PI * 2 + trail.phase) * W * .028
      const y = H * (trail.originY + trail.slope * t) - arc * H * trail.lift + trail.lane * 7 + trail.shift + wave * 9
      const parallax = (t - .32)
      return {
        x: x + (mouse.x - W / 2) * .018 * parallax,
        y: y + (mouse.y - H / 2) * .012 * parallax,
      }
    }

    function strokeTrail(trail, time, glow) {
      const start = trailPoint(trail, 0, time)
      const end = trailPoint(trail, 1, time)
      const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y)
      gradient.addColorStop(0, trail.color[0] + (trail.alpha * .38) + ')')
      gradient.addColorStop(.42, trail.color[1] + trail.alpha + ')')
      gradient.addColorStop(1, trail.color[0] + (trail.alpha * .58) + ')')

      ctx.beginPath()
      for (let i = 0; i <= 60; i++) {
        const p = trailPoint(trail, i / 60, time)
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.strokeStyle = gradient
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = glow ? trail.width * 10 : trail.width
      ctx.shadowBlur = glow ? 34 : 10
      ctx.shadowColor = trail.color[1] + (glow ? .34 : .24) + ')'
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    function drawHighlight(trail, time) {
      const head = (time * trail.speed + trail.phase * .11) % 1
      const start = Math.max(0, head - .035)
      const end = Math.min(1, head + .035)
      if (end <= 0 || start >= 1) return

      const gradient = ctx.createLinearGradient(0, 0, W, H)
      gradient.addColorStop(0, 'rgba(255,255,255,0)')
      gradient.addColorStop(.38, 'rgba(255,255,255,0.78)')
      gradient.addColorStop(.72, 'rgba(34,211,238,0.34)')
      gradient.addColorStop(1, 'rgba(124,58,237,0)')

      ctx.beginPath()
      for (let i = 0; i <= 16; i++) {
        const t = start + (end - start) * (i / 16)
        const p = trailPoint(trail, t, time)
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.strokeStyle = gradient
      ctx.lineWidth = trail.width * 5.2
      ctx.lineCap = 'round'
      ctx.shadowBlur = 18
      ctx.shadowColor = 'rgba(34,211,238,0.42)'
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    function drawColorWash(x, y, r, stops) {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
      stops.forEach(stop => gradient.addColorStop(stop[0], stop[1]))
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, W, H)
    }

    function drawFineGrid(time) {
      ctx.save()
      ctx.globalAlpha = .13
      ctx.strokeStyle = 'rgba(37,99,235,0.18)'
      ctx.lineWidth = 1
      const gap = 58
      const drift = (time * .012) % gap
      for (let x = -gap; x < W + gap; x += gap) {
        ctx.beginPath()
        ctx.moveTo(x + drift, 0)
        ctx.lineTo(x + drift + W * .12, H)
        ctx.stroke()
      }
      ctx.restore()
    }

    function draw() {
      if (document.hidden || panelVisibleRef.current) {
        animationFrameId = requestAnimationFrame(draw)
        return
      }

      const time = performance.now()
      window.setTimeout(() => {
        animationFrameId = requestAnimationFrame(draw)
      }, 1000 / 30)
      ctx.clearRect(0, 0, W, H)

      const bg = ctx.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, '#f6faff')
      bg.addColorStop(.28, '#e8f1ff')
      bg.addColorStop(.58, '#efe7ff')
      bg.addColorStop(1, '#dffaff')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      drawColorWash(W * .22, H * .26, W * .62, [
        [0, 'rgba(37,99,235,0.22)'],
        [.42, 'rgba(37,99,235,0.09)'],
        [1, 'rgba(37,99,235,0)']
      ])
      drawColorWash(W * .78, H * .18, W * .58, [
        [0, 'rgba(147,51,234,0.34)'],
        [.48, 'rgba(147,51,234,0.12)'],
        [1, 'rgba(147,51,234,0)']
      ])
      drawColorWash(W * .82, H * .78, W * .55, [
        [0, 'rgba(6,182,212,0.30)'],
        [.5, 'rgba(6,182,212,0.12)'],
        [1, 'rgba(6,182,212,0)']
      ])

      drawFineGrid(time)

      ctx.save()
      ctx.globalCompositeOperation = 'source-over'
      trails.forEach(trail => strokeTrail(trail, time, false))
      trails.forEach((trail, index) => { if (index % 4 === 0) drawHighlight(trail, time) })
      ctx.restore()

      const veil = ctx.createLinearGradient(0, H * .24, W, H * .76)
      veil.addColorStop(0, 'rgba(255,255,255,0.03)')
      veil.addColorStop(.48, 'rgba(255,255,255,0.14)')
      veil.addColorStop(1, 'rgba(255,255,255,0.02)')
      ctx.fillStyle = veil
      ctx.fillRect(0, 0, W, H)

    }
    draw()

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      document.removeEventListener('mousemove', handleMouseMove)
    }
  }, [panelVisible])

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
      const res = await apiFetch(`${apiBase}/api/users/check-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = await res.json()
      if (res.ok && data.exists) {
        setShowPassword(true)
      } else {
        showToast('No Nexus account found. Continue with Google to create one.', 'error')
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf7ff] text-[#0f172a] antialiased">
      <canvas ref={canvasRef} id="bg-canvas" aria-hidden="true" />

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
        <section className="w-full max-w-[560px] text-center">
          <div className="mx-auto relative overflow-visible rounded-[24px] border border-white/70 bg-white/50 px-6 py-10 shadow-[0_28px_90px_rgba(37,99,235,0.13),0_4px_24px_rgba(124,58,237,0.08)] backdrop-blur-[18px] sm:px-14 sm:py-13 animate-card-in">
            <h1 className="bg-[linear-gradient(90deg,#2563eb_0%,#7c3aed_48%,#06b6d4_100%)] bg-clip-text text-[clamp(38px,13vw,58px)] font-extrabold leading-none tracking-normal text-transparent animate-title-in sm:text-[clamp(44px,7vw,58px)]" style={{ fontFamily: 'Syne, sans-serif' }}>
              Nexus Connect
            </h1>

            <p className="mx-auto mb-7 mt-4 min-h-[76px] max-w-[360px] text-[16px] font-normal leading-[1.6] text-[#26364f] animate-fade-up sm:min-h-[55px] sm:text-[17px]" style={{ fontFamily: 'DM Sans, sans-serif' }} aria-label={subtitle}>
              {typedSubtitle}
              <span className="typing-caret" aria-hidden="true" />
            </p>

            <div className="flex flex-col items-center gap-5">
              <button
                onClick={() => setPanelVisible(true)}
                className="group relative inline-flex h-[54px] w-[210px] items-center justify-center overflow-hidden rounded-full border-0 bg-[linear-gradient(135deg,#5b21b6_0%,#2563eb_100%)] px-8 text-[16px] font-bold text-white shadow-[0_6px_28px_rgba(37,99,235,0.34)] transition duration-200 hover:-translate-y-[3px] hover:scale-[1.03] hover:shadow-[0_12px_36px_rgba(37,99,235,0.42)] active:translate-y-0 active:scale-[0.98] animate-fade-up"
                style={{ fontFamily: 'Syne, sans-serif' }}
              >
                <span className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.26)_0%,transparent_55%)] opacity-80" />
                <span className="relative">Get started</span>
              </button>

            </div>
          </div>
        </section>

        {panelVisible && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f172a]/45 px-4 py-6 backdrop-blur-md animate-fade-in"
            onClick={handleBackdropClick}
          >
            <div className="relative w-full max-w-[440px] rounded-2xl border border-white/70 bg-surface-container-lowest/95 p-6 shadow-[0_24px_80px_rgba(91,33,182,0.18),0_4px_16px_rgba(0,0,0,0.08)] animate-slide-up sm:p-7">
              <button
                type="button"
                onClick={closePanel}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed text-primary transition hover:bg-primary-fixed-dim focus:outline-none focus:ring-2 focus:ring-primary/30"
                aria-label="Back to landing page"
              >
                <BackIcon className="h-5 w-5 text-primary" />
              </button>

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
