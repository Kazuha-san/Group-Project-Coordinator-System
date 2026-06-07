import { useState, useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAssistant } from '@/assistant/useAssistant';
import AgenticModal from './AgenticModal';

export default function AIAssistantPulse() {
  const { user, activeProjectId, isConnectorChatOpen } = useApp();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef(null);
  
  // Initialize assistant hook with user context
  const assistant = useAssistant({
    userId: user?.id,
    username: user?.username,
    userRole: user?.role,
    projectId: activeProjectId
  });

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [assistant.messages]);

  // Handle opening/closing
  const handleOpenPanel = () => {
    setIsPanelOpen(true);
    assistant.openAssistant();
  };

  const handleClosePanel = () => {
    setIsPanelOpen(false);
    assistant.closeAssistant();
  };

  // Handle sending a message
  const handleSendMessage = async () => {
    const message = inputMessage.trim();
    if (!message || assistant.isLoading) return;

    setInputMessage('');
    
    // Process the message
    await assistant.classifyAndHandleMessage(message);
  };

  // Handle key press (Enter to send)
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Render floating button
  const FloatingButton = () => (
    <button
      onClick={handleOpenPanel}
      className={`fixed bottom-8 w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center justify-center z-40 group animate-pulse-slow ${isConnectorChatOpen ? 'left-8' : 'right-8'}`}
      aria-label="Open AI Assistant"
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-white/20 animate-ping-slow"></div>
        <svg className="w-6 h-6 text-white relative z-10 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </div>
    </button>
  );

  // Render chat panel
  const ChatPanel = () => (
    <div 
      className={`fixed bottom-28 right-8 w-[380px] h-[520px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col z-50 overflow-hidden transition-all duration-300 ${isPanelOpen ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none'}`}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-base text-gray-800">NexusConnect Assistant</h2>
            <div className="flex flex-col gap-1 mt-0.5">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${assistant.isLoading ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
                <span className="text-xs text-gray-600">
                  {assistant.isLoading ? 'Thinking...' : assistant.mode === 'agentic' ? 'Project Mode' : 'Ready to help'}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                {assistant.isBudgetExhausted
                  ? 'Daily assistant token budget exhausted'
                  : `${assistant.tokenRemaining} tokens remaining today`}
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleClosePanel}
          className="text-gray-500 hover:text-gray-800 transition-colors p-1.5 rounded-full hover:bg-gray-100"
          aria-label="Close assistant"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {assistant.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <h3 className="font-medium text-gray-800 mb-2">How can I help you today?</h3>
            <p className="text-sm text-gray-600 mb-6">
              Ask me about NexusConnect features, or describe a project you want to build.
            </p>
            <div className="space-y-2 w-full max-w-xs">
              <button
                onClick={() => assistant.classifyAndHandleMessage("How do I create a project?")}
                className="w-full text-left p-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors text-sm text-gray-700"
              >
                How do I create a project?
              </button>
              <button
                onClick={() => assistant.classifyAndHandleMessage("What does the bottleneck agent do?")}
                className="w-full text-left p-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors text-sm text-gray-700"
              >
                What does the bottleneck agent do?
              </button>
              <button
                onClick={() => assistant.classifyAndHandleMessage("I want to build a web app with my team")}
                className="w-full text-left p-3 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 transition-colors text-sm text-indigo-700 font-medium"
              >
                Build a project with my team →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {assistant.messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-tr-none'
                      : 'bg-white border border-gray-200 shadow-sm rounded-tl-none'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                  {msg.role === 'ai' && assistant.isLoading && i === assistant.messages.length - 1 && (
                    <div className="flex space-x-1 mt-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-gray-100 shrink-0">
        <div className="relative flex items-center">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a question or describe a project..."
            className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 resize-none"
            rows="1"
            disabled={assistant.isLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || assistant.isLoading}
            className={`absolute right-2 w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
              inputMessage.trim() && !assistant.isLoading
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:shadow-md'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
            aria-label="Send message"
          >
            {assistant.isLoading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2 px-1">
          Tip: Describe a project with members and tasks to activate project creation mode.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {!isPanelOpen && <FloatingButton />}
      <ChatPanel />
      
      {/* Agentic Modal */}
      <AgenticModal
        isOpen={assistant.isModalOpen}
        onClose={assistant.closeAgenticModal}
        assistant={assistant}
      />
    </>
  );
}