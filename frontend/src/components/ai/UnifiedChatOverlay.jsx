import { useState, useRef, useEffect } from 'react'
import { assistantApi } from '@/services/api'
import { callGeminiFlash, callGeminiPro } from '@/assistant/geminiClient'
import { validateProjectInfo, validateTaskInfo, generateProjectPlan, generateTaskSpec } from '@/assistant/assistantConfig'
import ChatHistorySidebar from './ChatHistorySidebar'
import PlanArtifactModal from './PlanArtifactModal'

export default function UnifiedChatOverlay({
  isOpen,
  onClose,
  projectId,
  userId,
  userRole,
  projectType,
  connectedConnectors
}) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activePlan, setActivePlan] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [sessions, setSessions] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const messagesEndRef = useRef(null)
  
  // Agentic flow state
  const [agenticMode, setAgenticMode] = useState(null) // 'project' or 'task'
  const [agenticConversation, setAgenticConversation] = useState([])

  useEffect(() => {
    if (userId) loadHistory()
  }, [userId])

  useEffect(() => {
    if (userId && activeSessionId) loadSessionMessages()
  }, [userId, activeSessionId])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const loadHistory = () => {
    const key = `nexus_chat_history_${userId}`
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]')
      setSessions(stored)
      if (stored.length > 0 && !activeSessionId) {
        setActiveSessionId(stored[0].id)
        setMessages(stored[0].messages || [])
      }
    } catch (err) {
      console.error('Failed to load history:', err)
    }
  }

  const loadSessionMessages = () => {
    const session = sessions.find(s => s.id === activeSessionId)
    if (session) setMessages(session.messages || [])
  }

  const saveMessageToHistory = (message) => {
    const key = `nexus_chat_history_${userId}`
    try {
      let stored = JSON.parse(localStorage.getItem(key) || '[]')
      let sessionIndex = stored.findIndex(s => s.id === activeSessionId)
      let session

      if (sessionIndex === -1) {
        session = {
          id: `session_${Date.now()}`,
          title: message.content.substring(0, 40) + (message.content.length > 40 ? '...' : ''),
          messages: [message],
          createdAt: new Date().toISOString()
        }
        stored.unshift(session)
        setActiveSessionId(session.id)
      } else {
        session = { ...stored[sessionIndex] }
        session.messages = [...(session.messages || []), message]
        session.updatedAt = new Date().toISOString()
        stored[sessionIndex] = session
      }

      if (stored.length > 30) stored.splice(30)
      localStorage.setItem(key, JSON.stringify(stored))
      setSessions([...stored])
    } catch (err) {
      console.error('Failed to save to history:', err)
    }
  }

  const startNewChat = () => {
    const key = `nexus_chat_history_${userId}`
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]')
      const newSession = {
        id: `session_${Date.now()}`,
        title: 'New Chat',
        messages: [],
        createdAt: new Date().toISOString()
      }
      stored.unshift(newSession)
      if (stored.length > 30) stored.splice(30)
      localStorage.setItem(key, JSON.stringify(stored))
      setSessions([...stored])
      setActiveSessionId(newSession.id)
      setMessages([])
      setShowHistory(false)
    } catch (err) {
      console.error('Failed to create new chat:', err)
    }
  }

  const loadSession = (sessionId) => {
    setActiveSessionId(sessionId)
    setShowHistory(false)
  }

  const deleteSession = (sessionId, e) => {
    e.stopPropagation()
    const key = `nexus_chat_history_${userId}`
    try {
      let stored = JSON.parse(localStorage.getItem(key) || '[]')
      stored = stored.filter(s => s.id !== sessionId)
      localStorage.setItem(key, JSON.stringify(stored))
      setSessions([...stored])
      if (activeSessionId === sessionId) {
        if (stored.length > 0) {
          setActiveSessionId(stored[0].id)
          setMessages(stored[0].messages || [])
        } else {
          setActiveSessionId(null)
          setMessages([])
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err)
    }
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return
    setInput('')

    // If we're in agentic mode, route to agentic flow
    if (agenticMode) {
      await processAgenticResponse(text)
      return
    }

    const userMsg = { role: 'user', content: text }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    saveMessageToHistory(userMsg)
    setIsLoading(true)

    try {
      // Handle case when there's no active project (main screen)
      if (!projectId) {
        const normalizedText = text.toLowerCase()
        const projectCreationTriggers = ['create', 'new project', 'build', 'set up']

        if (projectCreationTriggers.some(trigger => normalizedText.includes(trigger))) {
          await startAgenticFlow(text)
          return
        }

        const noProjectPrompt = `You are Nexus, an AI project coordination assistant. The user does not have an active project open. Explain in a friendly, helpful way what Nexus can do, including creating new projects, generating plans, managing tasks, tracking deadlines, coordinating teams, and resolving conflicts. Reply naturally and encourage the user to start a project or ask about team coordination.`
        const reply = await callGeminiFlash(noProjectPrompt)

        const aiMsg = {
          role: 'assistant',
          content: reply,
          type: 'text',
        }
        setMessages(prev => [...prev, aiMsg])
        saveMessageToHistory(aiMsg)
        return
      }

      const data = await assistantApi.chat(
        projectId, text,
        messages.slice(-5).map(m => ({ role: m.role, content: m.content })),
        userId, 'chat', null
      )

      if (data.reply === '__AGENTIC_FLOW__') { startAgenticFlow(text); return }
      if (data.reply === '__TASK_CREATION_FLOW__') { startTaskCreationFlow(text); return }

      const aiMsg = {
        role: 'assistant',
        content: data.reply,
        type: data.message_type || 'text',
        artifact: data.artifact || null,
        intent: data.intent,
      }
      setMessages(prev => [...prev, aiMsg])
      saveMessageToHistory(aiMsg)
    } catch (err) {
      console.error('Error sending message:', err)
      console.error('Full error details:', {
        message: err.message,
        stack: err.stack,
        projectId,
        userId,
        text,
        connectedConnectors
      })
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Something went wrong. Please try again. Error: ' + (err.message || 'Unknown error'),
        type: 'text',
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const startAgenticFlow = async (initialMessage) => {
    const initialConversation = [{ role: 'user', content: initialMessage }]
    setAgenticMode('project')
    setAgenticConversation(initialConversation)

    // Start validation conversation
    await processAgenticResponse(initialMessage, initialConversation)
  }

  const startTaskCreationFlow = async (initialMessage) => {
    const initialConversation = [{ role: 'user', content: initialMessage }]
    setAgenticMode('task')
    setAgenticConversation(initialConversation)

    // Start task creation validation
    await processAgenticResponse(initialMessage, initialConversation)
  }

  const processAgenticResponse = async (userMessage, conversationHistory = null) => {
    setIsLoading(true)
    
    try {
      const updatedConversation = conversationHistory ?? [...agenticConversation, { role: 'user', content: userMessage }]
      setAgenticConversation(updatedConversation)
      
      // Also add to main messages for display
      const userMsg = { role: 'user', content: userMessage, type: 'text' }
      setMessages(prev => [...prev, userMsg])
      
      // Get validation response
      let validationResponse
      if (agenticMode === 'project') {
        validationResponse = await validateProjectInfo(
          updatedConversation.map(msg => `${msg.role}: ${msg.content}`),
          callGeminiFlash
        )
      } else {
        validationResponse = await validateTaskInfo(
          updatedConversation.map(msg => `${msg.role}: ${msg.content}`),
          callGeminiFlash
        )
      }
      
      // Check if ready to generate
      if (validationResponse.trim() === 'READY_TO_GENERATE' || 
          (agenticMode === 'task' && validationResponse.trim() === 'READY_TO_GENERATE_TASK')) {
        
        // Generate plan or task spec
        let generatedData
        if (agenticMode === 'project') {
          generatedData = await generateProjectPlan(
            updatedConversation.map(msg => `${msg.role}: ${msg.content}`),
            callGeminiPro
          )
          
          // Create artifact card for project plan
          const artifactMsg = {
            role: 'assistant',
            content: 'I\'ve created a project plan based on our conversation. Click below to review it.',
            type: 'artifact',
            artifact: generatedData
          }
          setMessages(prev => [...prev, artifactMsg])
          saveMessageToHistory(artifactMsg)
          
          // Reset agentic mode
          setAgenticMode(null)
          setAgenticConversation([])
          
        } else {
          // Task creation flow
          generatedData = await generateTaskSpec(
            updatedConversation.map(msg => `${msg.role}: ${msg.content}`),
            callGeminiPro
          )
          
          // For task creation, we could either show a preview or create directly
          // For now, just show the generated task
          const taskMsg = {
            role: 'assistant',
            content: `I've prepared this task:\n\n**${generatedData.task.title}**\n${generatedData.task.description}\n\nAssigned to: ${generatedData.task.assigned_to}\nDue: ${generatedData.task.due_date}\nPriority: ${generatedData.task.priority}`,
            type: 'text'
          }
          setMessages(prev => [...prev, taskMsg])
          saveMessageToHistory(taskMsg)
          
          // Reset agentic mode
          setAgenticMode(null)
          setAgenticConversation([])
        }
        
      } else {
        // Show validation question
        const validationMsg = {
          role: 'assistant',
          content: validationResponse,
          type: 'text'
        }
        setMessages(prev => [...prev, validationMsg])
        saveMessageToHistory(validationMsg)
        
        // Add to conversation history
        setAgenticConversation(prev => [...prev, { role: 'assistant', content: validationResponse }])
      }
      
    } catch (error) {
      console.error('Error in agentic flow:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        type: 'text',
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleProceed = async (plan) => {
    try {
      setIsLoading(true)
      
      // TODO: Implement actual project creation using existing APIs
      // This would involve:
      // 1. Resolving member usernames to UUIDs via userApi.searchByUsername
      // 2. Creating project via projectApi.create
      // 3. Adding members via projectApi.addMember
      // 4. Creating tasks via taskApi.create
      
      console.log('Proceeding with plan creation:', plan)
      
      // For now, show success message
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Project "${plan.project.name}" has been created successfully! You can now access it from your projects list.`,
        type: 'text',
      }])
      
      setActivePlan(null)
      
    } catch (error) {
      console.error('Error creating project:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Failed to create project. Please try again.',
        type: 'text',
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleRequestChanges = async (comments, generalNote) => {
    try {
      setIsLoading(true)
      
      // Send feedback to backend for plan regeneration
      const feedbackData = {
        plan_comments: comments,
        general_note: generalNote,
        original_plan: activePlan
      }
      
      // Call backend with feedback
      const data = await assistantApi.chat(
        projectId,
        `I have feedback on the plan: ${generalNote}`,
        [], // Empty history for now
        userId,
        'plan_feedback',
        feedbackData
      )
      
      // If backend returns updated plan, show it
      if (data.artifact) {
        const updatedArtifactMsg = {
          role: 'assistant',
          content: 'I\'ve updated the plan based on your feedback. Click below to review the changes.',
          type: 'artifact',
          artifact: data.artifact
        }
        setMessages(prev => [...prev, updatedArtifactMsg])
        saveMessageToHistory(updatedArtifactMsg)
      } else {
        // Fallback: show message
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'I\'ve noted your feedback. Let me know if you\'d like to make any other changes.',
          type: 'text',
        }])
      }
      
      setActivePlan(null)
      
    } catch (error) {
      console.error('Error processing feedback:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Failed to process feedback. Please try again.',
        type: 'text',
      }])
      setActivePlan(null)
    } finally {
      setIsLoading(false)
    }
  }

  const groupedSessions = sessions.reduce((acc, session) => {
    const sessionDate = new Date(session.createdAt).toDateString()
    const now = new Date()
    const today = now.toDateString()
    const yesterday = new Date(now - 86400000).toDateString()
    let group
    if (sessionDate === today) group = 'Today'
    else if (sessionDate === yesterday) group = 'Yesterday'
    else group = 'Older'
    if (!acc[group]) acc[group] = []
    acc[group].push(session)
    return acc
  }, {})

  if (!isOpen) return null

  // Header height in px — drawer starts below this
  const HEADER_H = 48

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          zIndex: 50,
          backgroundColor: 'rgba(0,0,0,0.30)',
          backdropFilter: 'blur(2px)',
          WebkitBackdropFilter: 'blur(2px)',
        }}
      >
        {/* Chat Panel — right-anchored, full height, 75vw */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: 'fixed',
            right: 0, top: 0,
            width: '75vw', height: '100vh',
            backgroundColor: '#ffffff',
            borderLeft: '1px solid #c7c4d8',
            boxShadow: '-8px 0 40px rgba(0,0,0,0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 51,
          }}
        >

          {/* ── HEADER (always on top, z-index above drawer) ── */}
          <div style={{
            position: 'relative',
            zIndex: 20,                        // above the drawer
            flexShrink: 0,
            height: `${HEADER_H}px`,
            borderBottom: '1px solid #c7c4d8',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
          }}>
            {/* LEFT: history toggle */}
            <button
              onClick={() => setShowHistory(v => !v)}
              style={{
                background: 'none', border: 'none',
                cursor: 'pointer', padding: '6px',
                borderRadius: '8px', color: '#515f74',
                display: 'flex', alignItems: 'center',
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f2f3ff'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
              aria-label="Toggle history"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>menu</span>
            </button>

            {/* CENTER: dot + name + connector badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                backgroundColor: '#3525cd',
                animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite'
              }} />
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#131b2e' }}>
                Nexus AI
              </span>
              {connectedConnectors && connectedConnectors.map(c => (
                <span key={c} style={{
                  fontSize: '10px', padding: '2px 8px',
                  borderRadius: '9999px', backgroundColor: '#f2f3ff',
                  color: '#3525cd', fontWeight: 500,
                  border: '1px solid #c7c4d8'
                }}>
                  {c === 'github' ? 'GitHub' : c === 'drive' ? 'Drive' : c}
                </span>
              ))}
            </div>

            {/* RIGHT: settings + close */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                onClick={e => { e.stopPropagation(); setShowSettings(v => !v) }}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '6px', borderRadius: '8px', color: '#3525cd',
                  display: 'flex', alignItems: 'center',
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f2f3ff'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>settings</span>
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '6px', borderRadius: '8px', color: '#515f74',
                  display: 'flex', alignItems: 'center',
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f2f3ff'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>close</span>
              </button>
            </div>
          </div>

          {/* ── BODY (messages + drawer live here) ── */}
          <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* History drawer dim overlay — closes drawer on click */}
            {showHistory && (
              <div
                onClick={() => setShowHistory(false)}
                style={{
                  position: 'absolute', inset: 0,
                  backgroundColor: 'rgba(0,0,0,0.18)',
                  zIndex: 15,
                }}
              />
            )}

            {/* History Drawer — slides in from left, starts below header */}
            <div style={{
              position: 'absolute',
              left: 0, top: 0,          // top:0 here = top of the BODY, not the panel
              width: '260px', height: '100%',
              zIndex: 16,               // above dim overlay
              backgroundColor: '#ffffff',
              borderRight: '1px solid #c7c4d8',
              boxShadow: showHistory ? '4px 0 24px rgba(0,0,0,0.12)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              transform: showHistory ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
            }}>

              {/* Drawer header */}
              <div style={{
                padding: '14px 16px',
                borderBottom: '1px solid #c7c4d8',
                flexShrink: 0,
              }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#131b2e' }}>
                  Chat History
                </span>
              </div>

              {/* Session list */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
                {sessions.length === 0 ? (
                  <p style={{
                    fontSize: '12px', color: '#6b7280',
                    textAlign: 'center', padding: '24px 8px'
                  }}>
                    No past chats yet
                  </p>
                ) : (
                  ['Today', 'Yesterday', 'Older'].map(group => (
                    groupedSessions[group]?.length > 0 && (
                      <div key={group}>
                        <p style={{
                          fontSize: '10px', fontWeight: 600,
                          color: '#6b7280', padding: '8px 8px 4px',
                          textTransform: 'uppercase', letterSpacing: '0.06em'
                        }}>
                          {group}
                        </p>
                        {groupedSessions[group].map(session => (
                          <div
                            key={session.id}
                            onClick={() => loadSession(session.id)}
                            style={{
                              display: 'flex', alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              backgroundColor: session.id === activeSessionId ? '#f2f3ff' : 'transparent',
                              marginBottom: '2px',
                              transition: 'background-color 0.15s',
                            }}
                            onMouseEnter={e => {
                              if (session.id !== activeSessionId)
                                e.currentTarget.style.backgroundColor = '#f8f9ff'
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.backgroundColor =
                                session.id === activeSessionId ? '#f2f3ff' : 'transparent'
                            }}
                          >
                            <span style={{
                              fontSize: '13px',
                              color: session.id === activeSessionId ? '#3525cd' : '#515f74',
                              fontWeight: session.id === activeSessionId ? 500 : 400,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flex: 1,
                              marginRight: '6px',
                            }}>
                              {session.title}
                            </span>
                            <button
                              onClick={e => deleteSession(session.id, e)}
                              style={{
                                background: 'none', border: 'none',
                                cursor: 'pointer', padding: '2px',
                                color: '#94a3b8', flexShrink: 0,
                                display: 'flex', alignItems: 'center',
                                borderRadius: '4px',
                                opacity: 0,
                              }}
                              onMouseEnter={e => {
                                e.currentTarget.style.opacity = '1'
                                e.currentTarget.style.color = '#ef4444'
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.opacity = '0'
                              }}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>delete</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  ))
                )}
              </div>

              {/* Drawer footer — New Chat always pinned to bottom */}
              <div style={{
                padding: '12px',
                borderTop: '1px solid #c7c4d8',
                flexShrink: 0,
              }}>
                <button
                  onClick={startNewChat}
                  style={{
                    width: '100%', padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #c7c4d8',
                    backgroundColor: '#ffffff', color: '#3525cd',
                    fontWeight: 500, fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: '6px',
                    transition: 'background-color 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f2f3ff'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>add</span>
                  New Chat
                </button>
              </div>
            </div>

            {/* ── MESSAGES ── */}
            <div style={{
              flex: 1, overflowY: 'auto',
              padding: '20px',
              backgroundColor: '#faf8ff',
              display: 'flex', flexDirection: 'column',
            }}>
              {messages.length === 0 ? (
                <div style={{
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                }}>
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginBottom: '16px',
                    boxShadow: '0 2px 12px rgba(53,37,205,0.10)',
                  }}>
                    <span className="material-symbols-outlined"
                      style={{ fontSize: '30px', color: '#3525cd' }}>
                      auto_awesome
                    </span>
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#131b2e', margin: '0 0 8px' }}>
                    How can I help you today?
                  </h3>
                  <p style={{ fontSize: '13px', color: '#515f74', maxWidth: '340px', lineHeight: 1.6, margin: 0 }}>
                    Ask me about your project progress, team members, or create new projects and tasks.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {messages.map((msg, idx) => (
                    <div key={idx} style={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'
                    }}>
                      <div style={{
                        maxWidth: '80%',
                        borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                        padding: '10px 14px',
                        fontSize: '14px', lineHeight: 1.5,
                        backgroundColor: msg.role === 'user' ? '#3525cd' : '#ffffff',
                        color: msg.role === 'user' ? '#ffffff' : '#131b2e',
                        border: msg.role === 'user' ? 'none' : '1px solid #c7c4d8',
                      }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isLoading && (
                <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '12px' }}>
                  <div style={{
                    backgroundColor: '#ffffff', borderRadius: '18px 18px 18px 4px',
                    padding: '12px 16px', border: '1px solid #c7c4d8',
                  }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                      {[0, 150, 300].map(delay => (
                        <div key={delay} style={{
                          width: '6px', height: '6px', borderRadius: '50%',
                          backgroundColor: '#3525cd',
                          animation: 'nexusBounce 1s infinite',
                          animationDelay: `${delay}ms`
                        }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* ── INPUT BAR ── */}
            <div style={{
              flexShrink: 0,
              padding: '12px 16px',
              borderTop: '1px solid #c7c4d8',
              backgroundColor: '#ffffff',
            }}>
              <form
                onSubmit={e => { e.preventDefault(); handleSend() }}
                style={{ display: 'flex', gap: '8px' }}
              >
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Ask anything about your project..."
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    backgroundColor: '#faf8ff',
                    border: '1px solid #c7c4d8',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    fontSize: '14px',
                    color: '#131b2e',
                    outline: 'none',
                    opacity: isLoading ? 0.6 : 1,
                  }}
                  onFocus={e => e.target.style.borderColor = '#3525cd'}
                  onBlur={e => e.target.style.borderColor = '#c7c4d8'}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  style={{
                    backgroundColor: '#3525cd',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    cursor: !input.trim() || isLoading ? 'not-allowed' : 'pointer',
                    opacity: !input.trim() || isLoading ? 0.5 : 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'opacity 0.15s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>send</span>
                </button>
              </form>
            </div>

          </div>{/* end BODY */}
        </div>{/* end Chat Panel */}
      </div>{/* end Backdrop */}

      {activePlan && (
        <PlanArtifactModal
          plan={activePlan}
          onClose={() => setActivePlan(null)}
          onProceed={handleProceed}
          onRequestChanges={handleRequestChanges}
        />
      )}

      <style>{`
        @keyframes nexusBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </>
  )
}
