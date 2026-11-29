const envEnabled = (value) => String(value || '').toLowerCase() === 'true'

export const GITHUB_CONNECTOR_ENABLED = envEnabled(import.meta.env.VITE_GITHUB_CONNECTOR_ENABLED)
export const GOOGLE_DRIVE_ENABLED = envEnabled(import.meta.env.VITE_GOOGLE_DRIVE_ENABLED)
export const GOOGLE_OAUTH_ENABLED = envEnabled(import.meta.env.VITE_GOOGLE_OAUTH_ENABLED)
