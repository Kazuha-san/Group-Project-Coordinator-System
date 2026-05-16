import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'

export default function ProfilePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('general')
  const [toast, setToast] = useState(null)
  
  // General Info State
  const [generalEdit, setGeneralEdit] = useState({ name: false, username: false, email: false })
  const [generalData, setGeneralData] = useState({
    name: 'Dr. Alan Grant',
    username: 'dr.alan_grant',
    email: 'alan@projectsync.dev',
    role: 'Project Coordinator'
  })

  // Accounts State
  const [ghLinked, setGhLinked] = useState(true)
  const [ghUsername, setGhUsername] = useState('@alan-grant-dev')
  const [gmLinked, setGmLinked] = useState(true)
  const [gmEmail, setGmEmail] = useState('alan@projectsync.dev')

  // Password State
  const [pwdNew, setPwdNew] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  const toggleEdit = (field) => {
    setGeneralEdit(prev => ({ ...prev, [field]: !prev[field] }))
  }

  const saveGeneral = () => {
    setGeneralEdit({ name: false, username: false, email: false })
    showToast('✓ Profile updated successfully')
  }

  const toggleAccount = (type) => {
    if (type === 'github') setGhLinked(!ghLinked)
    if (type === 'google') setGmLinked(!gmLinked)
  }

  const saveAccount = (type, val) => {
    if (type === 'github' && val) {
      setGhUsername(val.startsWith('@') ? val : '@' + val)
      setGhLinked(true)
      showToast('✓ GitHub account updated')
    }
    if (type === 'google' && val) {
      setGmEmail(val)
      setGmLinked(true)
      showToast('✓ Google account updated')
    }
  }

  const checkStrength = (val) => {
    let score = 0
    if (val.length >= 8) score++
    if (/[A-Z]/.test(val)) score++
    if (/[0-9]/.test(val)) score++
    if (/[^A-Za-z0-9]/.test(val)) score++
    const configs = [
      { w: '0%', bg: '#e2e8f0', txt: '' },
      { w: '25%', bg: '#ef4444', txt: 'Weak' },
      { w: '50%', bg: '#f97316', txt: 'Fair' },
      { w: '75%', bg: '#eab308', txt: 'Good' },
      { w: '100%', bg: '#22c55e', txt: 'Strong ✓' },
    ]
    return configs[score]
  }

  const pwdStrength = checkStrength(pwdNew)

  return (
    <DashboardLayout title="My Profile">
      <div className="p-6 md:p-8 max-w-5xl mx-auto flex flex-col md:flex-row gap-6">
        
        {/* LEFT COL */}
        <div className="w-full md:w-64 shrink-0 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-[#c7c4d8] p-6 flex flex-col items-center text-center shadow-sm">
            <div className="relative w-20 h-20 mb-3">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-3xl font-bold border-4 border-white shadow-sm">
                {generalData.name.split(' ').map(w => w[0]).join('').substring(0, 2).replace('.', '')}
              </div>
              <button className="absolute bottom-0 right-0 w-7 h-7 bg-[#4f46e5] text-white rounded-full flex items-center justify-center border-2 border-white hover:bg-[#3525cd] transition-colors">
                <span className="material-symbols-outlined text-sm">photo_camera</span>
              </button>
            </div>
            <div className="text-base font-semibold text-[#131b2e]">{generalData.name}</div>
            <div className="text-xs text-[#464555] mt-1">{generalData.role}</div>
            <div className="text-xs font-semibold text-[#3525cd] bg-[#eaedff] rounded-full px-3 py-1 mt-3">
              {generalData.email}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <button 
              onClick={() => setActiveTab('general')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${activeTab === 'general' ? 'bg-[#eaedff] text-[#3525cd] font-semibold' : 'text-[#464555] hover:bg-[#f2f3ff]'}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${activeTab === 'general' ? 'bg-[#3525cd] text-white' : 'bg-[#e2e7ff] text-[#3525cd]'}`}>
                <span className="material-symbols-outlined text-sm">person</span>
              </div>
              General Info
            </button>
            <button 
              onClick={() => setActiveTab('accounts')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${activeTab === 'accounts' ? 'bg-[#d5e3fc] text-[#131b2e] font-semibold' : 'text-[#464555] hover:bg-[#f2f3ff]'}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${activeTab === 'accounts' ? 'bg-[#0052cc] text-white' : 'bg-[#d5e3fc] text-[#0052cc]'}`}>
                <span className="material-symbols-outlined text-sm">link</span>
              </div>
              Connected Accounts
            </button>
            <button 
              onClick={() => setActiveTab('password')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${activeTab === 'password' ? 'bg-[#ffdad6] text-[#93000a] font-semibold' : 'text-[#464555] hover:bg-[#f2f3ff]'}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${activeTab === 'password' ? 'bg-[#ba1a1a] text-white' : 'bg-[#ffdad6] text-[#ba1a1a]'}`}>
                <span className="material-symbols-outlined text-sm">lock</span>
              </div>
              Password
            </button>
          </div>
        </div>

        {/* RIGHT COL */}
        <div className="flex-1 bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6 md:p-8">
          
          {/* GENERAL TAB */}
          {activeTab === 'general' && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-semibold text-[#131b2e] mb-1">General Information</h2>
              <p className="text-sm text-[#464555] mb-6">Update your display name and username</p>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Full Name</label>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      value={generalData.name} 
                      disabled={!generalEdit.name}
                      onChange={e => setGeneralData({...generalData, name: e.target.value})}
                      className="flex-1 px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] focus:border-[#3525cd] outline-none disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                    />
                    <button onClick={() => toggleEdit('name')} className="px-4 py-2 border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#3525cd] hover:bg-[#eaedff] transition-colors w-20">
                      {generalEdit.name ? 'Done' : 'Edit'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Username</label>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      value={generalData.username} 
                      disabled={!generalEdit.username}
                      onChange={e => setGeneralData({...generalData, username: e.target.value})}
                      className="flex-1 px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] focus:border-[#3525cd] outline-none disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                    />
                    <button onClick={() => toggleEdit('username')} className="px-4 py-2 border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#3525cd] hover:bg-[#eaedff] transition-colors w-20">
                      {generalEdit.username ? 'Done' : 'Edit'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Email Address</label>
                  <div className="flex gap-3">
                    <input 
                      type="email" 
                      value={generalData.email} 
                      disabled={!generalEdit.email}
                      onChange={e => setGeneralData({...generalData, email: e.target.value})}
                      className="flex-1 px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] focus:border-[#3525cd] outline-none disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                    />
                    <button onClick={() => toggleEdit('email')} className="px-4 py-2 border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#3525cd] hover:bg-[#eaedff] transition-colors w-20">
                      {generalEdit.email ? 'Done' : 'Edit'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Role</label>
                  <input type="text" value={generalData.role} disabled className="w-full px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] opacity-60 cursor-not-allowed" />
                </div>

                <div className="pt-4 flex justify-end">
                  <button onClick={saveGeneral} className="bg-[#3525cd] hover:bg-[#4f46e5] text-white font-semibold py-2 px-6 rounded-lg transition-colors text-sm shadow-sm">
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ACCOUNTS TAB */}
          {activeTab === 'accounts' && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-semibold text-[#131b2e] mb-1">Connected Accounts</h2>
              <p className="text-sm text-[#464555] mb-6">Manage your GitHub and Google connections</p>

              <div className="space-y-4">
                {/* GitHub */}
                <div className="border border-[#c7c4d8] rounded-xl p-4 bg-[#faf8ff] flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white border border-[#c7c4d8] rounded-lg flex items-center justify-center">
                      <img src="https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png" alt="GitHub" className="w-6 h-6 object-contain opacity-80" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#131b2e]">GitHub</div>
                      <div className="text-xs text-[#464555]">{ghLinked ? ghUsername : 'Not connected'}</div>
                    </div>
                  </div>
                  <button 
                    onClick={() => toggleAccount('github')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${ghLinked ? 'bg-[#ffdad6] text-[#ba1a1a] border-[#ffb4ab] hover:bg-[#ffb4ab]' : 'bg-[#eaedff] text-[#3525cd] border-[#c7c4d8] hover:bg-[#d5e3fc]'}`}
                  >
                    {ghLinked ? 'Unlink' : 'Connect'}
                  </button>
                </div>
                {!ghLinked && (
                  <div className="flex gap-3 pl-14">
                    <input type="text" placeholder="@your-github-username" id="ghNewInput" className="flex-1 px-3 py-1.5 bg-white border border-[#c7c4d8] rounded text-sm focus:border-[#3525cd] outline-none" />
                    <button onClick={() => saveAccount('github', document.getElementById('ghNewInput').value)} className="bg-[#3525cd] text-white px-4 py-1.5 rounded text-xs font-semibold hover:bg-[#4f46e5]">Save</button>
                  </div>
                )}

                {/* Google */}
                <div className="border border-[#c7c4d8] rounded-xl p-4 bg-[#faf8ff] flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white border border-[#c7c4d8] rounded-lg flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#131b2e]">Google</div>
                      <div className="text-xs text-[#464555]">{gmLinked ? gmEmail : 'Not connected'}</div>
                    </div>
                  </div>
                  <button 
                    onClick={() => toggleAccount('google')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${gmLinked ? 'bg-[#ffdad6] text-[#ba1a1a] border-[#ffb4ab] hover:bg-[#ffb4ab]' : 'bg-[#eaedff] text-[#3525cd] border-[#c7c4d8] hover:bg-[#d5e3fc]'}`}
                  >
                    {gmLinked ? 'Unlink' : 'Connect'}
                  </button>
                </div>
                {!gmLinked && (
                  <div className="flex gap-3 pl-14">
                    <input type="email" placeholder="your@gmail.com" id="gmNewInput" className="flex-1 px-3 py-1.5 bg-white border border-[#c7c4d8] rounded text-sm focus:border-[#3525cd] outline-none" />
                    <button onClick={() => saveAccount('google', document.getElementById('gmNewInput').value)} className="bg-[#3525cd] text-white px-4 py-1.5 rounded text-xs font-semibold hover:bg-[#4f46e5]">Save</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PASSWORD TAB */}
          {activeTab === 'password' && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-semibold text-[#131b2e] mb-1">Change Password</h2>
              <p className="text-sm text-[#464555] mb-6">Choose a strong password to keep your account secure</p>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Current Password</label>
                  <input type="password" placeholder="Enter current password" className="w-full px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">New Password</label>
                  <input type="password" value={pwdNew} onChange={e => setPwdNew(e.target.value)} placeholder="At least 8 characters" className="w-full px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] outline-none" />
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex-1 h-1.5 bg-[#e2e7ff] rounded-full overflow-hidden">
                      <div className="h-full transition-all duration-300" style={{ width: pwdStrength.w, backgroundColor: pwdStrength.bg }} />
                    </div>
                    <span className="text-xs font-bold w-12" style={{ color: pwdStrength.bg }}>{pwdStrength.txt}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#515f74] mb-1.5 uppercase tracking-wider">Confirm New Password</label>
                  <input type="password" placeholder="Re-enter new password" className="w-full px-4 py-2 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-sm text-[#131b2e] focus:ring-2 focus:ring-[#3525cd] outline-none" />
                </div>
                <div className="pt-4 flex justify-end">
                  <button onClick={() => showToast('✓ Password updated successfully')} className="bg-[#3525cd] hover:bg-[#4f46e5] text-white font-semibold py-2 px-6 rounded-lg transition-colors text-sm shadow-sm">
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#131b2e] text-white text-sm px-6 py-3 rounded-xl shadow-lg transition-all duration-300 z-50 flex items-center gap-2 ${toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
        {toast && (
           <>
             {toast.startsWith('✓') ? <span className="material-symbols-outlined text-[#22c55e] text-lg">check_circle</span> : null}
             {toast.startsWith('⚠') ? <span className="material-symbols-outlined text-[#eab308] text-lg">warning</span> : null}
             <span>{toast.replace(/^[✓⚠]\s*/, '')}</span>
           </>
        )}
      </div>
    </DashboardLayout>
  )
}
