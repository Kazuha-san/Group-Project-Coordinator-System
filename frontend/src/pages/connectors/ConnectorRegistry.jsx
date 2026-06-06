import GitHubVisualDashboard from './visuals/GitHubVisualDashboard'
import DriveVisualDashboard from './visuals/DriveVisualDashboard'

export const CONNECTOR_REGISTRY = {
  github: GitHubVisualDashboard,
  drive: DriveVisualDashboard,
}

export const CONNECTOR_LABELS = {
  github: 'GitHub',
  drive: 'Google Drive',
}

export default CONNECTOR_REGISTRY
