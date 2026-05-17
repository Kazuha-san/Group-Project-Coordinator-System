// lib/api.js — Client for talking to the FastAPI backend
// All agent calls, GitHub polling, Gmail triggers go through here
import { supabase } from './supabase.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function request(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token

  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

// ── Agents ────────────────────────────────────────────────────────────────────

export const agents = {
  // Bottleneck detector — returns list of flagged issues
  getBottlenecks: (projectId) =>
    request(`/api/agents/bottleneck/${projectId}`),

  // Step generator — returns a ReadableStream (streamed response)
  streamSteps: (projectId, userId) =>
    fetch(`${API_URL}/api/agents/steps/${projectId}/${userId}`),

  // Conflict resolution suggestion
  // Trigger daily summary manually
  triggerSummary: (projectId) =>
    request(`/api/agents/summary/${projectId}`),
}

// ── Tasks ─────────────────────────────────────────────────────────────────────

export const tasks = {
  create: (payload) =>
    request('/api/tasks/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStatus: (taskId, status) =>
    request(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
}

// ── Conflicts ────────────────────────────────────────────────────────────────

export const conflicts = {
  raise: (payload) =>
    request('/api/conflicts/raise', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (projectId, userId) => {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : ''
    return request(`/api/conflicts/${projectId}${query}`)
  },

  detail: (conflictId, userId) => {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : ''
    return request(`/api/conflicts/detail/${conflictId}${query}`)
  },

  action: (conflictId, payload) =>
    request(`/api/conflicts/${conflictId}/action`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  message: (conflictId, payload) =>
    request(`/api/conflicts/${conflictId}/message`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

// ── GitHub ────────────────────────────────────────────────────────────────────

export const github = {
  getSnapshot: (projectId) =>
    request(`/api/github/snapshot/${projectId}`),

  pollSnapshot: (projectId) =>
    request(`/api/github/poll/${projectId}`, { method: 'POST' }),
}

const api = { agents, tasks, conflicts, github }

export default api
