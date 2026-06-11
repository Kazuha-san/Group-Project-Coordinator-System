import { useState, useRef, useEffect, useCallback } from 'react'
import { assistantApi, projectApi, taskApi, teamApi, userApi } from '@/services/api'
import { callGeminiFlash, callGeminiPro } from '@/assistant/geminiClient'
import { validateProjectInfo, validateTaskInfo, generateProjectPlan, generateTaskSpec, RAG_SYSTEM_PROMPT } from '@/assistant/assistantConfig'
import { KNOWLEDGE_BASE } from '@/assistant/knowledge_base'
import ChatHistorySidebar from './ChatHistorySidebar'
import PlanArtifactModal from './PlanArtifactModal'

// ── Response cache (in-memory, session-scoped) ───────────────────────────────
// Avoids re-calling Gemini for identical no-project questions within a session
const _responseCache = new Map()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

function _cacheKey(text, projectId) {
  return `${projectId || 'noproject'}::${text.toLowerCase().trim().slice(0, 120)}`
}
function _getCached(text, projectId) {
  const entry = _responseCache.get(_cacheKey(text, projectId))
  if (!entry) return null
  if (Date.now() - entry.ts > CACHE_TTL) { _responseCache.delete(_cacheKey(text, projectId)); return null }
  return entry.reply
}
function _setCache(text, projectId, reply) {
  if (_responseCache.size > 200) _responseCache.clear() // safety valve
  _responseCache.set(_cacheKey(text, projectId), { reply, ts: Date.now() })
}

// ── Token-safe history trimmer ────────────────────────────────────────────────
// Keeps last N exchanges, each message truncated to avoid blowing the context window
const MAX_HISTORY_TURNS = 5      // last 5 user+assistant pairs = 10 messages
const MAX_MSG_CHARS     = 800    // truncate individual messages beyond this

function _trimHistory(messages) {
  const pairs = []
  // Walk backwards collecting user+assistant pairs
  for (let i = messages.length - 1; i >= 0 && pairs.length < MAX_HISTORY_TURNS * 2; i--) {
    pairs.unshift(messages[i])
  }
  return pairs.map(m => ({
    role: m.role,
    content: m.content.length > MAX_MSG_CHARS
      ? m.content.slice(0, MAX_MSG_CHARS) + '…'
      : m.content,
  }))
}

