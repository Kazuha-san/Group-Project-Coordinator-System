import { useState } from 'react'

export default function AIAssistantPulse({ onClose }) {
  const [message, setMessage] = useState('')

  return (
    <div className="fixed bottom-28 right-8 w-[380px] h-[580px] bg-white rounded-3xl shadow-2xl border border-[#c7c4d8] flex flex-col z-50 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#e2e7ff] bg-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full ai-gradient-bg flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-white text-lg">auto_awesome</span>
          </div>
          <div>
            <h2 className="font-semibold text-base ai-gradient-text">Academic AI</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#3525cd] animate-pulse" />
              <span className="text-xs text-[#515f74]">Ready to assist</span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="text-[#515f74] hover:text-[#131b2e] transition-colors p-1 rounded-full hover:bg-[#dae2fd]">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 bg-[#faf8ff]">
        {/* AI Welcome */}
        <div className="flex items-start gap-3 max-w-[90%]">
          <div className="w-6 h-6 rounded-full ai-gradient-bg flex items-center justify-center shrink-0 mt-1">
            <span className="material-symbols-outlined text-white text-sm">auto_awesome</span>
          </div>
          <div className="bg-white border border-[#c7c4d8] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
            <p className="text-sm text-[#131b2e]">
              Hello! I noticed two scheduling conflicts in the upcoming "Project Timeline" phase. Would you like me to resolve them based on the team's historical availability?
            </p>
          </div>
        </div>

        {/* User Message */}
        <div className="flex items-start justify-end gap-3 max-w-[90%] self-end">
          <div className="bg-[#4f46e5] text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
            <p className="text-sm">Yes, show me the proposed changes for the CS101 presentation overlap.</p>
          </div>
        </div>

        {/* AI Response with Action Card */}
        <div className="flex items-start gap-3 max-w-[95%]">
          <div className="w-6 h-6 rounded-full ai-gradient-bg flex items-center justify-center shrink-0 mt-1">
            <span className="material-symbols-outlined text-white text-sm">auto_awesome</span>
          </div>
          <div className="flex flex-col gap-3">
            <div className="bg-white border border-[#c7c4d8] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <p className="text-sm text-[#131b2e]">
                I can shift the CS101 presentation to Thursday at 2:00 PM. This clears the overlap with the Faculty meeting and aligns with Dr. Smith's preferred hours.
              </p>
            </div>
            {/* Action Card */}
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 shadow-sm w-full">
              <div className="flex items-start gap-2 mb-3">
                <span className="material-symbols-outlined text-amber-600 text-xl">calendar_clock</span>
                <div>
                  <h4 className="text-sm font-semibold text-amber-900">Proposed Reschedule</h4>
                  <p className="text-xs text-amber-700 mt-1">CS101 Presentation → Thu 2:00 PM</p>
                </div>
              </div>
              <button className="w-full bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold py-2 rounded-lg transition-colors">
                Confirm &amp; Execute
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-[#e2e7ff] shrink-0">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-[#3525cd] pointer-events-none">auto_awesome</span>
          <input
            value={message}
            onChange={e => setMessage(e.target.value)}
            className="w-full pl-10 pr-12 py-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-xl text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-all"
            placeholder="Ask AI to analyze or update..."
          />
          <button className="absolute right-2 w-8 h-8 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg flex items-center justify-center transition-colors">
            <span className="material-symbols-outlined text-lg">send</span>
          </button>
        </div>
        <p className="text-[10px] text-[#515f74] mt-2 px-1">AI can make mistakes. Verify important changes.</p>
      </div>
    </div>
  )
}
