import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { GITHUB_CONNECTOR_ENABLED } from '@/config/features'

function RoleBadge({ role }) {
  if (!role) return null
  const isLeader = role === 'leader'
  const isAdmin = role === 'admin'
  if (!isLeader && !isAdmin) return null

  const label = isLeader ? 'Leader' : 'Admin'
  const style = isLeader
    ? 'bg-[#a44100] text-[#ffd2be]'
    : 'bg-[#ffefc5] text-[#b45309]'

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${style}`}>
      <span className="material-symbols-outlined text-[13px]">{isLeader ? 'star' : 'shield'}</span>
      {label}
    </span>
  )
}

function SkillChip({ label }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#eaedff] text-[#3525cd] text-xs font-semibold border border-[#c7c4d8] hover:bg-[#e2dfff] transition-colors">
      <span className="material-symbols-outlined text-[14px]">check_circle</span>
      {label}
    </span>
  )
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user: currentUser } = useApp()

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf8ff]">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="material-symbols-outlined text-4xl text-[#c7c4d8] animate-spin">progress_activity</span>
          <p className="text-sm text-[#777587]">Loading profile…</p>
        </div>
      </div>
    )
  }

  const skillsRaw = currentUser.skills || currentUser.bio || currentUser.skill_description || ''
  const skillChips = skillsRaw
    ? skillsRaw
        .split(/[,\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
    : []

  const memberSince = currentUser.created_at
    ? new Date(currentUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null

  const hasNickname = currentUser.nickname && currentUser.nickname !== currentUser.name

  return (
    <div className="min-h-screen bg-[#faf8ff]">
      {/* Top nav bar */}
      <header className="bg-white border-b border-[#c7c4d8] h-16 flex items-center justify-between px-6 sm:px-8 sticky top-0 z-10">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-medium text-[#464555] hover:text-[#3525cd] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          <span className="hidden sm:inline">Back</span>
        </button>
        <span className="text-sm font-semibold text-[#131b2e]">My Profile</span>
        <button
          onClick={() => navigate('/settings')}
          className="flex items-center gap-1.5 text-sm font-semibold text-[#3525cd] border border-[#c7c4d8] rounded-full px-4 py-1.5 hover:bg-[#eaedff] transition-colors"
        >
          <span className="material-symbols-outlined text-[17px]">edit</span>
          Edit
        </button>
      </header>

      <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6 flex flex-col gap-4 animate-fade-in">

        {/* ── Hero card ─────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden">

          {/* Gradient banner with subtle dot-grid pattern */}
          <div
            className="h-32 relative"
            style={{
              background: 'linear-gradient(135deg, #3525cd 0%, #4f46e5 45%, #7c3aed 100%)',
            }}
          >
            {/* Dot-grid texture overlay */}
            <svg
              className="absolute inset-0 w-full h-full opacity-10"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern id="dots" x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="white" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dots)" />
            </svg>

            {/* Soft orbs */}
            <div className="absolute top-3 right-6 w-20 h-20 rounded-full bg-white/10 blur-xl" />
            <div className="absolute -bottom-4 left-1/2 w-28 h-16 rounded-full bg-violet-400/20 blur-2xl" />
          </div>

          {/* Avatar + name row */}
          <div className="px-6 sm:px-8 pb-7 pt-0 relative">
            {/* Avatar — overlaps banner */}
            <div className="absolute -top-[52px] left-6 sm:left-8">
              {currentUser.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.name}
                  className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-3xl font-bold border-4 border-white shadow-lg select-none">
                  {currentUser.initials || (currentUser.name || '?').slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Name + meta */}
            <div className="pt-16 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-[#131b2e] leading-tight">{currentUser.name}</h1>
                <RoleBadge role={currentUser.role} />
              </div>

              {hasNickname && (
                <p className="text-sm text-[#777587] italic">"{currentUser.nickname}"</p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-0.5">
                {memberSince && (
                  <span className="flex items-center gap-1 text-xs text-[#777587]">
                    <span className="material-symbols-outlined text-[14px]">calendar_month</span>
                    Member since {memberSince}
                  </span>
                )}
                {GITHUB_CONNECTOR_ENABLED && currentUser.github_username && (
                  <a
                    href={`https://github.com/${currentUser.github_username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-[#3525cd] hover:underline"
                  >
                    <span className="material-symbols-outlined text-[14px]">terminal</span>
                    @{currentUser.github_username}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Skills & Expertise ────────────────────── */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#eaedff] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px] text-[#3525cd]">psychology</span>
            </div>
            <h2 className="text-sm font-bold text-[#131b2e] uppercase tracking-wider">Skills &amp; Expertise</h2>
          </div>

          {skillChips.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skillChips.map((chip, i) => (
                <SkillChip key={i} label={chip} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-[#f2f3ff] flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-[#c7c4d8]">auto_awesome</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#464555]">No skills listed yet</p>
                <p className="text-xs text-[#777587] mt-0.5">Let the team know what you're great at.</p>
              </div>
              <button
                onClick={() => navigate('/settings')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3525cd] hover:text-[#4f46e5] border border-[#c7c4d8] rounded-full px-3 py-1.5 hover:bg-[#eaedff] transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">add</span>
                Add your skills
              </button>
            </div>
          )}
        </div>

        {/* ── Contact & Identifiers ─────────────────── */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#eaedff] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px] text-[#3525cd]">badge</span>
            </div>
            <h2 className="text-sm font-bold text-[#131b2e] uppercase tracking-wider">Contact</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Email */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f2f3ff] border border-[#e2e7ff]">
              <div className="w-9 h-9 rounded-lg bg-white border border-[#c7c4d8] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px] text-[#464555]">mail</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#777587] uppercase tracking-wider mb-0.5">Email</p>
                <p className="text-sm font-medium text-[#131b2e] truncate">{currentUser.email}</p>
              </div>
            </div>

            {/* GitHub */}
            {GITHUB_CONNECTOR_ENABLED && currentUser.github_username ? (
              <a
                href={`https://github.com/${currentUser.github_username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#f2f3ff] border border-[#e2e7ff] hover:bg-[#eaedff] hover:border-[#c7c4d8] transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-white border border-[#c7c4d8] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#464555]">terminal</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-[#777587] uppercase tracking-wider mb-0.5">GitHub</p>
                  <p className="text-sm font-medium text-[#3525cd] group-hover:underline truncate">
                    @{currentUser.github_username}
                  </p>
                </div>
                <span className="material-symbols-outlined text-[14px] text-[#777587] ml-auto shrink-0">open_in_new</span>
              </a>
            ) : GITHUB_CONNECTOR_ENABLED ? (
              <button
                onClick={() => navigate('/settings')}
                className="flex items-center gap-3 p-3 rounded-xl bg-[#f2f3ff] border border-dashed border-[#c7c4d8] hover:bg-[#eaedff] transition-colors group text-left"
              >
                <div className="w-9 h-9 rounded-lg bg-white border border-[#c7c4d8] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-[#c7c4d8]">terminal</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-[#777587] uppercase tracking-wider mb-0.5">GitHub</p>
                  <p className="text-xs text-[#3525cd] group-hover:underline">Connect in Settings →</p>
                </div>
              </button>
            ) : null}
          </div>
        </div>

      </div>
    </div>
  )
}