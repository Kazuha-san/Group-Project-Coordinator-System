import { useNavigate } from 'react-router-dom'

export default function NewUserSetup() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen font-sans antialiased flex flex-col" style={{ backgroundColor: '#f0ece4' }}>
      {/* Header */}
      <header className="flex justify-between items-center px-12 py-4 max-w-7xl mx-auto w-full">
        <div className="font-bold text-2xl text-[#4b41e1]">ProjectSync</div>
        <button className="text-sm font-semibold text-[#4b41e1] hover:bg-[#eff4ff] transition-colors px-4 py-2 rounded-lg">
          Build With ProjectSync ↗
        </button>
      </header>

      {/* Main */}
      <main className="flex-grow flex flex-col items-center justify-center px-4 py-12">
        {/* Step Dots */}
        <div className="flex gap-2 mb-8">
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#4b41e1]" />
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#8d7168]/50 shadow-sm p-6 md:p-8 w-full max-w-md">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-[#0b1c30]">Almost there!</h1>
            <span className="bg-[#e2dfff] text-[#4b41e1] px-2.5 py-1 rounded-full text-xs font-bold tracking-wide">
              New account
            </span>
          </div>
          <p className="text-sm text-[#59413a] mb-8">Set up your username and password to finish</p>

          <form className="flex flex-col gap-5" onSubmit={e => { e.preventDefault(); navigate('/dashboard?new_user=true') }}>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Choose a username</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50"
                placeholder="e.g. alex_dev" type="text"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Create password</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50"
                placeholder="At least 8 characters" type="password"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#0b1c30]">Re-enter password</label>
              <input
                className="w-full bg-white border border-[#8d7168] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#4b41e1] focus:ring-2 focus:ring-[#4b41e1]/20 transition-all placeholder:text-[#59413a]/50"
                placeholder="Confirm your password" type="password"
              />
            </div>
            <button
              type="submit"
              className="mt-4 w-full bg-[#007f36] hover:bg-[#006329] text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm"
            >
              Complete sign up
              <span className="material-symbols-outlined text-lg">check</span>
            </button>
            <p className="text-center text-[11px] text-[#59413a]">Your Google account will be linked to this profile.</p>
          </form>
        </div>

        <button
          onClick={() => navigate('/login')}
          className="mt-8 text-sm font-semibold text-[#4b41e1] hover:text-[#645efb] transition-colors flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-base">arrow_left_alt</span>
          Back to start
        </button>
      </main>
    </div>
  )
}
