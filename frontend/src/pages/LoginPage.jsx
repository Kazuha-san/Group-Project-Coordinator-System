import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { API_BASE_URL, apiFetch } from '../services/api'

function GoogleIcon() {
  return (
    <svg fill="none" height="18" viewBox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4" />
      <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853" />
      <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z" fill="#FBBC05" />
      <path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}

// ─── Canvas background ────────────────────────────────────────────────────────
// Particle field + soft connection lines. Cursor attracts nearby particles.
// Runs on a single offscreen canvas, composited once per rAF tick.
// All colors pulled from the app's --color-primary / surface palette.

const BG_COLOR   = '#faf8ff'  // --color-background
const DOT_COLOR  = '#4d44e3'  // --color-surface-tint  (indigo)
const LINE_COLOR = '#c3c0ff'  // --color-primary-fixed-dim (lavender)
const CURSOR_PULL_RADIUS = 140
const CURSOR_PULL_STRENGTH = 0.018
const CONNECTION_DIST = 130
const PARTICLE_COUNT = 72

function initParticles(W, H) {
  return Array.from({ length: PARTICLE_COUNT }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 1.8 + 0.8,
    ox: 0, oy: 0, // base position offset for cursor pull
  }))
}

function useParticleCanvas(panelOpen) {
  const canvasRef = useRef(null)
  const stateRef  = useRef({ particles: null, mouse: { x: -999, y: -999 }, rafId: null, W: 0, H: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const s = stateRef.current

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      s.W = window.innerWidth
      s.H = window.innerHeight
      canvas.width  = Math.floor(s.W * dpr)
      canvas.height = Math.floor(s.H * dpr)
      canvas.style.width  = s.W + 'px'
      canvas.style.height = s.H + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!s.particles) {
        s.particles = initParticles(s.W, s.H)
      }
    }

    const onMouse = e => { s.mouse.x = e.clientX; s.mouse.y = e.clientY }
    const onLeave = () => { s.mouse.x = -999; s.mouse.y = -999 }

    window.addEventListener('mousemove', onMouse)
    window.addEventListener('mouseleave', onLeave)
    window.addEventListener('resize', resize)
    resize()

    let last = 0
    function draw(now) {
      s.rafId = requestAnimationFrame(draw)
      // Cap at 60 fps; pause when panel is open (no fighting backdrop-filter)
      if (now - last < 16 || panelOpen.current) return
      last = now

      const { W, H, mouse, particles } = s
      ctx.fillStyle = BG_COLOR
      ctx.fillRect(0, 0, W, H)

      // Update + draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        // Cursor pull — lerp particle gently toward cursor
        const dx = mouse.x - p.x
        const dy = mouse.y - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < CURSOR_PULL_RADIUS && dist > 0) {
          const f = (1 - dist / CURSOR_PULL_RADIUS) * CURSOR_PULL_STRENGTH
          p.vx += dx * f
          p.vy += dy * f
        }

        // Damping so velocity doesn't accumulate
        p.vx *= 0.985
        p.vy *= 0.985

        p.x += p.vx
        p.y += p.vy

        // Soft wrap at edges
        if (p.x < -10) p.x = W + 10
        if (p.x > W + 10) p.x = -10
        if (p.y < -10) p.y = H + 10
        if (p.y > H + 10) p.y = -10

        // Draw dot
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = DOT_COLOR + 'cc' // ~80% opacity
        ctx.fill()
      }

      // Draw connection lines between nearby particles
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = 0.6
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < CONNECTION_DIST * CONNECTION_DIST) {
            const alpha = 1 - Math.sqrt(d2) / CONNECTION_DIST
            ctx.globalAlpha = alpha * 0.45
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }
      ctx.globalAlpha = 1
    }

    s.rafId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(s.rafId)
      window.removeEventListener('mousemove', onMouse)
      window.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('resize', resize)
    }
  }, [])  // panelOpen is a ref so no dep needed

  return canvasRef
}

