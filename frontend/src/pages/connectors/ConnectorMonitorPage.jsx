import { useState, useMemo, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { CONNECTOR_REGISTRY, CONNECTOR_LABELS } from './ConnectorRegistry'
import ConnectorChatPanel from './ConnectorChatPanel'
import { connectorChatApi } from '@/services/api'
import { getDailyRemaining } from '@/lib/dailyLimit'
import { getTokensUsed, addTokensUsed, isTokenBudgetExhausted, DAILY_TOKEN_LIMIT } from '@/lib/tokenBudget'
import { getCache, setCache } from '@/lib/cache'

export default function ConnectorMonitorPage() {
  const { projectId } = useParams()
  const { getProjectById, githubSnapshot, driveSnapshot, fetchGithubSnapshot, fetchDriveSnapshot, refreshGithub, refreshDrive, setIsConnectorChatOpen } = useApp()
  const [selectedConnector, setSelectedConnector] = useState('github')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setIsConnectorChatOpen(isChatOpen)
  }, [isChatOpen, setIsConnectorChatOpen])

  const connectorScope = projectId ? `connector_${projectId}` : 'connector_unknown'
  const [connectorTokensUsed, setConnectorTokensUsed] = useState(getTokensUsed(connectorScope))
  const tokenUsage = { used: connectorTokensUsed, limit: DAILY_TOKEN_LIMIT }

  useEffect(() => {
    setConnectorTokensUsed(getTokensUsed(connectorScope))
  }, [connectorScope])

  const project = getProjectById(projectId)
  const projectName = project?.name || 'Project'
  const dailyRemaining = projectId ? getDailyRemaining(projectId) : 0

  // Determine which connectors are connected from project.connectors
  const connectedConnectors = useMemo(() => {
    if (!project?.connectors) return []
    const connectors = project.connectors
    const result = []
    
    if (connectors.github || project.githubUrl || project.github_repo_url) {
      result.push('github')
    }
    if (connectors.drive || project.driveFolderUrl || project.drive_folder_url) {
      result.push('drive')
    }
    
    return result
  }, [project])

  // Default to first connected connector if selected one is not connected
  const validSelectedConnector = useMemo(() => {
    if (connectedConnectors.includes(selectedConnector)) {
      return selectedConnector
    }
    return connectedConnectors[0] || null
  }, [connectedConnectors, selectedConnector])

  // Fetch chat history on mount using cache
  useEffect(() => {
    if (!projectId) return

    const cacheKey = `connector_chat_history_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setMessages(cached)
      return
    }

    const fetchChatHistory = async () => {
      try {
        const result = await connectorChatApi.getHistory(projectId)
        if (result?.messages) {
          const formattedMessages = result.messages.map(msg => ({
            role: msg.role,
            content: msg.message
          }))
          setMessages(formattedMessages)
          setCache(cacheKey, formattedMessages, 10 * 60 * 1000)
        }
      } catch (error) {
        console.error('Failed to fetch chat history:', error)
      }
    }

    fetchChatHistory()
  }, [projectId])

  // Fetch cached snapshot data on mount and when projectId changes
  useEffect(() => {
    if (!projectId) return
    
    if (connectedConnectors.includes('github')) {
      fetchGithubSnapshot(projectId)
    }
    if (connectedConnectors.includes('drive')) {
      fetchDriveSnapshot(projectId)
    }
  }, [projectId, connectedConnectors, fetchGithubSnapshot, fetchDriveSnapshot])

  // Chat message handler
  const handleSendMessage = async (messageText) => {
    if (!projectId || !messageText.trim()) return

    const cacheKey = `connector_chat_history_${projectId}`

    if (isTokenBudgetExhausted(connectorScope, DAILY_TOKEN_LIMIT)) {
      const errorMessage = { role: 'assistant', content: 'Connector chat token budget is exhausted for today. Please try again tomorrow.' }
      setMessages(prev => {
        const nextMessages = [...prev, errorMessage]
        setCache(cacheKey, nextMessages, 10 * 60 * 1000)
        return nextMessages
      })
      return
    }
    
    setIsLoading(true)
    
    // Add user message optimistically
    const userMessage = { role: 'user', content: messageText }
    setMessages(prev => {
      const nextMessages = [...prev, userMessage]
      setCache(cacheKey, nextMessages, 10 * 60 * 1000)
      return nextMessages
    })
    
    try {
      // Prepare history (last 10 messages before adding user message)
      const historyForApi = messages.slice(-10).map(msg => ({
        role: msg.role,
        message: msg.content
      }))
      
      // Send to backend
      const result = await connectorChatApi.sendMessage(projectId, messageText, historyForApi)
      
      // Add assistant response
      const responseText = result?.response || ''
      const assistantMessage = { role: 'assistant', content: responseText }
      setMessages(prev => {
        const nextMessages = [...prev, assistantMessage]
        setCache(cacheKey, nextMessages, 10 * 60 * 1000)
        return nextMessages
      })
      const estimatedTokens = Math.ceil(responseText.length / 4)
      addTokensUsed(connectorScope, estimatedTokens)
      setConnectorTokensUsed(getTokensUsed(connectorScope))
    } catch (error) {
      console.error('Failed to send message:', error)
      // Add error message
      const errorMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }
      setMessages(prev => {
        const nextMessages = [...prev, errorMessage]
        setCache(cacheKey, nextMessages, 10 * 60 * 1000)
        return nextMessages
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Refresh handler
  const handleRefresh = async () => {
    if (!validSelectedConnector || !projectId) return
    
    if (validSelectedConnector === 'github') {
      await refreshGithub()
    } else if (validSelectedConnector === 'drive') {
      await refreshDrive()
    }
  }

  // Get data based on selected connector
  const connectorData = validSelectedConnector === 'github' ? githubSnapshot : driveSnapshot

  // Render the visual dashboard component
  const VisualDashboard = validSelectedConnector ? CONNECTOR_REGISTRY[validSelectedConnector] : null

  // Determine if we have data to show
  const hasData = !!connectorData

  if (!validSelectedConnector) {
    return (
      <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
        <div className="bg-white rounded-xl p-8 border border-[#c7c4d8] shadow-sm text-center">
          <span className="material-symbols-outlined text-4xl text-[#515f74] mb-4 block">link_off</span>
          <h2 className="text-xl font-semibold text-[#131b2e] mb-2">No Connectors Configured</h2>
          <p className="text-base text-[#515f74] max-w-md mx-auto">
            This project does not have any connectors (GitHub or Google Drive) configured.
            Ask your project leader to set up a connector.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 animate-fade-in relative overflow-hidden">
      {/* Top bar with connector selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-semibold text-[#131b2e]">Connector Monitor</h2>
          <p className="text-base text-[#515f74] mt-1">
            Real-time insights for {CONNECTOR_LABELS[validSelectedConnector]}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Connector selector dropdown */}
          {connectedConnectors.length > 1 && (
            <select
              value={validSelectedConnector}
              onChange={(e) => setSelectedConnector(e.target.value)}
              className="px-4 py-2 bg-white border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#131b2e] focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-transparent"
            >
              {connectedConnectors.map(connector => (
                <option key={connector} value={connector}>
                  {CONNECTOR_LABELS[connector]}
                </option>
              ))}
            </select>
          )}
          
          {/* Refresh button */}
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleRefresh}
              disabled={!hasData || dailyRemaining === 0}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#4f46e5] hover:bg-[#f2f3ff] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-lg">refresh</span>
              Refresh
            </button>
          </div>

          {/* Chat toggle button */}
          <button
            onClick={() => {
              const nextOpen = !isChatOpen
              setIsChatOpen(nextOpen)
              setIsConnectorChatOpen(nextOpen)
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isChatOpen 
                ? 'bg-[#4f46e5] text-white hover:bg-[#4338ca]' 
                : 'bg-white border border-[#c7c4d8] text-[#4f46e5] hover:bg-[#f2f3ff]'
            }`}
          >
            <span className="material-symbols-outlined text-lg">chat</span>
            {isChatOpen ? 'Close Chat' : 'Open Chat'}
          </button>
        </div>
      </div>

      {/* Visuals panel - always full width */}
      <div className="flex-1 overflow-y-auto">
        {VisualDashboard && hasData ? (
          <VisualDashboard 
            githubData={validSelectedConnector === 'github' ? connectorData : null}
            driveData={validSelectedConnector === 'drive' ? connectorData : null}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4f46e5]" />
              <p className="text-sm text-[#515f74]">Loading {CONNECTOR_LABELS[validSelectedConnector]} data…</p>
            </div>
          </div>
        )}
      </div>

      {/* Chat overlay - overlays entire page when open */}
      {isChatOpen && (
        <>
          {/* Dim overlay on the left 1/4 */}
          <div className="fixed inset-0 z-30 bg-black/30" onClick={() => {
              setIsChatOpen(false)
              setIsConnectorChatOpen(false)
            }} />
          
          {/* Chat panel on the right 3/4 */}
          <div className="fixed top-0 right-0 h-full w-3/4 z-40 shadow-2xl border-l border-[#c7c4d8] bg-[#ffffff]">
            <ConnectorChatPanel 
              messages={messages}
              onSendMessage={handleSendMessage}
              onClose={() => setIsChatOpen(false)}
              isLoading={isLoading}
              connectedConnectors={connectedConnectors}
              tokenUsage={tokenUsage}
            />
          </div>
        </>
      )}
    </div>
  )
}
