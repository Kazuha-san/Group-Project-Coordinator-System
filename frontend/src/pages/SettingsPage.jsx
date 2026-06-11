import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'

export default function SettingsPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('general')
  const [showSavedMsg, setShowSavedMsg] = useState(false)
  const [avatarStr, setAvatarStr] = useState('AS')
  const [avatarUrl, setAvatarUrl] = useState('')
  const fileInputRef = useRef(null)

  const [connState, setConnState] = useState({ github: true, drive: false })

  const [toggles, setToggles] = useState({
    compactSidebar: false,
    showTaskIds: true,
    animateAi: true,
    showActivity: true,
    includeProgress: true,
    allowAiAnalyse: false,
    allowAiCommits: true,
    allowAiDrive: false,
    emailDigest: true,
    taskAlerts: true,
    conflictAlerts: true,
    deadlineWarnings: true,
    twoFactor: false
  })

  const [theme, setTheme] = useState('light')
  const [accent, setAccent] = useState('indigo')

  const [pwData, setPwData] = useState({ cur: '', new: '', conf: '' })
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  
  const [pwMsg, setPwMsg] = useState({ text: '', type: '', show: false });
  const [hasChanges, setHasChanges] = useState(false);
  // Get user data and helper functions from AppContext
  const { user, updateProfile, changePassword } = useApp();
  // Initialize editable fields with user data
  const [nickname, setNickname] = useState(user?.nickname || user?.name || '');
  const [skills, setSkills] = useState(user?.skills || user?.bio || '');
  const [githubUsername, setGithubUsername] = useState(user?.github_username || '');
  const [username, setUsername] = useState(user?.name || '');
  // Sync with user changes
  useEffect(() => {
    if (user) {
      setUsername(user?.name || '');
      handleNameChange(user?.name || '');
      setNickname(user?.nickname || user?.name || '');
      setSkills(user.skills || user.bio || '');
      setGithubUsername(user.github_username || '');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setHasChanges(false)
      return
    }

    const original = {
      avatarUrl: user.avatar_url || '',
      username: user.name || '',
      nickname: user.nickname || user.name || '',
      bio: user.skills || user.bio || '',
      githubUsername: user.github_username || '',
    }

    const current = {
      avatarUrl: avatarUrl || '',
      username: username || '',
      nickname: nickname || username || '',
      bio: skills || '',
      githubUsername: githubUsername || '',
    }

    setHasChanges(
      original.avatarUrl !== current.avatarUrl ||
      original.username !== current.username ||
      original.nickname !== current.nickname ||
      original.bio !== current.bio ||
      original.githubUsername !== current.githubUsername
    )
  }, [avatarUrl, username, nickname, skills, githubUsername, user]);
  
  const [showPw, setShowPw] = useState({ cur: false, new: false, conf: false })

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : ''

  const switchTab = (id) => setActiveTab(id)

  const handleSave = async () => {
    try {
      if (activeTab === 'general') {
        await updateProfile({
            name: username,
            avatar_url: avatarUrl,
            nickname: nickname || username,
            skills,
            github_username: githubUsername,
          })
      } else if (activeTab === 'privacy') {
        await updateProfile({
          email_digest: toggles.emailDigest,
          task_alerts: toggles.taskAlerts,
          conflict_alerts: toggles.conflictAlerts,
          deadline_warnings: toggles.deadlineWarnings,
          two_factor: toggles.twoFactor,
        })
      }
      setShowSavedMsg(true)
      setTimeout(() => setShowSavedMsg(false), 2500)
    } catch (err) {
      console.error('Save failed:', err)
      setPwMsg({ text: 'Save failed.', type: 'error', show: true })
      setTimeout(() => setPwMsg(prev => ({ ...prev, show: false })), 3000)
    }
  }

  const handleNameChange = (val) => {
    const parts = val.trim().split(' ').filter(Boolean)
    const i = parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || '?')[0]
    setAvatarStr(i.toUpperCase())
  }

  const handleAvatarUpload = (e) => {
    if (!e.target.files || !e.target.files[0]) return
    const url = URL.createObjectURL(e.target.files[0])
    setAvatarUrl(url)
  }

  const toggleConn = (key) => setConnState(prev => ({ ...prev, [key]: !prev[key] }))
  const toggleSetting = (key) => setToggles(prev => ({ ...prev, [key]: !prev[key] }))

  const handlePwChange = async () => {
    if (!pwData.cur || !pwData.new || !pwData.conf) {
      setPwMsg({ text: 'Please fill in all fields.', type: 'error', show: true })
      setTimeout(() => setPwMsg(prev => ({ ...prev, show: false })), 3000)
      return
    }
    if (pwData.new !== pwData.conf) {
      setPwMsg({ text: 'Passwords do not match.', type: 'error', show: true })
      setTimeout(() => setPwMsg(prev => ({ ...prev, show: false })), 3000)
      return
    }
    if (pwData.new.length < 8) {
      setPwMsg({ text: 'Password must be at least 8 characters.', type: 'error', show: true })
      setTimeout(() => setPwMsg(prev => ({ ...prev, show: false })), 3000)
      return
    }
    try {
      await changePassword(pwData.cur, pwData.new)
      setPwMsg({ text: '✓ Password updated.', type: 'success', show: true })
      setPwData({ cur: '', new: '', conf: '' })
      setTimeout(() => { setPwMsg(prev => ({ ...prev, show: false })); setShowPasswordModal(false); }, 3000)
    } catch (err) {
      setPwMsg({ text: err.message || 'Password update failed.', type: 'error', show: true })
      setTimeout(() => setPwMsg(prev => ({ ...prev, show: false })), 3000)
    }
  }

  const confirmDelete = () => {
    if (window.confirm('Are you sure? This will permanently delete your account and cannot be undone.')) {
      alert('Account deletion request submitted.')
    }
  }

  return (
    <div className="min-h-screen bg-[#faf8ff]">
      <header className="bg-white border-b border-[#c7c4d8] h-16 flex items-center px-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-medium text-[#464555] hover:text-[#3525cd] transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
          Back
        </button>
      </header>

      <style>{`
        .settings-page { padding: 2rem 1.5rem; min-height: 600px; }
        .settings-section { max-width: 860px; margin: 0 auto; }
        .settings-card { background: #ffffff; border: 1px solid #c7c4d8; border-radius: 12px; padding: 1.5rem; }
        .nav-btn { width: 100%; text-align: left; display: flex; align-items: center; gap: 9px; padding: 8px 12px; border-radius: 8px; font-size: 13px; font-weight: 500; color: #464555; cursor: pointer; background: none; border: none; transition: background .15s, color .15s; }
        .nav-btn:hover { background: #faf8ff; color: #131b2e; }
        .nav-btn.active { background: #e2dfff; color: #3525cd; }
        .nav-btn .material-symbols-outlined { font-size: 18px; flex-shrink: 0; }
        
        .settings-page input[type=text], .settings-page input[type=password], .settings-page textarea, .settings-page select { width: 100%; border: 1px solid #c7c4d8; border-radius: 8px; padding: 8px 12px; font-size: 13px; color: #131b2e; background: #ffffff; outline: none; transition: border-color .15s, box-shadow .15s; font-family: inherit; }
        .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .modal { background: #fff; border-radius: 12px; padding: 24px; max-width: 400px; width: 90%; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
        .settings-page textarea { resize: vertical; min-height: 72px; line-height: 1.5; }
        .settings-page select { cursor: pointer; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; padding-right: 28px; }
        .settings-page input[type=text]:focus, .settings-page input[type=password]:focus, .settings-page textarea:focus, .settings-page select:focus { border-color: #3525cd; box-shadow: 0 0 0 3px #e2dfff; }
        
        .toggle-track { position: relative; display: inline-block; width: 38px; height: 20px; border-radius: 10px; cursor: pointer; transition: background .2s; background: #c7c4d8; flex-shrink: 0; }
        .toggle-track.on { background: #3525cd; }
        .toggle-thumb { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .2s; }
        .toggle-track.on .toggle-thumb { transform: translateX(18px); }
        
        .conn-card { display: flex; align-items: center; gap: 12px; padding: 14px 16px; background: #faf8ff; border: 1px solid #c7c4d8; border-radius: 12px; }
        .conn-icon { width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 20px; }
        .conn-icon.on { background: #e2dfff; color: #3525cd; }
        .conn-icon.off { background: #ffffff; border: 1px solid #c7c4d8; color: #515f74; }
        
        .btn-primary { background: #3525cd; color: #fff; border: none; border-radius: 8px; padding: 7px 16px; font-size: 12px; font-weight: 500; cursor: pointer; transition: background .15s; flex-shrink: 0; }
        .btn-primary:hover { background: #281a9e; }
        .btn-danger { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; border-radius: 8px; padding: 7px 16px; font-size: 12px; font-weight: 500; cursor: pointer; transition: background .15s; flex-shrink: 0; }
        .btn-danger:hover { background: #FEE2E2; }
        .btn-secondary { background: #ffffff; color: #464555; border: 1px solid #c7c4d8; border-radius: 8px; padding: 7px 16px; font-size: 12px; font-weight: 500; cursor: pointer; flex-shrink: 0; }
        
        .label { display: block; font-size: 12px; font-weight: bold; color: #515f74; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.05em; }
        .hint { font-size: 11px; color: #777587; margin-top: 4px; }
        .sec-head { font-size: 11px; font-weight: bold; color: #515f74; text-transform: uppercase; letter-spacing: .08em; margin-bottom: 10px; }
        
        .field-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid #c7c4d8; }
        .field-row:last-child { border-bottom: none; }
        .toggle-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 11px 0; border-bottom: 1px solid #c7c4d8; }
        .toggle-row:last-child { border-bottom: none; }
        
        .avatar { width: 64px; height: 64px; border-radius: 50%; background: #e2dfff; color: #3525cd; font-weight: bold; font-size: 18px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; border: 2px solid #aeb5f8; position: relative; cursor: pointer; overflow: hidden; background-size: cover; background-position: center; }
        .avatar-overlay { position: absolute; inset: 0; background: rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .15s; border-radius: 50%; }
        .avatar:hover .avatar-overlay { opacity: 1; }
        
        .badge-connected { background: #e2e7ff; color: #3525cd; font-size: 11px; font-weight: bold; padding: 2px 8px; border-radius: 9999px; }
        .badge-disconnected { background: #f2f3ff; color: #515f74; font-size: 11px; font-weight: bold; padding: 2px 8px; border-radius: 9999px; }
        
        .swatch { width: 24px; height: 24px; border-radius: 50%; cursor: pointer; flex-shrink: 0; transition: transform .12s; }
        .swatch:hover { transform: scale(1.15); }
        .swatch.selected { outline: 2px solid #131b2e; outline-offset: 3px; }
        
        .theme-card { flex: 1; border: 1px solid #c7c4d8; border-radius: 8px; padding: 10px 14px; cursor: pointer; display: flex; align-items: center; gap: 10px; background: #faf8ff; transition: border-color .15s; }
        .theme-card.selected { border-color: #3525cd; background: #e2dfff; }
        .theme-card .material-symbols-outlined { font-size: 18px; color: #464555; }
        .theme-card.selected .material-symbols-outlined { color: #3525cd; }
        
        .font-preview { font-size: 13px; color: #464555; margin-top: 6px; padding: 8px 10px; background: #faf8ff; border-radius: 12px; }
        .pw-field { position: relative; }
        .pw-field input { padding-right: 38px; }
        .pw-toggle { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: #515f74; padding: 2px; display: flex; align-items: center; }
        .pw-toggle .material-symbols-outlined { font-size: 18px; }
        .divider { height: 1px; background: #c7c4d8; margin: 20px 0; }
      `}</style>

      <div className="settings-page">
        <div className="settings-section">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 21, fontWeight: 'bold', color: '#131b2e' }}>Settings</h1>
          </div>

          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
            <nav style={{ width: 172, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button className={`nav-btn ${activeTab === 'general' ? 'active' : ''}`} onClick={() => switchTab('general')}>
                <span className="material-symbols-outlined">person</span>General
              </button>
              <button className={`nav-btn ${activeTab === 'appearance' ? 'active' : ''}`} onClick={() => switchTab('appearance')}>
                <span className="material-symbols-outlined">palette</span>Appearance
              </button>
              <button className={`nav-btn ${activeTab === 'connectors' ? 'active' : ''}`} onClick={() => switchTab('connectors')}>
                <span className="material-symbols-outlined">api</span>Connectors
              </button>
              <button className={`nav-btn ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => switchTab('privacy')}>
                <span className="material-symbols-outlined">lock</span>Privacy
              </button>
            </nav>

            <div style={{ flex: 1, minWidth: 0 }}>
              {/* ── GENERAL ── */}
              {activeTab === 'general' && (
                <div className="settings-card">
                  <p className="sec-head">Profile picture</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                    <div className="avatar" onClick={() => fileInputRef.current?.click()} title="Click to change photo" style={{ backgroundImage: avatarUrl ? `url(${avatarUrl})` : 'none' }}>
                      {!avatarUrl && avatarStr}
                      <div className="avatar-overlay"><span className="material-symbols-outlined" style={{ fontSize: 24, color: '#fff' }}>photo_camera</span></div>
                    </div>
                    <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
                    <div>
                      <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>Upload photo</button>
                      <p className="hint" style={{ marginTop: 6 }}>JPG or PNG, max 2 MB.</p>
                    </div>
                  </div>

                  <p className="sec-head">Identity</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
                    <div>
                      <label className="label">Username</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#777587' }}>@</span>
                        <input type="text" value={username} onChange={e => { setUsername(e.target.value); handleNameChange(e.target.value); }} style={{ paddingLeft: 26 }} />
                      </div>
                      <p className="hint">This is the name that is displayed to people.</p>
                    </div>
                    <div>
                      <label className="label">Skills &amp; Expertise <span style={{ fontWeight: 400, color: '#777587', textTransform: 'none' }}>(optional)</span></label>
                      <textarea placeholder="e.g. React, Python, UI design, data analysis…" value={skills} onChange={e => setSkills(e.target.value)}></textarea>
                    </div>
                    <div>
                      <label className="label">GitHub username</label>
                      <input type="text" value={githubUsername} placeholder="e.g. adityasharma" onChange={e => setGithubUsername(e.target.value)} />
                      <p className="hint">Used to attribute commits on the GitHub monitor panel.</p>
                    </div>
                  </div>

                  <p className="sec-head">Account</p>
                  <div className="field-row">
                    <div><p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Email address</p><p className="hint" style={{ marginTop: 2 }}>Managed by your OAuth provider.</p></div>
                    <p style={{ fontSize: 13, color: '#464555' }}>{user?.email || ''}</p>
                  </div>
                  <div className="field-row">
                    <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Member since</p>
                    <p style={{ fontSize: 13, color: '#464555' }}>{memberSince || 'Unknown'}</p>
                  </div>

                  {hasChanges && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20, paddingTop: 16, borderTop: '1px solid #c7c4d8' }}>
                      <button className="btn-primary" onClick={handleSave}>Save changes</button>
                      {showSavedMsg && (
                        <span style={{ fontSize: 12, color: '#16A34A', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span> Saved
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── APPEARANCE ── */}
              {activeTab === 'appearance' && (
                <div className="settings-card">
                  <p className="sec-head">Theme</p>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
                    <div className={`theme-card ${theme === 'light' ? 'selected' : ''}`} onClick={() => setTheme('light')}>
                      <span className="material-symbols-outlined">light_mode</span>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Light</p>
                        <p style={{ fontSize: 11, color: '#777587' }}>Default</p>
                      </div>
                    </div>
                    <div className={`theme-card ${theme === 'dark' ? 'selected' : ''}`} onClick={() => setTheme('dark')}>
                      <span className="material-symbols-outlined">dark_mode</span>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Dark</p>
                        <p style={{ fontSize: 11, color: '#777587' }}>Easy on eyes</p>
                      </div>
                    </div>
                    <div className={`theme-card ${theme === 'system' ? 'selected' : ''}`} onClick={() => setTheme('system')}>
                      <span className="material-symbols-outlined">devices</span>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>System</p>
                        <p style={{ fontSize: 11, color: '#777587' }}>Follows OS</p>
                      </div>
                    </div>
                  </div>

                  <p className="sec-head">Accent colour</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                    <div className={`swatch ${accent === 'primary' ? 'selected' : ''}`} style={{ background: '#3525cd' }} onClick={() => setAccent('primary')} title="Primary"></div>
                    <div className={`swatch ${accent === 'indigo' ? 'selected' : ''}`} style={{ background: '#4F46E5' }} onClick={() => setAccent('indigo')} title="Indigo (default)"></div>
                    <div className={`swatch ${accent === 'violet' ? 'selected' : ''}`} style={{ background: '#7C3AED' }} onClick={() => setAccent('violet')} title="Violet"></div>
                    <div className={`swatch ${accent === 'sky' ? 'selected' : ''}`} style={{ background: '#0284C7' }} onClick={() => setAccent('sky')} title="Sky"></div>
                    <div className={`swatch ${accent === 'teal' ? 'selected' : ''}`} style={{ background: '#0D9488' }} onClick={() => setAccent('teal')} title="Teal"></div>
                    <div className={`swatch ${accent === 'rose' ? 'selected' : ''}`} style={{ background: '#E11D48' }} onClick={() => setAccent('rose')} title="Rose"></div>
                  </div>

                  <p className="sec-head">Typography</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
                    <div>
                      <label className="label">Text size</label>
                      <select defaultValue="md">
                        <option value="sm">Small (12px base)</option>
                        <option value="md">Medium (14px base) — default</option>
                        <option value="lg">Large (16px base)</option>
                        <option value="xl">Extra large (18px base)</option>
                      </select>
                    </div>
                  </div>

                  <p className="sec-head">Layout</p>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Compact sidebar</p>
                      <p className="hint">Collapse sidebar labels, show icons only.</p>
                    </div>
                    <div className={`toggle-track ${toggles.compactSidebar ? 'on' : ''}`} onClick={() => toggleSetting('compactSidebar')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Show task IDs on Kanban cards</p>
                      <p className="hint">Displays the internal task identifier on each card.</p>
                    </div>
                    <div className={`toggle-track ${toggles.showTaskIds ? 'on' : ''}`} onClick={() => toggleSetting('showTaskIds')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Animate AI typing effect</p>
                      <p className="hint">Stream AI agent responses as they're generated.</p>
                    </div>
                    <div className={`toggle-track ${toggles.animateAi ? 'on' : ''}`} onClick={() => toggleSetting('animateAi')}><div className="toggle-thumb"></div></div>
                  </div>
                </div>
              )}

              {/* ── CONNECTORS ── */}
              {activeTab === 'connectors' && (
                <div className="settings-card">
                  <p style={{ fontSize: 13, color: '#464555', marginBottom: 20 }}>Connect external services to power GitHub monitoring and team collaboration.</p>

                  <p className="sec-head">Developer tools</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
                    <div className="conn-card">
                      <div className={`conn-icon ${connState.github ? 'on' : 'off'}`}>
                        <span className="material-symbols-outlined">code</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                          <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>GitHub</p>
                          <span className={connState.github ? 'badge-connected' : 'badge-disconnected'}>{connState.github ? 'Connected' : 'Not connected'}</span>
                        </div>
                        <p className="hint">Commit tracking, PR monitoring, contributor stats, documentation health.</p>
                      </div>
                      <button className={connState.github ? 'btn-danger' : 'btn-primary'} onClick={() => toggleConn('github')}>{connState.github ? 'Disconnect' : 'Connect'}</button>
                    </div>
                  </div>

                  <p className="sec-head">Google workspace</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="conn-card">
                      <div className={`conn-icon ${connState.drive ? 'on' : 'off'}`}>
                        <span className="material-symbols-outlined">folder</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                          <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Google Drive</p>
                          <span className={connState.drive ? 'badge-connected' : 'badge-disconnected'}>{connState.drive ? 'Connected' : 'Not connected'}</span>
                        </div>
                        <p className="hint">Attach project documents and share resources with your team.</p>
                      </div>
                      <button className={connState.drive ? 'btn-danger' : 'btn-primary'} onClick={() => toggleConn('drive')}>{connState.drive ? 'Disconnect' : 'Connect'}</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── PRIVACY ── */}
              {activeTab === 'privacy' && (
                <div className="settings-card">
                  <p style={{ fontSize: 13, color: '#464555', marginBottom: 20 }}>Control what teammates can see and how AI features use your data.</p>

                  <p className="sec-head">Visibility</p>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Show my activity to teammates</p>
                      <p className="hint">Teammates can see when you last committed and updated tasks.</p>
                    </div>
                    <div className={`toggle-track ${toggles.showActivity ? 'on' : ''}`} onClick={() => toggleSetting('showActivity')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Include me in progress comparisons</p>
                      <p className="hint">Your stats appear in team progress charts.</p>
                    </div>
                    <div className={`toggle-track ${toggles.includeProgress ? 'on' : ''}`} onClick={() => toggleSetting('includeProgress')}><div className="toggle-thumb"></div></div>
                  </div>

                  <div className="divider"></div>
                  <p className="sec-head">AI &amp; data</p>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Allow AI agents to analyse my tasks</p>
                      <p className="hint">Disabling this excludes you from bottleneck and step-generator prompts.</p>
                    </div>
                    <div className={`toggle-track ${toggles.allowAiAnalyse ? 'on' : ''}`} onClick={() => toggleSetting('allowAiAnalyse')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Allow AI to reference my GitHub commits</p>
                      <p className="hint">Used by the Bottleneck Detector to assess your activity level.</p>
                    </div>
                    <div className={`toggle-track ${toggles.allowAiCommits ? 'on' : ''}`} onClick={() => toggleSetting('allowAiCommits')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Allow AI to read my Google Drive data</p>
                      <p className="hint">Lets agents reference attached documents when generating suggestions.</p>
                    </div>
                    <div className={`toggle-track ${toggles.allowAiDrive ? 'on' : ''}`} onClick={() => toggleSetting('allowAiDrive')}><div className="toggle-thumb"></div></div>
                  </div>

                  <div className="divider"></div>
                  <p className="sec-head">Notifications</p>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Daily email digest</p>
                      <p className="hint">Receive the AI-generated project summary each morning.</p>
                    </div>
                    <div className={`toggle-track ${toggles.emailDigest ? 'on' : ''}`} onClick={() => toggleSetting('emailDigest')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Task assignment alerts</p>
                      <p className="hint">Email when a new task is assigned to you.</p>
                    </div>
                    <div className={`toggle-track ${toggles.taskAlerts ? 'on' : ''}`} onClick={() => toggleSetting('taskAlerts')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Conflict alerts</p>
                      <p className="hint">Email when a conflict is raised involving you.</p>
                    </div>
                    <div className={`toggle-track ${toggles.conflictAlerts ? 'on' : ''}`} onClick={() => toggleSetting('conflictAlerts')}><div className="toggle-thumb"></div></div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Deadline warnings</p>
                      <p className="hint">Email reminders 24 h before milestone deadlines.</p>
                    </div>
                    <div className={`toggle-track ${toggles.deadlineWarnings ? 'on' : ''}`} onClick={() => toggleSetting('deadlineWarnings')}><div className="toggle-thumb"></div></div>
                  </div>

                  <div className="divider"></div>
                  <p className="sec-head">Password &amp; protection</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
                    <button className="btn-primary" onClick={() => setShowPasswordModal(true)}>Update password</button>

                    {showPasswordModal && (
                      <div className="modal-backdrop" onClick={() => setShowPasswordModal(false)}>
                        <div className="modal" onClick={e => e.stopPropagation()}>
                          <h2>Update password</h2>
                          <div className="pw-field">
                            <label className="label">Current password</label>
                            <input type={showPw.cur ? 'text' : 'password'} placeholder="Enter current password" value={pwData.cur} onChange={e => setPwData(p => ({ ...p, cur: e.target.value }))} />
                            <button className="pw-toggle" onClick={() => setShowPw(p => ({ ...p, cur: !p.cur }))}>
                              <span className="material-symbols-outlined">{showPw.cur ? 'visibility_off' : 'visibility'}</span>
                            </button>
                          </div>
                          <div className="pw-field">
                            <label className="label">New password</label>
                            <input type={showPw.new ? 'text' : 'password'} placeholder="At least 8 characters" value={pwData.new} onChange={e => setPwData(p => ({ ...p, new: e.target.value }))} />
                            <button className="pw-toggle" onClick={() => setShowPw(p => ({ ...p, new: !p.new }))}>
                              <span className="material-symbols-outlined">{showPw.new ? 'visibility_off' : 'visibility'}</span>
                            </button>
                          </div>
                          <div className="pw-field">
                            <label className="label">Confirm new password</label>
                            <input type={showPw.conf ? 'text' : 'password'} placeholder="Repeat new password" value={pwData.conf} onChange={e => setPwData(p => ({ ...p, conf: e.target.value }))} />
                            <button className="pw-toggle" onClick={() => setShowPw(p => ({ ...p, conf: !p.conf }))}>
                              <span className="material-symbols-outlined">{showPw.conf ? 'visibility_off' : 'visibility'}</span>
                            </button>
                          </div>
                          <div className="button-row">
                            <button className="btn-primary" onClick={handlePwChange}>Save</button>
                            <button className="btn-secondary" onClick={() => setShowPasswordModal(false)}>Cancel</button>
                          </div>
                          {pwMsg.show && (
                            <p style={{ color: pwMsg.type === 'error' ? '#DC2626' : '#16A34A', fontWeight: 'bold' }}>{pwMsg.text}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="toggle-row" style={{ borderBottom: 'none', marginTop: 4 }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Two-factor authentication</p>
                      <p className="hint">Add an extra layer of security to your account.</p>
                    </div>
                    <div className={`toggle-track ${toggles.twoFactor ? 'on' : ''}`} onClick={() => toggleSetting('twoFactor')}><div className="toggle-thumb"></div></div>
                  </div>

                  <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid #FECACA' }}>
                    <p style={{ fontSize: 11, fontWeight: 'bold', color: '#DC2626', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 12 }}>Danger zone</p>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 'bold', color: '#131b2e' }}>Delete account</p>
                        <p className="hint">Permanently remove your account and all associated data. This cannot be undone.</p>
                      </div>
                      <button className="btn-danger" onClick={confirmDelete}>Delete account</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
