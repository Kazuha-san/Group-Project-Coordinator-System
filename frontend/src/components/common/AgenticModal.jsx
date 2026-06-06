import { useState, useEffect, useRef } from 'react';
import PlanSheet from './PlanSheet';

export default function AgenticModal({ isOpen, onClose, assistant }) {
  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef(null);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, assistant.validationConversation]);

  // Handle sending a validation message
  const handleSendMessage = async () => {
    const message = inputMessage.trim();
    if (!message || assistant.isLoading) return;

    setInputMessage('');
    await assistant.continueValidation(message);
  };

  // Handle key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle executing the plan
  const handleExecutePlan = () => {
    if (assistant.currentPlan) {
      assistant.executePlan(assistant.currentPlan);
    }
  };

  if (!isOpen) return null;

  // Determine modal content based on state
  const renderRightPanel = () => {
    if (assistant.executionResult) {
      // Success screen
      return (
        <div className="h-full flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">Project Created!</h3>
          <p className="text-gray-600 mb-6">
            Your project "{assistant.executionResult.projectName}" has been set up successfully.
          </p>
          
          <div className="bg-gray-50 rounded-xl p-6 w-full max-w-md mb-8">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">{assistant.executionResult.memberCount}</div>
                <div className="text-gray-600">Team Members</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">{assistant.executionResult.taskCount}</div>
                <div className="text-gray-600">Tasks Created</div>
              </div>
            </div>
            
            {assistant.executionResult.createdTasks && assistant.executionResult.createdTasks.length > 0 && (
              <div className="mt-6">
                <h4 className="font-medium text-gray-800 mb-2">Tasks created:</h4>
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {assistant.executionResult.createdTasks.slice(0, 10).map((task, i) => (
                    <li key={i} className="flex items-center text-sm text-gray-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2"></span>
                      {task}
                    </li>
                  ))}
                  {assistant.executionResult.createdTasks.length > 10 && (
                    <li className="text-sm text-gray-500">
                      ...and {assistant.executionResult.createdTasks.length - 10} more tasks
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
          
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium rounded-lg hover:shadow-lg transition-all"
          >
            Close & Go to Project
          </button>
        </div>
      );
    }

    if (assistant.executionProgress) {
      // Progress screen
      return (
        <div className="h-full flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mb-6">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">{assistant.executionProgress.step}</h3>
          <p className="text-gray-600 mb-6">Setting up your project...</p>
          
          <div className="w-full max-w-md mb-6">
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-300"
                style={{ width: `${assistant.executionProgress.progress}%` }}
              ></div>
            </div>
            <div className="text-xs text-gray-500 mt-2 text-right">
              {assistant.executionProgress.progress}%
            </div>
          </div>
          
          <div className="text-sm text-gray-500 space-y-1">
            <p>✓ Creating project structure</p>
            <p>✓ Adding team members</p>
            <p>✓ Setting up tasks</p>
            <p>✓ Configuring timeline</p>
          </div>
        </div>
      );
    }

    if (assistant.currentPlan) {
      // Plan review screen
      return (
        <PlanSheet
          plan={assistant.currentPlan}
          onPlanUpdate={(updatedPlan) => assistant.setCurrentPlan(updatedPlan)}
          onExecute={handleExecutePlan}
        />
      );
    }

    if (assistant.isLoading && !assistant.currentPlan) {
      // Loading screen (generating plan)
      return (
        <div className="h-full flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mb-6">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Generating your project plan...</h3>
          <p className="text-gray-600">Analyzing requirements and creating optimal task breakdown.</p>
          <div className="mt-6 space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Validating team structure</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></div>
              <span className="text-sm text-gray-600">Creating task breakdown</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></div>
              <span className="text-sm text-gray-600">Setting realistic deadlines</span>
            </div>
          </div>
        </div>
      );
    }

    // Empty state (validation phase)
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Project Setup Assistant</h3>
        <p className="text-gray-600 mb-6">
          I'll help you gather all the details needed for your project.
          The plan will appear here once we have everything.
        </p>
        <div className="space-y-3 text-sm text-left w-full max-w-sm">
          <div className="flex items-center p-3 bg-blue-50 rounded-lg">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span>Project name & description</span>
          </div>
          <div className="flex items-center p-3 bg-blue-50 rounded-lg">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span>Team member usernames</span>
          </div>
          <div className="flex items-center p-3 bg-blue-50 rounded-lg">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span>Deadline date</span>
          </div>
          <div className="flex items-center p-3 bg-blue-50 rounded-lg">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span>Tasks or goals to accomplish</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[88vw] h-[90vh] flex overflow-hidden">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/90 hover:bg-white shadow-lg flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Left Panel - Chat Conversation (40%) */}
          <div className="w-[40%] border-r border-gray-200 flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="font-semibold text-base text-gray-800">Project Setup</h2>
                  <p className="text-xs text-gray-600">Let's gather all the details for your project</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
              {assistant.validationConversation.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center p-8">
                  <div className="max-w-sm">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mb-4 mx-auto">
                      <svg className="w-8 h-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <h3 className="font-medium text-gray-800 mb-2">Let's get started!</h3>
                    <p className="text-sm text-gray-600">
                      Describe your project - what you're building, who's involved, and when it needs to be done.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {assistant.validationConversation.map((msg, i) => (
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
                  placeholder="Reply to assistant..."
                  className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 resize-none"
                  rows="1"
                  disabled={assistant.isLoading || assistant.currentPlan}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || assistant.isLoading || assistant.currentPlan}
                  className={`absolute right-2 w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                    inputMessage.trim() && !assistant.isLoading && !assistant.currentPlan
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
              {assistant.currentPlan && (
                <p className="text-xs text-gray-500 mt-2 px-1 text-center">
                  ✓ All requirements collected. Edit the plan on the right, then click Proceed.
                </p>
              )}
            </div>
          </div>

          {/* Right Panel - Plan Display (60%) */}
          <div className="w-[60%] bg-white overflow-y-auto">
            {renderRightPanel()}
          </div>
        </div>
      </div>
    </div>
  );
}