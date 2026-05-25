import { useApp } from '@/contexts/AppContext'

export default function GithubConnectionModal({ onClose }) {
  const { linkGithub } = useApp()

  const handleConnect = () => {
    linkGithub()
    onClose && onClose()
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
            Nexus needs access to your GitHub repositories to monitor commits, pull requests, and activity timelines.
          </p>
        </div>

        {/* Modal Body (Permissions List) */}
        <div className="p-8 bg-[#f8f9ff]">
          <h3 className="text-[14px] font-semibold text-[#131b2e] mb-4 uppercase tracking-wider text-opacity-80">Permissions Requested</h3>
          <ul className="space-y-4">
            <li className="flex items-start gap-4">
              <span className="material-symbols-outlined text-[#4b41e1] mt-0.5 fill">code</span>
              <div>
                <p className="text-[16px] font-medium text-[#131b2e]">Repository Code (Read-Only)</p>
                <p className="text-[14px] text-[#59413a]">Access to view code, commit history, and branches.</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="material-symbols-outlined text-[#4b41e1] mt-0.5 fill">forum</span>
              <div>
                <p className="text-[16px] font-medium text-[#131b2e]">Issues & Pull Requests</p>
                <p className="text-[14px] text-[#59413a]">View discussions, statuses, and linked issues.</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="material-symbols-outlined text-[#4b41e1] mt-0.5 fill">person</span>
              <div>
                <p className="text-[16px] font-medium text-[#131b2e]">Public Profile Data</p>
                <p className="text-[14px] text-[#59413a]">Read public email and username for synchronization.</p>
              </div>
            </li>
          </ul>
        </div>

        {/* Modal Footer (Actions) */}
        <div className="px-8 py-6 bg-white border-t-[0.5px] border-[#e1bfb5] flex flex-col gap-4">
          <button 
            onClick={handleConnect}
            className="w-full flex items-center justify-center gap-2 bg-[#4b41e1] hover:bg-[#645efb] text-white py-3 px-6 rounded-lg text-[14px] font-semibold transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[18px]">lock</span>
            Authorize & Connect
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
