import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user: currentUser } = useApp()

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf8ff]">
        <div className="text-center text-sm text-[#475569]">Loading profile...</div>
      </div>
    )
  }

  const skills = currentUser.skills || currentUser.bio || ''
  const memberSince = currentUser.created_at
    ? new Date(currentUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null

  return (
    <div className="min-h-screen bg-[#faf8ff]">
      <header className="bg-white border-b border-[#c7c4d8] h-16 flex items-center px-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-medium text-[#464555] hover:text-[#3525cd] transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Back
        </button>
      </header>

      <div className="max-w-2xl mx-auto py-10 px-6 flex flex-col gap-5">

        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-[#4f46e5] to-[#7c3aed]" />
          <div className="px-8 pb-7 pt-0 relative">
            <div className="absolute -top-12 left-8">
              {currentUser.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.name}
                  className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white flex items-center justify-center text-3xl font-bold border-4 border-white shadow-lg">
                  {currentUser.initials}
                </div>
              )}
            </div>
            <div className="pt-16 flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#131b2e]">{currentUser.name}</h1>
                {currentUser.nickname && currentUser.nickname !== currentUser.name && (
                  <p className="text-sm text-[#777587] mt-0.5">"{currentUser.nickname}"</p>
                )}
                <p className="text-sm text-[#464555] mt-1">{currentUser.email}</p>
                {memberSince && (
                  <p className="text-xs text-[#777587] mt-1">Member since {memberSince}</p>
                )}
              </div>
              <button
                onClick={() => navigate('/settings')}
                className="flex items-center gap-1.5 text-sm font-medium text-[#3525cd] hover:text-[#4f46e5] transition-colors border border-[#c7c4d8] rounded-lg px-3 py-1.5 hover:bg-[#f2f3ff]"
              >
                <span className="material-symbols-outlined text-base">edit</span>
                Edit
              </button>
            </div>
          </div>
        </div>

        {/* Skills & Expertise */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined text-[#3525cd]">psychology</span>
            <h2 className="text-base font-semibold text-[#131b2e]">Skills &amp; Expertise</h2>
          </div>
          {skills ? (
            <p className="text-sm text-[#464555] leading-relaxed whitespace-pre-wrap">{skills}</p>
          ) : (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <span className="material-symbols-outlined text-3xl text-[#c7c4d8]">badge</span>
              <p className="text-sm text-[#777587]">No skills added yet.</p>
              <button
                onClick={() => navigate('/settings')}
                className="text-xs text-[#3525cd] hover:underline transition-colors"
              >
                Add your skills in Settings →
              </button>
            </div>
          )}
        </div>

        {/* Identifiers */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#3525cd]">tag</span>
            <h2 className="text-base font-semibold text-[#131b2e]">Identifiers</h2>
          </div>
          <div className="flex flex-col gap-3">
            {currentUser.github_username && (
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#464555] text-xl">terminal</span>
                <div>
                  <p className="text-xs text-[#777587] font-medium uppercase tracking-wide">GitHub</p>
                  <a
                    href={`https://github.com/${currentUser.github_username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-[#3525cd] hover:underline"
                  >
                    @{currentUser.github_username}
                  </a>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[#464555] text-xl">mail</span>
              <div>
                <p className="text-xs text-[#777587] font-medium uppercase tracking-wide">Email</p>
                <p className="text-sm text-[#131b2e]">{currentUser.email}</p>
              </div>
            </div>
            {!currentUser.github_username && (
              <button
                onClick={() => navigate('/settings')}
                className="text-xs text-[#3525cd] hover:underline self-start mt-1 transition-colors"
              >
                Connect GitHub in Settings →
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}