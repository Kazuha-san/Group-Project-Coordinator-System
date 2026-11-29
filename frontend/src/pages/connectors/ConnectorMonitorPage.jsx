import { useState, useMemo, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { CONNECTOR_REGISTRY, CONNECTOR_LABELS } from './ConnectorRegistry'
import { isCoolingDown } from '@/lib/cooldown'
import { GITHUB_CONNECTOR_ENABLED, GOOGLE_DRIVE_ENABLED } from '@/config/features'

export default function ConnectorMonitorPage() {
  const { projectId } = useParams()
  const { user, getProjectById, githubSnapshot, driveSnapshot, fetchGithubSnapshot, fetchDriveSnapshot, refreshGithub, refreshDrive } = useApp()
  const [selectedConnector, setSelectedConnector] = useState('github')

  const project = getProjectById(projectId)
  const projectName = project?.name || 'Project'

  // Determine which connectors are connected from project.connectors
  const connectedConnectors = useMemo(() => {
    if (!project?.connectors) return []
    const connectors = project.connectors
    const result = []
    
    if (GITHUB_CONNECTOR_ENABLED && (connectors.github || project.githubUrl || project.github_repo_url)) {
      result.push('github')
    }
    if (GOOGLE_DRIVE_ENABLED && (connectors.drive || project.driveFolderUrl || project.drive_folder_url)) {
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

  useEffect(() => {
    if (!projectId || (!GITHUB_CONNECTOR_ENABLED && !GOOGLE_DRIVE_ENABLED)) return
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000
    const lastKey = `connector_last_fetch_${projectId}`
    const lastFetch = localStorage.getItem(lastKey)
    const shouldAutoRefresh = !lastFetch || (Date.now() - parseInt(lastFetch, 10)) >= TWENTY_FOUR_HOURS
    if (shouldAutoRefresh) {
      refreshGithub()
      refreshDrive()
      localStorage.setItem(lastKey, Date.now().toString())
    }
  }, [projectId])

  // Refresh handler
  const handleRefresh = async () => {
    if (!validSelectedConnector || !projectId) return
    
    if (validSelectedConnector === 'github') {
      await refreshGithub()
    } else if (validSelectedConnector === 'drive') {
      await refreshDrive()
    }
    localStorage.setItem(`connector_last_fetch_${projectId}`, Date.now().toString())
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
          <h2 className="text-xl font-semibold text-[#131b2e] mb-2">
            {!GITHUB_CONNECTOR_ENABLED && !GOOGLE_DRIVE_ENABLED ? 'Connectors unavailable' : 'No Connectors Configured'}
          </h2>
          <p className="text-base text-[#515f74] max-w-md mx-auto">
            {!GITHUB_CONNECTOR_ENABLED && !GOOGLE_DRIVE_ENABLED
              ? 'GitHub and Google Drive integrations are currently unavailable for this demo.'
              : 'This project does not have any enabled connectors configured.'}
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
            <div className="relative">
              <select
                value={validSelectedConnector}
                onChange={(e) => setSelectedConnector(e.target.value)}
                className="appearance-none pr-10 pl-4 py-2 bg-white border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#131b2e] focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-transparent"
              >
                {connectedConnectors.map(connector => (
                  <option key={connector} value={connector}>
                    {CONNECTOR_LABELS[connector]}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#4f46e5]">
                <span className="material-symbols-outlined text-lg">expand_more</span>
              </span>
            </div>
          )}
          
          {/* Refresh button */}
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleRefresh}
              disabled={!hasData || isCoolingDown('github', projectId, user?.id)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#c7c4d8] rounded-lg text-sm font-semibold text-[#4f46e5] hover:bg-[#f2f3ff] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-lg">refresh</span>
              Refresh
            </button>
          </div>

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
    </div>
  )
}
