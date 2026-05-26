import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import GithubConnectionModal from '@/components/common/GithubConnectionModal'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user: currentUser, updateProfile, changePassword } = useApp()
  const { showToast } = useToast()
  const isGithubLinked = Boolean(currentUser?.github_username || currentUser?.github)
  
  const [editing, setEditing] = useState(false)
  const [profile, setProfile] = useState({ ...currentUser })
  
  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false)
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' })
  const [showGithubConnect, setShowGithubConnect] = useState(false)

  const handleSave = () => {
    if (editing) {
      updateProfile(profile)
      showToast('Profile updated successfully!', 'success')
    }
    setEditing(!editing)
  }

  const handleUpdatePassword = () => {
    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      showToast('Please fill in all password fields.', 'error')
      return
    }
    if (passwordData.new !== passwordData.confirm) {
      showToast('Passwords do not match.', 'error')
      return
    }
    if (passwordData.new.length < 6) {
      showToast('Password must be at least 6 characters.', 'error')
      return
    }

    const res = changePassword(passwordData.current, passwordData.new)
    if (res && res.success) {
      showToast('Password updated successfully!', 'success')
      setShowPasswordChange(false)
      setPasswordData({ current: '', new: '', confirm: '' })
    } else {
      showToast(res?.error || 'Failed to update password.', 'error')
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

      <div className="max-w-2xl mx-auto py-10 px-6">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden mb-6">
          <div className="h-32 bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] relative">
            <div className="absolute -bottom-12 left-8">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-3xl font-bold border-4 border-white shadow-lg">
                {currentUser.initials}
              </div>
            </div>
          </div>
          <div className="pt-16 pb-6 px-8">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#131b2e]">{currentUser.name}</h1>
                <p className="text-sm text-[#464555] mt-1">{currentUser.email}</p>
                <div className="flex items-center gap-3 mt-3">
                  <span className="bg-[#e2dfff] text-[#3525cd] px-3 py-1 rounded-full text-xs font-bold uppercase">{currentUser.role}</span>
                  <span className="text-xs text-[#777587] flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">code</span>
                    {currentUser.github_username || currentUser.github || 'No GitHub linked'}
                  </span>
                </div>
              </div>
              <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#3525cd] text-white hover:bg-[#4f46e5] transition-colors flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">{editing ? 'save' : 'edit'}</span>
                {editing ? 'Save' : 'Edit Profile'}
              </button>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#131b2e] mb-6">Profile Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* TODO: BACKEND INTEGRATION - PUT /api/users/:id to update profile */}
            <div>
              <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Full Name</label>
              {editing ? (
                <input className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" value={profile.name} onChange={e => setProfile(p => ({...p, name: e.target.value}))} />
              ) : (
                <p className="text-sm text-[#131b2e] font-medium">{currentUser.name}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Email</label>
              {editing ? (
                <input className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" value={profile.email} onChange={e => setProfile(p => ({...p, email: e.target.value}))} />
              ) : (
                <p className="text-sm text-[#131b2e] font-medium">{currentUser.email}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Username</label>
              {editing ? (
                <input className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" value={profile.username} onChange={e => setProfile(p => ({...p, username: e.target.value}))} />
              ) : (
                <p className="text-sm text-[#131b2e] font-medium">{currentUser.username}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">GitHub</label>
              {editing ? (
                <input className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" value={profile.github} onChange={e => setProfile(p => ({...p, github: e.target.value}))} />
              ) : (
                <p className="text-sm text-[#131b2e] font-medium">{currentUser.github_username || currentUser.github || 'Not specified'}</p>
              )}
            </div>
          </div>
        </div>

        {/* Password Change Section */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6 mt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-[#131b2e]">Security Settings</h2>
            <button 
              onClick={() => setShowPasswordChange(!showPasswordChange)}
              className="text-sm font-semibold text-[#3525cd] hover:text-[#4f46e5] transition-colors"
            >
              {showPasswordChange ? 'Cancel' : 'Change Password'}
            </button>
          </div>

          {showPasswordChange && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in border-t border-[#c7c4d8] pt-6">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Current Password</label>
                <input 
                  type="password" 
                  className="w-full md:w-1/2 border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" 
                  value={passwordData.current} 
                  onChange={e => setPasswordData(d => ({...d, current: e.target.value}))} 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">New Password</label>
                <input 
                  type="password" 
                  className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" 
                  value={passwordData.new} 
                  onChange={e => setPasswordData(d => ({...d, new: e.target.value}))} 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#515f74] mb-2 uppercase tracking-wider">Confirm New Password</label>
                <input 
                  type="password" 
                  className="w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none" 
                  value={passwordData.confirm} 
                  onChange={e => setPasswordData(d => ({...d, confirm: e.target.value}))} 
                />
              </div>
              <div className="col-span-1 md:col-span-2 flex justify-end">
                <button 
                  onClick={handleUpdatePassword} 
                  className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#131b2e] text-white hover:bg-[#283044] transition-colors"
                >
                  Update Password
                </button>
              </div>
            </div>
          )}
        </div>
        {/* Theme Toggle */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6 mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#131b2e]">Appearance</h2>
            <p className="text-sm text-[#666]">Toggle dark / light mode</p>
          </div>
          <div className="mt-4">
            <button
              onClick={() => {
                const current = document.documentElement.classList.toggle('dark')
                const isDark = document.documentElement.classList.contains('dark')
                try { localStorage.setItem('theme', isDark ? 'dark' : 'light') } catch (e) {}
              }}
              className="px-4 py-2 rounded-lg bg-[#3525cd] text-white hover:bg-[#4f46e5] transition-colors"
            >
              Toggle Theme
            </button>
          </div>
        </div>

        {/* GitHub Connection */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6 mt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#131b2e]">GitHub Connection</h2>
              <p className="text-sm text-[#666] mt-1">Connect GitHub here, not in the monitor page.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${isGithubLinked ? 'bg-[#e2e7ff] text-[#3525cd]' : 'bg-[#f2f3ff] text-[#515f74]'}`}>
                {isGithubLinked ? 'Connected' : 'Not connected'}
              </span>
              <button
                onClick={() => setShowGithubConnect(true)}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#3525cd] text-white hover:bg-[#4f46e5] transition-colors"
              >
                {isGithubLinked ? 'Reconnect' : 'Connect GitHub'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showGithubConnect && <GithubConnectionModal onClose={() => setShowGithubConnect(false)} />}
    </div>
  )
}

