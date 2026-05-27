import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { aiApi } from '@/services/api'

export default function AIAssistantPulse({ onClose }) {
  const { activeProjectId } = useApp()
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const formatSummary = (result) => {
    if (!result) return 'No summary was returned for this project.'
    if (typeof result.summary === 'string') return result.summary
    if (typeof result === 'string') return result
    return JSON.stringify(result.summary || result)
  }

  const handleSend = async () => {
    const userMessage = message.trim()
    if (!userMessage || loading) return

    setMessages(prev => [...prev, { role: 'user', text: userMessage }])
    setMessage('')

    if (!activeProjectId) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Select a project first so I can analyze its live data.' }])
      return
    }

    setLoading(true)
    try {
      const result = await aiApi.getSummary(activeProjectId)
      setMessages(prev => [...prev, { role: 'ai', text: formatSummary(result) }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: err.message || 'Unable to fetch AI analysis right now.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-28 right-8 w-[380px] h-[580px] bg-white rounded-3xl shadow-2xl border border-[#c7c4d8] flex flex-col z-50 overflow-hidden animate-slide-up">
      <div className="px-5 py-4 border-b border-[#e2e7ff] bg-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full ai-gradient-bg flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-white text-lg">auto_awesome</span>
          </div>
          <div>
            <h2 className="font-semibold text-base ai-gradient-text">Nexus AI</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#3525cd] animate-pulse" />
              <span className="text-xs text-[#515f74]">{loading ? 'Analyzing project' : 'Ready to assist'}</span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="text-[#515f74] hover:text-[#131b2e] transition-colors p-1 rounded-full hover:bg-[#dae2fd]">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 bg-[#faf8ff]">
        {messages.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#c7c4d8] bg-white px-4 py-3 text-sm text-[#515f74]">
            Ask for a project summary and I will use the current backend project data.
          </div>
        )}
        {messages.map((msg, i) => msg.role === 'ai' ? (
          <div key={i} className="flex items-start gap-3 max-w-[90%]">
            <div className="w-6 h-6 rounded-full ai-gradient-bg flex items-center justify-center shrink-0 mt-1">
              <span className="material-symbols-outlined text-white text-sm">auto_awesome</span>
            </div>
            <div className="bg-white border border-[#c7c4d8] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <p className="text-sm text-[#131b2e] whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ) : (
          <div key={i} className="flex items-start justify-end gap-3 max-w-[90%] self-end">
            <div className="bg-[#4f46e5] text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
              <p className="text-sm">{msg.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white border-t border-[#e2e7ff] shrink-0">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-[#3525cd] pointer-events-none">auto_awesome</span>
          <input
            value={message}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            className="w-full pl-10 pr-12 py-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-xl text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-all"
            placeholder="Ask for a project summary..."
          />
          <button onClick={handleSend} disabled={loading} className="absolute right-2 w-8 h-8 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg flex items-center justify-center transition-colors disabled:opacity-60">
            <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'send'}</span>
          </button>
        </div>
        <p className="text-[10px] text-[#515f74] mt-2 px-1">AI can make mistakes. Verify important changes.</p>
      </div>
    </div>
  )
}
