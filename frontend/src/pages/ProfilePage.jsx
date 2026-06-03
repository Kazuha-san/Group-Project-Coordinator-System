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
              </div>
            </div>
          </div>
        </div>


      </div>

    </div>
  )
}

