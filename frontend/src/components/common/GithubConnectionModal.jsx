import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

export default function GithubConnectionModal({ onClose }) {
  const { user: currentUser, updateProfile } = useApp()
  const { showToast } = useToast()
  const [githubUsername, setGithubUsername] = useState(currentUser?.github_username || currentUser?.github || '')
  const [saving, setSaving] = useState(false)

  const handleConnect = async () => {
    const username = githubUsername.trim().replace(/^@/, '')
    if (!username) {
      showToast('Enter a GitHub username to connect.', 'error')
      return
    }

    setSaving(true)
    try {
      await updateProfile({ github_username: username })
      showToast('GitHub connected successfully!', 'success')
      onClose && onClose()
    } catch (err) {
      showToast(err?.message || 'Failed to connect GitHub.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div onClick={() => onClose && onClose()} className="fixed inset-0 bg-[#131b2e]/40 flex items-center justify-center p-4 md:p-0 z-[100]">
      {/* Modal Container */}
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-sm border border-[#e1bfb5] w-full max-w-[520px] overflow-hidden flex flex-col transform transition-all animate-fade-in">
        
        {/* Modal Header */}
        <div className="px-8 pt-8 pb-6 text-center border-b-[0.5px] border-[#e1bfb5]">
          <div className="w-16 h-16 bg-[#eaedff] rounded-full mx-auto flex items-center justify-center mb-4">
            <svg aria-hidden="true" className="w-8 h-8 text-[#131b2e]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"></path>
            </svg>
          </div>
          <h2 className="text-[24px] font-semibold text-[#131b2e] mb-2 font-headline">Connect GitHub Account</h2>
          <p className="text-[16px] text-[#59413a] max-w-sm mx-auto">
            Add your GitHub username so Nexus can match you with commits, pull requests, and team activity.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-8 bg-[#f8f9ff]">
          <label className="block text-[14px] font-semibold text-[#131b2e] mb-2 uppercase tracking-wider text-opacity-80" htmlFor="github-username">
            GitHub Username
          </label>
          <input
            id="github-username"
            value={githubUsername}
            onChange={e => setGithubUsername(e.target.value)}
            placeholder="your-github-username"
            className="w-full bg-white border border-[#e1bfb5] rounded-lg px-4 py-3 text-[15px] text-[#131b2e] placeholder:text-[#777587] focus:outline-none focus:ring-2 focus:ring-[#e2dfff] focus:border-[#4b41e1]"
          />
          <p className="text-[13px] text-[#59413a] mt-3">This is used to match your activity inside GitHub monitoring and progress dashboards.</p>
        </div>

        {/* Modal Footer (Actions) */}
        <div className="px-8 py-6 bg-white border-t-[0.5px] border-[#e1bfb5] flex flex-col gap-4">
          <button 
            onClick={handleConnect}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-[#4b41e1] hover:bg-[#645efb] text-white py-3 px-6 rounded-lg text-[14px] font-semibold transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[18px]">lock</span>
            {saving ? 'Saving...' : 'Connect GitHub'}
          </button>
            <div className="flex items-center justify-between mt-2">
            <button onClick={() => onClose && onClose()} className="text-[14px] text-[#59413a] hover:text-[#131b2e] transition-colors">Cancel</button>
            <a className="text-[14px] text-[#4b41e1] hover:text-[#645efb] flex items-center gap-1 transition-colors" href="#">
              Learn more about security
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </a>
          </div>
        </div>
        
      </div>
    </div>
  )
}