// ── Past sessions context builder ─────────────────────────────────────────────
// Injects a brief summary of the last 5 sessions so Nexus has cross-session memory
function _buildSessionContext(sessions, activeSessionId) {
  const pastSessions = sessions
    .filter(s => s.id !== activeSessionId && s.messages?.length > 0)
    .slice(0, 5)
  if (!pastSessions.length) return ''
  const lines = pastSessions.map(s => {
    const firstUser = s.messages.find(m => m.role === 'user')
    return firstUser ? `- "${firstUser.content.slice(0, 80)}"` : null
  }).filter(Boolean)
  if (!lines.length) return ''
  return `\n\nRecent past conversations (for context only):\n${lines.join('\n')}`
}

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
      // ── NO-PROJECT PATH ─────────────────────────────────────────────────
      // Architecture: classifier runs in background while chatbot answers naturally.
      // Classifier result either hands off to agentic flow, asks for clarification
      // through the chatbot voice, or lets the RAG answer stand.
      if (!projectId) {

        // Run classifier in background — don't await yet
        const classifyPromise = assistantApi.classify(text, 'software', userRole || 'member')
          .catch(() => ({ intent: 'general_rag', confidence: 0.5, clarification_needed: null }))

        // Check response cache first
        const cached = _getCached(text, null)
        if (cached) {
          // Still await classifier in case it's agentic
          const classification = await classifyPromise
          const intent = classification?.intent || 'general_rag'
          const confidence = classification?.confidence || 0
          if (intent === 'create_project' && confidence >= 0.85) {
            await startAgenticFlow(text)
            return
          }
          const aiMsg = { role: 'assistant', content: cached, type: 'text' }
          setMessages(prev => [...prev, aiMsg])
          saveMessageToHistory(aiMsg)
          return
        }

        // Build context: past session topics + recent conversation history
        const sessionContext = _buildSessionContext(sessions, activeSessionId)
        const recentHistory = _trimHistory(messages.slice(-10))
          .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n')

        // Chatbot prompt — natural, conversational, knows the app, handles small talk
        const chatbotPrompt = RAG_SYSTEM_PROMPT(
          KNOWLEDGE_BASE + sessionContext,
          '',
          'there',
          'user'
        ) + (recentHistory ? `\n\nRecent conversation:\n${recentHistory}` : '')
          + '\n\nUser: ' + text + '\n\nAssistant:'

        // Run chatbot response and classifier in parallel
        const [reply, classification] = await Promise.all([
          callGeminiFlash(chatbotPrompt),
          classifyPromise,
        ])

        const intent = classification?.intent || 'general_rag'
        const confidence = classification?.confidence || 0
        const clarification = classification?.clarification_needed || null

        // High confidence agentic intent — hand off smoothly
        if (intent === 'create_project' && confidence >= 0.85) {
          await startAgenticFlow(text)
          return
        }

        // Medium confidence agentic intent — chatbot asks for clarification naturally
        // using the classifier's clarification question, not a hardcoded string
        if (intent === 'create_project' && confidence >= 0.60 && clarification) {
          const clarMsg = { role: 'assistant', content: clarification, type: 'text' }
          setMessages(prev => [...prev, clarMsg])
          saveMessageToHistory(clarMsg)
          return
        }

        // Everything else — show the chatbot's natural response
        _setCache(text, null, reply)
        const aiMsg = { role: 'assistant', content: reply, type: 'text' }
        setMessages(prev => [...prev, aiMsg])
        saveMessageToHistory(aiMsg)
        return
      }

      // In-project: use token-safe trimmed history
      const trimmedHistory = _trimHistory(messages.slice(-10))

      const data = await assistantApi.chat(
        projectId, text,
        trimmedHistory,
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
          // Task creation flow — create all tasks in the DB
          generatedData = await generateTaskSpec(
            updatedConversation.map(msg => `${msg.role}: ${msg.content}`),
            callGeminiPro
          )

          const tasksToCreate = generatedData.tasks || []

          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `⏳ Creating ${tasksToCreate.length} task(s)...`,
            type: 'text'
          }])

          const results = []
          for (const task of tasksToCreate) {
            try {
              // Resolve username to user ID if assigned
              let assignedId = null
              if (task.assigned_to && task.assigned_to !== 'unassigned') {
                try {
                  const found = await userApi.searchUsers(task.assigned_to)
                  const match = found?.find(u =>
                    u.username?.toLowerCase() === task.assigned_to.toLowerCase() ||
                    u.name?.toLowerCase() === task.assigned_to.toLowerCase()
                  )
                  if (match) assignedId = match.id
                } catch (_) {}
              }

              await taskApi.create(projectId, {
                title: task.title,
                description: task.description,
                due_date: task.due_date,
                priority: task.priority,
                status: 'todo',
                assigned_to: assignedId || null,
              })
              results.push({ title: task.title, ok: true })
            } catch (err) {
              results.push({ title: task.title, ok: false })
            }
          }

          const succeeded = results.filter(r => r.ok)
          const failed = results.filter(r => !r.ok)

          let summary = `✅ Created ${succeeded.length} task(s):\n${succeeded.map(r => `• ${r.title}`).join('\n')}`
          if (failed.length > 0) {
            summary += `\n\n⚠️ ${failed.length} task(s) failed: ${failed.map(r => r.title).join(', ')}`
          }

          setMessages(prev => {
            const updated = [...prev]
            updated[updated.length - 1] = { role: 'assistant', content: summary, type: 'text' }
            return updated
          })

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

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⏳ Creating your project...',
        type: 'text',
      }])

      // ── Step 1: Create the project ──────────────────────────────────────
      const connectors = {}
      if (plan.project.connectors?.github) connectors.github = plan.project.connectors.github
      if (plan.project.connectors?.drive)  connectors.drive  = plan.project.connectors.drive

      const projectData = await projectApi.create({
        name:         plan.project.name,
        description:  plan.project.description,
        project_type: plan.project.project_type || 'software',
        connectors,
        deadline:     plan.project.deadline,
        leader_id:    userId,
      })

      const newProjectId = projectData.id

      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1].content = '⏳ Verifying member emails...'
        return updated
      })

      // ── Step 2: Verify emails have NexusConnect accounts, then invite ────
      const memberResults = []
      for (const member of (plan.members || [])) {
        const email = member.email
        if (!email) continue
        try {
          // check-email endpoint returns { exists: bool, user_id? }
          const checkRes = await userApi.checkEmail(email)
          if (checkRes?.exists) {
            await teamApi.inviteByEmail(newProjectId, email)
            memberResults.push({ email, ok: true })
          } else {
            memberResults.push({ email, ok: false, reason: 'no_account' })
          }
        } catch (err) {
          memberResults.push({ email, ok: false, reason: err.message })
        }
      }

      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1].content = '⏳ Creating tasks...'
        return updated
      })

      // ── Step 3: Build email → user ID lookup for task assignment ─────────
      // After invite, fetch member list to get IDs
      let emailToId = {}
      try {
        const memberList = await teamApi.getMembers(newProjectId)
        memberList?.forEach(m => {
          if (m.users?.email) emailToId[m.users.email] = m.user_id
        })
      } catch (_) {}

      // ── Step 4: Create tasks ─────────────────────────────────────────────
      const taskResults = []
      for (const task of (plan.tasks || [])) {
        try {
          const memberWithTask = plan.members?.find(m =>
            m.assigned_task_indices?.includes(plan.tasks.indexOf(task))
          )
          const assignedEmail = memberWithTask?.email
          const assignedId = assignedEmail ? emailToId[assignedEmail] : null

          await taskApi.create(newProjectId, {
            title:       task.title,
            description: task.description,
            due_date:    task.due_date,
            priority:    task.priority,
            status:      'todo',
            assigned_to: assignedId || null,
          })
          taskResults.push({ title: task.title, ok: true })
        } catch (err) {
          taskResults.push({ title: task.title, ok: false, reason: err.message })
        }
      }

      // ── Step 5: Build a detailed success/warning summary ─────────────────
      const invitedMembers  = memberResults.filter(m => m.ok)
      const noAccountEmails = memberResults.filter(m => !m.ok && m.reason === 'no_account')
      const failedOther     = memberResults.filter(m => !m.ok && m.reason !== 'no_account')
      const failedTasks     = taskResults.filter(t => !t.ok)

      let summary = `✅ Project **"${plan.project.name}"** created with ${taskResults.filter(t => t.ok).length} task(s) and ${invitedMembers.length} member(s) invited.`

      if (noAccountEmails.length > 0) {
        summary += `\n\n⚠️ These emails don't have a NexusConnect account yet and couldn't be invited: ${noAccountEmails.map(m => `**${m.email}**`).join(', ')}. Ask them to sign up at NexusConnect, then invite them from project settings.`
      }
      if (failedOther.length > 0) {
        summary += `\n\n⚠️ Failed to invite: ${failedOther.map(m => `**${m.email}**`).join(', ')}. You can retry from project settings.`
      }
      if (failedTasks.length > 0) {
        summary += `\n\n⚠️ ${failedTasks.length} task(s) failed to create. You can add them manually from the project board.`
      }

      summary += `\n\nHead to your projects list to open it.`

      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1] = { role: 'assistant', content: summary, type: 'text' }
        return updated
      })

      setActivePlan(null)

    } catch (error) {
      console.error('Error creating project:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ Failed to create project: ${error.message}. Please try again or create it manually.`,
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
                      {msg.role === 'user' ? (
                        <div style={{
                          maxWidth: '80%',
                          borderRadius: '18px 18px 4px 18px',
                          padding: '10px 14px',
                          fontSize: '14px',
                          lineHeight: 1.5,
                          backgroundColor: '#3525cd',
                          color: '#ffffff',
                          border: 'none',
                        }}>
                          {msg.content}
                        </div>
                      ) : (
                        <div style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          maxWidth: '80%',
                          width: '100%',
                          padding: '4px 0',
                          fontSize: '14px',
                          color: '#131b2e',
                          lineHeight: 1.7,
                          backgroundColor: 'transparent',
                          border: 'none',
                          borderRadius: 0,
                        }}>
                          <span style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            backgroundColor: '#7c3aed',
                            marginTop: '6px',
                            flexShrink: 0,
                          }} />
                          <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }} dangerouslySetInnerHTML={{ __html: String(msg.content)
                            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                            .replace(/\n/g, '<br/>')
                          }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isLoading && (
                <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '12px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 0',
                  }}>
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
