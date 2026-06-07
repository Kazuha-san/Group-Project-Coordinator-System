import { useState, useRef, useEffect } from 'react'
import ConnectorChatSettings from './ConnectorChatSettings'

export default function ConnectorChatPanel({ 
  messages = [], 
  onSendMessage = () => {}, 
  onClose = () => {},
  isLoading = false,
  connectedConnectors = [],
  tokenUsage = { used: 0, limit: 1000000 }
}) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const [showSettings, setShowSettings] = useState(false)

  const scrollToEnd = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToEnd()
  }, [messages])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim())
      setInput('')
    }
  }

  const formatTokenUsage = (used, limit) => {
    const pct = limit > 0 ? Math.round((used / limit) * 100) : 0
    const remaining = limit - used
    const hoursRemaining = Math.ceil(remaining / 10000)
    
    return { pct, remaining, hoursRemaining }
  }

  const { pct, remaining, hoursRemaining } = formatTokenUsage(tokenUsage.used, tokenUsage.limit)
  const isAtLimit = pct >= 100

  return (
    <div className="h-full flex flex-col overflow-hidden border-l border-[#c7c4d8] shadow-2xl">
      {/* Header */}
      <div className="relative h-12 border-b border-[#c7c4d8] flex items-center justify-between px-4 bg-[#ffffff]">
        <button
          onClick={onClose}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#515f74] hover:text-[#131b2e] rounded-full p-1.5 transition-colors"
          aria-label="Close connector chat"
        >
          <span className="material-symbols-outlined text-base">close</span>
        </button>
        <div className="flex items-center gap-2 ml-8">
          <div className="w-2 h-2 rounded-full bg-[#3525cd] animate-pulse"></div>
          <span className="text-sm font-semibold text-[#131b2e]">Connector Intelligence</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Settings button (cog wheel) */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowSettings(!showSettings)
              }}
              className="p-2 rounded-lg hover:bg-[#f2f3ff] transition-colors"
            >
              <span className="material-symbols-outlined text-lg text-[#3525cd]">settings</span>
            </button>
            {showSettings && (
              <ConnectorChatSettings 
                connectedConnectors={connectedConnectors}
                tokenUsage={tokenUsage}
                onClose={() => setShowSettings(false)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#faf8ff]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-[#515f74]">
            <p className="text-sm">Ask anything about your project data.</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div 
              key={idx} 
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.role === 'user' 
                    ? 'bg-[#3525cd] text-white rounded-br-none' 
                    : 'bg-[#ffffff] text-[#131b2e] rounded-bl-none border border-[#c7c4d8]'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-[#ffffff] rounded-2xl rounded-bl-none px-4 py-2.5 border border-[#c7c4d8]">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-[#3525cd] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-[#3525cd] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-[#3525cd] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="p-3 border-t border-[#c7c4d8] bg-[#ffffff]">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAtLimit ? "Token limit reached" : "Ask about your files..."}
            disabled={isAtLimit || isLoading}
            className="flex-1 bg-[#faf8ff] border border-[#c7c4d8] rounded-xl px-4 py-2.5 text-sm text-[#131b2e] placeholder-[#515f74] focus:border-[#3525cd] focus:outline-none w-full disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isAtLimit || isLoading}
            className="bg-[#3525cd] hover:bg-[#4f46e5] rounded-xl px-3 py-2.5 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined">send</span>
          </button>
        </form>
        
        {isAtLimit && (
          <p className="text-[10px] text-[#93000a] text-center mt-2">
            Token limit reached. Resets in approximately {hoursRemaining} hours.
          </p>
        )}
      </div>
    </div>
  )
}
