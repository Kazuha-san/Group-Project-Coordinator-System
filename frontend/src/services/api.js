/**
 * API Service Layer — Wires the frontend up to the real FastAPI backend.
 */
import { supabase } from '../lib/supabase'

export const API_BASE_URL = (() => {
  const configured = (import.meta.env.VITE_API_URL || '').trim()
  if (configured) return configured.replace(/\/+$/, '')
  return import.meta.env.DEV ? 'http://localhost:8000' : ''
})()

function getApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_URL is not configured. Set it in your frontend environment variables.')
  }
  return API_BASE_URL
}

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token || null
}

async function request(path, options = {}) {
  const token = await getToken()
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  })
  if (!res.ok) {
    let errorDetail = `API error: ${res.status}`
    try {
      const errJson = await res.json()
      if (errJson && errJson.detail) {
        errorDetail = errJson.detail
      }
    } catch (_) {}
    throw new Error(errorDetail)
  }
  return res.json()
}

// ─────────────────────────────────────────────
// USER / PROFILE
// ─────────────────────────────────────────────
export const userApi = {
  async updateProfile(userId, updates) {
    return request('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  },

  async searchUsers(query) {
    const encoded = encodeURIComponent(query)
    return request(`/api/users/search?query=${encoded}`)
  },
}

// ─────────────────────────────────────────────
// PROJECTS
// ─────────────────────────────────────────────
export const projectApi = {
  async get(projectId) {
    return request(`/api/projects/${projectId}`)
  },

  async create(projectData) {
    // projectData must include: name, description, github_repo_url, deadline, leader_id
    return request('/api/projects/create', {
      method: 'POST',
      body: JSON.stringify(projectData),
    })
  },
}

// ─────────────────────────────────────────────
// TASKS
// ─────────────────────────────────────────────
export const taskApi = {
  async create(projectId, taskData) {
    // taskData must include: project_id, assigned_to, title, description, due_date
    return request('/api/tasks/create', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, ...taskData }),
    })
  },

  async updateStatus(taskId, newStatus) {
    // newStatus must be: 'todo' | 'in_progress' | 'done'
    return request(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    })
  },
}

// ─────────────────────────────────────────────
// TEAM MEMBERS
// ─────────────────────────────────────────────
export const teamApi = {
  async invite(projectId, userId) {
    return request(`/api/projects/${projectId}/members/add`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    })
  },

  async inviteByEmail(projectId, email) {
    return request(`/api/projects/${projectId}/members/add`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async remove(projectId, memberId, requesterId) {
    return request(`/api/projects/${projectId}/members/${memberId}?requester_id=${requesterId}`, {
      method: 'DELETE',
    })
  },

  async transferLeader(projectId, newLeaderId, currentLeaderId) {
    return request(`/api/projects/${projectId}/members/transfer-leader`, {
      method: 'PATCH',
      body: JSON.stringify({ new_leader_id: newLeaderId, current_leader_id: currentLeaderId }),
    })
  },

  async leave(projectId) {
    return request(`/api/projects/${projectId}/leave`, {
      method: 'DELETE',
    })
  },
}

// ─────────────────────────────────────────────
// CONFLICTS
// ─────────────────────────────────────────────
export const conflictApi = {
  async getByProject(projectId, userId) {
    const query = userId ? `?user_id=${userId}` : ''
    return request(`/api/conflicts/${projectId}${query}`)
  },

  async getById(conflictId, userId) {
    const query = userId ? `?user_id=${userId}` : ''
    return request(`/api/conflicts/detail/${conflictId}${query}`)
  },

  async raise(payload) {
    // payload: { project_id, raised_by, type, against?, task_id?, description, severity }
    return request('/api/conflicts/raise', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async action(conflictId, payload) {
    // payload: { action_type, leader_id, note?, ai_suggestion_used, params }
    return request(`/api/conflicts/${conflictId}/action`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  async deleteAuditLog(conflictId, logId) {
    return request(`/api/conflicts/${conflictId}/log/${logId}`, {
      method: 'DELETE',
    })
  },

  async addMessage(conflictId, senderId, message, kind = 'message', title = '') {
    return request(`/api/conflicts/${conflictId}/message`, {
      method: 'POST',
      body: JSON.stringify({ sender_id: senderId, message, kind, title }),
    })
  },
}

// ─────────────────────────────────────────────
// GITHUB INTEGRATION
// ─────────────────────────────────────────────
export const githubApi = {
  async getSnapshot(projectId) {
    return request(`/api/github/snapshot/${projectId}`)
  },

  async refresh(projectId) {
    return request(`/api/github/poll/${projectId}`, { method: 'POST' })
  },
}

// ─────────────────────────────────────────────
// AI FEATURES
// ─────────────────────────────────────────────
export const aiApi = {
  async getBottlenecks(projectId) {
    return request(`/api/agents/bottleneck/${projectId}`)
  },

  async getSummary(projectId) {
    return request(`/api/agents/summary/${projectId}`)
  },

  async streamSteps(projectId, userId, focus = '') {
    const token = await getToken()
    const query = focus.trim() ? `?focus=${encodeURIComponent(focus.trim())}` : ''
    return fetch(`${getApiBaseUrl()}/api/agents/steps/${projectId}/${userId}${query}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    })
  },
}
