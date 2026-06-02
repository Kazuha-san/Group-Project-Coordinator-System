/**
 * API Service Layer — Wires the frontend up to the real FastAPI backend.
 */
import { supabase } from '../lib/supabase'

const API_TIMEOUT_MS = 10000

export const API_BASE_URL = (() => {
  const configured = (import.meta.env.VITE_API_URL || '').trim()
  if (configured) return configured.replace(/\/+$/, '')
  return ''
})()

function getApiBaseUrl() {
  return API_BASE_URL
}

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token || null
}

export async function apiFetch(url, options = {}) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS)

  try {
    return await fetch(url, {
      ...options,
      signal: options.signal || controller.signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Backend did not respond within 10 seconds. Please try again.')
    }
    throw err
  } finally {
    window.clearTimeout(timeoutId)
  }
}

async function request(path, options = {}) {
  const token = await getToken()
  const res = await apiFetch(`${getApiBaseUrl()}${path}`, {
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
        errorDetail = typeof errJson.detail === 'string'
          ? errJson.detail
          : JSON.stringify(errJson.detail)
      }
    } catch (_) {
      try {
        const text = await res.text()
        if (text) errorDetail = text
      } catch (_) {}
    }
    throw new Error(errorDetail)
  }
  return res.json()
}

// ─────────────────────────────────────────────
// USER / PROFILE
// ─────────────────────────────────────────────
export const userApi = {
  async syncProfile() {
    return request('/api/users/sync', {
      method: 'POST',
    })
  },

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

  async getDashboard(projectId) {
    return request(`/api/projects/${projectId}/dashboard`)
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

  async update(taskId, taskData) {
    return request(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(taskData),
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
// GOOGLE DRIVE INTEGRATION
// ─────────────────────────────────────────────
export const driveApi = {
  async getSnapshot(projectId) {
    return request(`/api/drive/snapshot/${projectId}`)
  },

  async refresh(projectId) {
    return request(`/api/drive/snapshot/${projectId}/refresh`, { method: 'POST' })
  },
}

// ─────────────────────────────────────────────
// AI FEATURES
// ─────────────────────────────────────────────
export const aiApi = {
  async getBottlenecks(projectId) {
    return request(`/api/agents/bottleneck/${projectId}`)
  },

  async getSummary(projectId, options = {}) {
    const params = new URLSearchParams()
    if (options.summaryType) params.set('summary_type', options.summaryType)
    const query = params.toString() ? `?${params.toString()}` : ''
    return request(`/api/agents/summary/${projectId}${query}`)
  },

  async getDeadline(projectId) {
    return request(`/api/agents/deadline/${projectId}`)
  },

  async streamSteps(projectId, userId, options = {}) {
    const token = await getToken()
    const params = new URLSearchParams()
    const focus = (options.focus || '').trim()
    const mode = (options.mode || '').trim()
    const taskTitle = (options.taskTitle || '').trim()
    const taskDescription = (options.taskDescription || '').trim()
    const taskStatus = (options.taskStatus || '').trim()
    const taskDueDate = (options.taskDueDate || '').trim()
    const taskId = (options.taskId || '').trim()
    if (focus) params.set('focus', focus)
    if (mode) params.set('mode', mode)
    if (taskId) params.set('task_id', taskId)
    if (taskTitle) params.set('task_title', taskTitle)
    if (taskDescription) params.set('task_description', taskDescription)
    if (taskStatus) params.set('task_status', taskStatus)
    if (taskDueDate) params.set('task_due_date', taskDueDate)
    const query = params.toString() ? `?${params.toString()}` : ''
    return apiFetch(`${getApiBaseUrl()}/api/agents/steps/${projectId}/${userId}${query}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    })
  },
}

// ─────────────────────────────────────────────
// COMMUNICATIONS / BROADCASTS & WHISPERS
// ─────────────────────────────────────────────
export const commsApi = {
  // Broadcasts
  async getBroadcasts(projectId) {
    return request(`/api/communications/broadcasts/${projectId}`)
  },
  async createBroadcast(projectId, data) {
    return request(`/api/communications/broadcasts/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  async pinBroadcast(broadcastId, pinned) {
    return request(`/api/communications/broadcasts/${broadcastId}/pin`, {
      method: 'PATCH',
      body: JSON.stringify({ pinned }),
    })
  },
  async deleteBroadcast(broadcastId) {
    return request(`/api/communications/broadcasts/${broadcastId}`, {
      method: 'DELETE',
    })
  },
  async markBroadcastRead(broadcastId) {
    return request(`/api/communications/broadcasts/${broadcastId}/read`, {
      method: 'POST',
    })
  },

  // Whispers
  async getConversations(projectId) {
    return request(`/api/communications/whispers/conversations/${projectId}`)
  },
  async getConversation(projectId, partnerId) {
    return request(`/api/communications/whispers/conversation/${projectId}/${partnerId}`)
  },
  async sendWhisper(projectId, data) {
    return request(`/api/communications/whispers/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  async getUnreadCount(projectId) {
    const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : ''
    return request(`/api/communications/whispers/unread-count${query}`)
  },
}