// ─────────────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const { login, oauthLogin, isLoggedIn, authLoading, needsAccountSetup, readyToRoute, oauthError, clearOauthError } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [email, setEmail]           = useState('')
  const [password, setPassword]     = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [panelVisible, setPanelVisible] = useState(false)
  const [typedSubtitle, setTypedSubtitle] = useState('')
  const apiBase    = API_BASE_URL
  const subtitle   = 'Coordinate the project before it coordinates you.'
  const panelOpen  = useRef(false)  // ref so canvas draw loop reads it without re-render

  useEffect(() => { panelOpen.current = panelVisible }, [panelVisible])

  const canvasRef = useParticleCanvas(panelOpen)

  useEffect(() => {
    if (!readyToRoute || authLoading || needsAccountSetup) return
    if (isLoggedIn) navigate('/projects', { replace: true })
  }, [readyToRoute, authLoading, isLoggedIn, needsAccountSetup, navigate])

  useEffect(() => {
    if (oauthError) {
      showToast(oauthError, 'error')
      clearOauthError()
    }
  }, [oauthError, showToast, clearOauthError])

  useEffect(() => {
    let i = 0
    const iv = setInterval(() => {
      i++
      setTypedSubtitle(subtitle.slice(0, i))
      if (i >= subtitle.length) clearInterval(iv)
    }, 45)
    return () => clearInterval(iv)
  }, [subtitle])

  useEffect(() => {
    document.body.style.overflow = panelVisible ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [panelVisible])

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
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

  const handleEmailContinue = async (e) => {
    e?.preventDefault()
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
    } catch {
      showToast('Unable to check email. Try again later.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOAuthLogin = async (provider) => {
    try {
      await oauthLogin(provider)
    } catch (err) {
      const msg = String(err?.message || '')
      const low = msg.toLowerCase()
      if (low.includes('redirect') && low.includes('allow'))
        return showToast('Google sign-in redirect URL is not allowed in Supabase Auth settings.', 'error')
      if (low.includes('provider') && (low.includes('disable') || low.includes('enabled')))
        return showToast('Google provider is not enabled in Supabase Auth providers.', 'error')
      if (low.includes('supabase env vars are not configured'))
        return showToast('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in frontend environment variables.', 'error')
      showToast(msg || `Could not start ${provider} sign-in.`, 'error')
    }
  }

  const closePanel = () => {
    setPanelVisible(false)
    setShowPassword(false)
    setEmail('')
    setPassword('')
  }

  return (
    <>
      <style>{`
        .lp-canvas {
          position: fixed;
          inset: 0;
          z-index: 0;
          display: block;
        }
        .lp-root {
          position: relative;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          color: #131b2e;
          font-family: 'Inter', system-ui, sans-serif;
        }
        .lp-header {
          position: relative;
          z-index: 10;
          height: 60px;
          padding: 0 28px;
          display: flex;
          align-items: center;
          background: rgba(250,248,255,0.75);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(77,68,227,0.1);
        }
        .lp-logo-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .lp-logo-img {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          overflow: hidden;
          border: 1px solid rgba(77,68,227,0.14);
          flex-shrink: 0;
        }
        .lp-logo-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .lp-logo-name {
          font-size: 15px;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: #131b2e;
        }
        .lp-logo-sub {
          font-size: 11px;
          color: #777587;
          margin-top: 1px;
        }
        .lp-main {
          position: relative;
          z-index: 10;
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px 24px 72px;
          text-align: center;
        }
        .lp-hero { max-width: 580px; width: 100%; }

        .lp-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #3525cd;
          background: rgba(53,37,205,0.07);
          border: 1px solid rgba(53,37,205,0.15);
          border-radius: 999px;
          padding: 5px 13px;
          margin-bottom: 30px;
          animation: lpFadeUp 0.7s 0.05s both;
        }
        .lp-badge-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #3525cd;
          animation: lpPulse 2.4s ease-in-out infinite;
        }
        @keyframes lpPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }

        .lp-title {
          font-size: clamp(46px, 8.5vw, 78px);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1.0;
          margin: 0 0 18px;
          background: linear-gradient(130deg, #131b2e 0%, #3525cd 40%, #4d44e3 65%, #06b6d4 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: lpFadeUp 0.8s 0.15s both;
        }

        .lp-subtitle {
          font-size: clamp(15px, 2vw, 17px);
          font-weight: 400;
          line-height: 1.7;
          color: #464555;
          max-width: 380px;
          margin: 0 auto 42px;
          min-height: 50px;
          animation: lpFadeUp 0.8s 0.28s both;
        }

        .lp-cta-row { animation: lpFadeUp 0.8s 0.4s both; }
        .lp-cta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 50px;
          padding: 0 30px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #3525cd 0%, #4f46e5 60%, #7c3aed 100%);
          color: #fff;
          font-family: inherit;
          font-weight: 700;
          font-size: 15px;
          letter-spacing: -0.01em;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(53,37,205,0.32), 0 1px 0 rgba(255,255,255,0.15) inset;
          transition: transform 0.17s ease, box-shadow 0.17s ease;
          will-change: transform;
        }
        .lp-cta::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 55%);
        }
        .lp-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 36px rgba(53,37,205,0.42), 0 1px 0 rgba(255,255,255,0.15) inset;
        }
        .lp-cta:active { transform: scale(0.98); }
        .lp-arrow { display: inline-block; transition: transform 0.17s; }
        .lp-cta:hover .lp-arrow { transform: translateX(3px); }

        .lp-caret {
          display: inline-block;
          width: 2px;
          height: 0.9em;
          background: #4d44e3;
          margin-left: 2px;
          vertical-align: middle;
          border-radius: 1px;
          animation: lpBlink 0.85s steps(1) infinite;
        }
        @keyframes lpBlink { 50% { opacity: 0; } }

        @keyframes lpFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Backdrop ── */
        .lp-backdrop {
          position: fixed;
          inset: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          background: rgba(19,27,46,0.35);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          animation: lpBackdropIn 0.18s ease both;
        }
        @keyframes lpBackdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        /* ── Sign-in panel ── */
        .lp-panel {
          position: relative;
          width: 100%;
          max-width: 412px;
          background: rgba(255,255,255,0.96);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(77,68,227,0.14);
          border-radius: 22px;
          padding: 32px 28px 28px;
          box-shadow: 0 20px 60px rgba(53,37,205,0.13), 0 4px 12px rgba(0,0,0,0.05);
          animation: lpPanelIn 0.22s cubic-bezier(0.34,1.4,0.64,1) both;
        }
        @keyframes lpPanelIn {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .lp-close {
          position: absolute;
          top: 14px; right: 14px;
          width: 30px; height: 30px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 8px;
          border: 1px solid rgba(0,0,0,0.08);
          background: rgba(0,0,0,0.03);
          color: #777587;
          cursor: pointer;
          transition: background 0.13s, color 0.13s;
        }
        .lp-close:hover { background: rgba(0,0,0,0.07); color: #131b2e; }

        .lp-panel-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #4d44e3;
          margin-bottom: 5px;
        }
        .lp-panel-title {
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #131b2e;
          margin: 0 0 4px;
        }
        .lp-panel-desc {
          font-size: 13px;
          color: #777587;
          margin: 0 0 22px;
        }

        .lp-field { display: block; margin-bottom: 12px; }
        .lp-field-label {
          display: block;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: #515f74;
          margin-bottom: 5px;
        }
        .lp-input {
          width: 100%;
          height: 42px;
          border-radius: 10px;
          border: 1.5px solid #c7c4d8;
          background: #faf8ff;
          color: #131b2e;
          font-family: inherit;
          font-size: 14px;
          font-weight: 500;
          padding: 0 13px;
          outline: none;
          transition: border-color 0.14s, box-shadow 0.14s;
        }
        .lp-input::placeholder { color: #c7c4d8; font-weight: 400; }
        .lp-input:focus {
          border-color: #4d44e3;
          box-shadow: 0 0 0 3px rgba(77,68,227,0.11);
        }

        .lp-submit {
          width: 100%;
          height: 42px;
          margin-top: 6px;
          border-radius: 10px;
          border: none;
          background: linear-gradient(135deg, #3525cd, #4f46e5);
          color: #fff;
          font-family: inherit;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 3px 14px rgba(53,37,205,0.28);
          transition: opacity 0.13s, transform 0.13s;
        }
        .lp-submit:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .lp-submit:active:not(:disabled) { transform: scale(0.99); }
        .lp-submit:disabled { opacity: 0.48; cursor: not-allowed; }

        .lp-divider {
          display: flex; align-items: center; gap: 10px;
          margin: 18px 0;
        }
        .lp-divider-line { flex: 1; height: 1px; background: #dae2fd; }
        .lp-divider-label {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #777587;
        }

        .lp-google {
          width: 100%;
          height: 42px;
          border-radius: 10px;
          border: 1.5px solid #c7c4d8;
          background: #fff;
          color: #131b2e;
          font-family: inherit;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          transition: border-color 0.13s, background 0.13s;
        }
        .lp-google:hover { border-color: #c3c0ff; background: #f2f3ff; }

        .lp-spinner {
          width: 15px; height: 15px;
          border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          animation: lpSpin 0.65s linear infinite;
          flex-shrink: 0;
        }
        @keyframes lpSpin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Canvas sits behind everything, pauses when panel is open */}
      <canvas ref={canvasRef} className="lp-canvas" aria-hidden="true" />

      <div className="lp-root">
        <header className="lp-header">
          <div className="lp-logo-row">
            <div className="lp-logo-img">
              <img src="/nexus-logo.webp" alt="" />
            </div>
            <div>
              <div className="lp-logo-name">Nexus Connect</div>
              <div className="lp-logo-sub">AI-powered project coordination</div>
            </div>
          </div>
        </header>

        <main className="lp-main">
          <div className="lp-hero">
            <div className="lp-badge">
              <span className="lp-badge-dot" />
              AI-powered · Built for teams
            </div>

            <h1 className="lp-title">Nexus Connect</h1>

            <p className="lp-subtitle" aria-label={subtitle}>
              {typedSubtitle}
              <span className="lp-caret" aria-hidden="true" />
            </p>

            <div className="lp-cta-row">
              <button className="lp-cta" onClick={() => setPanelVisible(true)}>
                Get started
                <span className="lp-arrow">→</span>
              </button>
            </div>
          </div>
        </main>

        {panelVisible && (
          <div
            className="lp-backdrop"
            onClick={(e) => { if (e.target === e.currentTarget) closePanel() }}
          >
            <div className="lp-panel" role="dialog" aria-modal="true" aria-labelledby="lp-title">
              <button className="lp-close" onClick={closePanel} aria-label="Close">
                <CloseIcon />
              </button>

              <p className="lp-panel-eyebrow">Welcome back</p>
              <h2 className="lp-panel-title" id="lp-title">Sign in to Nexus</h2>
              <p className="lp-panel-desc">Use your email or continue with Google.</p>

              <form onSubmit={showPassword ? handlePasswordSubmit : handleEmailContinue}>
                <label className="lp-field">
                  <span className="lp-field-label">Email</span>
                  <input
                    className="lp-input"
                    type="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </label>

                {showPassword && (
                  <label className="lp-field">
                    <span className="lp-field-label">Password</span>
                    <input
                      className="lp-input"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                    />
                  </label>
                )}

                <button className="lp-submit" type="submit" disabled={authLoading || submitting}>
                  {(authLoading || submitting) && <span className="lp-spinner" />}
                  {showPassword ? 'Sign in' : 'Continue'}
                </button>
              </form>

              <div className="lp-divider">
                <div className="lp-divider-line" />
                <span className="lp-divider-label">or</span>
                <div className="lp-divider-line" />
              </div>

              <button className="lp-google" type="button" onClick={() => handleOAuthLogin('google')}>
                <GoogleIcon />
                Continue with Google
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}