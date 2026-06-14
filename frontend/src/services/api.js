/**
 * API Service Layer — Wires the frontend up to the real FastAPI backend.
 */
import { supabase } from '../lib/supabase'
import { getDailyRemaining, incrementDailyUsage, isAtDailyLimit } from '../lib/dailyLimit'

const API_TIMEOUT_MS = 60000
const AI_STREAM_TIMEOUT_MS = 45000
const DEFAULT_MUTATION_COOLDOWN_MS = 1200
const REFRESH_COOLDOWN_MS = 10000
const AI_COOLDOWN_MS = 5000
const inFlightRequests = new Map()
const mutationCooldowns = new Map()

export const API_BASE_URL = (() => {
  const configured = (import.meta.env.VITE_API_URL || '').trim()
  if (configured) return configured.replace(/\/+$/, '')
  return ''
})()

function getApiBaseUrl() {
  return API_BASE_URL
}

export async function getToken() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) {
      const message = String(error.message || '')
      if (message.includes('Refresh Token Not Found') || message.includes('Invalid Refresh Token')) {
        await supabase.auth.signOut({ scope: 'global' }).catch(() => {})
      }
      return null
    }
    return session?.access_token || null
  } catch (err) {
    console.error('Supabase session retrieval failed:', err)
    await supabase.auth.signOut({ scope: 'global' }).catch(() => {})
    return null
  }
}

export async function apiFetch(url, options = {}) {
  const controller = new AbortController()
  const timeoutMs = options.timeoutMs || API_TIMEOUT_MS
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs)
  const { timeoutMs: _timeoutMs, ...fetchOptions } = options

  try {
    return await fetch(url, {
      ...fetchOptions,
      signal: options.signal || controller.signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Backend did not respond within ${Math.round(timeoutMs / 1000)} seconds. Please try again.`)
    }
    throw err
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export async function parseApiError(response) {
  const statusFallback = `Request failed: ${response.status}`
  let text
  try {
    text = await response.text()
  } catch (_) {
    return statusFallback
  }

  if (!text) {
    return statusFallback
  }

  try {
    const data = JSON.parse(text)
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') return data.detail
      if (typeof data.message === 'string') return data.message
      if (typeof data.error === 'string') return data.error
      return JSON.stringify(data)
    }
  } catch (_) {
    // not JSON
  }

  return text
}

function getRequestKey(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  return `${method}:${path}:${options.body || ''}`
}

function ensureCooldown(key, cooldownMs) {
  const now = Date.now()
  const availableAt = mutationCooldowns.get(key) || 0
  if (availableAt > now) {
    const waitSeconds = Math.ceil((availableAt - now) / 1000)
    throw new Error(`Please wait ${waitSeconds}s before trying again.`)
  }
  mutationCooldowns.set(key, now + cooldownMs)
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const requestKey = getRequestKey(path, options)

  if (method === 'GET' && !options.skipDedupe && inFlightRequests.has(requestKey)) {
    return inFlightRequests.get(requestKey)
  }

  if (options.cooldownMs) {
    ensureCooldown(requestKey, options.cooldownMs)
  } else if (method !== 'GET') {
    ensureCooldown(requestKey, options.cooldownMs || DEFAULT_MUTATION_COOLDOWN_MS)
  }

  const token = await getToken()
  const requestPromise = (async () => {
    const res = await apiFetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers,
      },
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
  })()

  if (method === 'GET' && !options.skipDedupe) {
    inFlightRequests.set(requestKey, requestPromise)
    // Ensure we consume rejections here so a caller that doesn't await
    // the promise won't trigger an "Unhandled promise rejection" in the console.
    requestPromise.catch(() => {}).finally(() => inFlightRequests.delete(requestKey))
  }

  return requestPromise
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

  async checkEmail(email) {
    return apiFetch(`${getApiBaseUrl()}/api/users/check-email`, {
      method: 'POST',
      body: JSON.stringify({ email }),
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
    // projectData must include: name, description, connectors, deadline, leader_id
    return request('/api/projects/create', {
      method: 'POST',
      body: JSON.stringify(projectData),
    })
  },
  async updateConnectors(projectId, connectors) {
    return request(`/api/projects/${projectId}/connectors`, {
      method: 'PATCH',
      body: JSON.stringify({ connectors }),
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
  
  async submitReport(taskId, payload) {
    return request(`/api/tasks/${taskId}/report`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async submitCompletionReport(taskId, data) {
    return request(`/api/tasks/${taskId}/completion`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async resubmitCompletionReport(taskId, data) {
    return request(`/api/tasks/${taskId}/completion`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  async getReports(taskId) {
    return request(`/api/tasks/${taskId}/reports`)
  },

  async submitForReview(taskId, payload) {
    // payload: { description: string, proof_of_work: string }
    return request(`/api/tasks/${taskId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getReviewQueue(projectId) {
    return request(`/api/review/queue/${projectId}`)
  },

  async approveTask(taskId) {
    return request(`/api/review/${taskId}/approve`, { method: 'POST' })
  },

  async rejectTask(taskId, payload) {
    // payload: { rejection_reason: string, correction_deadline?: string }
    return request(`/api/review/${taskId}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async draftRejection(taskId) {
    return request(`/api/review/${taskId}/draft-rejection`)
  },

  async getReviewMessages(taskId) {
    return request(`/api/review/${taskId}/messages`)
  },

  async sendReviewMessage(taskId, content) {
    return request(`/api/review/${taskId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    })
  },

  async getReviewSummary(taskId) {
    return request(`/api/review/${taskId}/summary`)
  },

  async grantReviewPermission(projectId, userId, canReview) {
    return request(`/api/review/grant-review?project_id=${projectId}`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, can_review: canReview }),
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

  async getMembers(projectId) {
    return apiFetch(`${getApiBaseUrl()}/api/projects/${projectId}/members`)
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

  async updateMemberRolesSkills(projectId, members) {
    return request(`/api/projects/${projectId}/members/roles-skills`, {
      method: 'PATCH',
      body: JSON.stringify({
        members: members.map(m => ({
          user_id: m.id,
          role: m.role ? m.role.toLowerCase() : 'member',
          role_badge: m.role_badge || '',
          skill_description: m.skill_description || '',
          can_review: m.can_review !== undefined ? m.can_review : null,
        })),
      }),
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
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const response = await request(`/api/github/poll/${projectId}`, { method: 'POST', cooldownMs: REFRESH_COOLDOWN_MS, timeoutMs: 20000 })
    incrementDailyUsage(projectId)
    return response
  },
}

// ─────────────────────────────────────────────
// GOOGLE DRIVE INTEGRATION
// ─────────────────────────────────────────────
export const driveApi = {
  async getSnapshot(projectId) {
    return request(`/api/drive/snapshot/${projectId}`, { timeoutMs: 60000 })
  },

  async refresh(projectId) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const response = await request(`/api/drive/refresh/${projectId}`, { method: 'POST', cooldownMs: REFRESH_COOLDOWN_MS, timeoutMs: 60000 })
    incrementDailyUsage(projectId)
    return response
  },

  async getStatus(projectId) {
    return request(`/api/drive/status/${projectId}`, { timeoutMs: 60000 })
  },
}

// ─────────────────────────────────────────────
// AI FEATURES
// ─────────────────────────────────────────────
export const aiApi = {
  async getBottlenecks(projectId) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const response = await request(`/api/agents/bottleneck/${projectId}`, { timeoutMs: 30000 })
    incrementDailyUsage(projectId)
    return response
  },

  async getSummary(projectId, options = {}) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const params = new URLSearchParams()
    if (options.summaryType) params.set('summary_type', options.summaryType)
    const query = params.toString() ? `?${params.toString()}` : ''
    const response = await request(`/api/agents/summary/${projectId}${query}`, { timeoutMs: 30000 })
    incrementDailyUsage(projectId)
    return response
  },

  async getMemberProgress(projectId) {
    return request(`/api/agents/member-progress/${projectId}`, { timeoutMs: 30000 })
  },

  async getDeadline(projectId) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const response = await request(`/api/agents/deadline/${projectId}`, { timeoutMs: 30000 })
    incrementDailyUsage(projectId)
    return response
  },

  async getLeaderNextStep(projectId) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
    const response = await request(`/api/agents/leader-next-step/${projectId}`, { timeoutMs: 30000 })
    incrementDailyUsage(projectId)
    return response
  },

  async getInsightsBundle(projectId, force = false) {
    const response = await request(`/api/agents/insights/${projectId}${force ? '?force=true' : ''}`, { timeoutMs: 45000 })
    return response
  },

  async streamSteps(projectId, userId, options = {}) {
    if (isAtDailyLimit(projectId)) {
      throw new Error('Daily call limit reached for today.')
    }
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
    const cooldownKey = `AI_STREAM:${projectId}:${userId}`
    ensureCooldown(cooldownKey, AI_COOLDOWN_MS)
    return apiFetch(`${getApiBaseUrl()}/api/agents/steps/${projectId}/${userId}${query}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      timeoutMs: AI_STREAM_TIMEOUT_MS,
    })
  },
  async getTokenBalance(projectId) {
    return request(`/api/agents/tokens/${projectId}`)
  },

    async generateSteps(projectId, userId, options = {}) {
      if (isAtDailyLimit(projectId)) {
        throw new Error('Daily call limit reached for today.')
      }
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
      const cooldownKey = `AI_GENERATE:${projectId}:${userId}`
      ensureCooldown(cooldownKey, AI_COOLDOWN_MS)
      const res = await request(`/api/agents/steps/generate/${projectId}/${userId}${query}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        timeoutMs: API_TIMEOUT_MS,
      })
      // increment daily usage only on success
      incrementDailyUsage(projectId)
      return res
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
    return request(`/api/communications/whispers/${encodeURIComponent(projectId)}`)
  },
  async getConversation(projectId, partnerId) {
    return request(`/api/communications/whispers/${encodeURIComponent(projectId)}/${encodeURIComponent(partnerId)}`)
  },
  async sendWhisper(projectId, data) {
    return request(`/api/communications/whispers/${encodeURIComponent(projectId)}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  async getUnreadCount(projectId) {
    return request(`/api/communications/whispers/${encodeURIComponent(projectId)}/unread-count`)
  },
}


// ─────────────────────────────────────────────
// CONNECTOR CHAT
// ─────────────────────────────────────────────
export const connectorChatApi = {
  async sendMessage(projectId, message, history = []) {
    return request(`/api/connector-chat/${projectId}`, {
      method: 'POST',
      body: JSON.stringify({ message, history }),
      timeoutMs: 30000,
    })
  },

  async getHistory(projectId) {
    return request(`/api/connector-chat/${projectId}/history`, {
      timeoutMs: 10000,
    })
  },
}

// ─────────────────────────────────────────────
// UNIFIED ASSISTANT
// ─────────────────────────────────────────────
export const assistantApi = {
  async chat(projectId, message, history, userId, mode = 'chat', planComments = null) {
    return request(`/api/assistant/${projectId}`, {
      method: 'POST',
      body: JSON.stringify({
        message,
        history,
        user_id: userId,
        mode,
        plan_comments: planComments,
      }),
      timeoutMs: 30000,
    })
  },

  async classify(message, projectType = 'software', userRole = 'member') {
    return request('/api/assistant/classify', {
      method: 'POST',
      body: JSON.stringify({ message, project_type: projectType, user_role: userRole }),
      timeoutMs: 10000,
    })
  },
}


// ─────────────────────────────────────────────
// INVITES
// ─────────────────────────────────────────────
export const inviteApi = {
  async sendInvite(projectId, payload) {
    // payload: { invitee_id } or { email }
    return request(`/api/invites/${projectId}/send`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getInbox() {
    return request('/api/invites/inbox')
  },

  async respond(inviteId, action) {
    // action: "accept" | "ignore"
    return request(`/api/invites/${inviteId}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    })
  },

  async getPendingForProject(projectId) {
    return request(`/api/invites/${projectId}/pending`)
  },
}


// ─────────────────────────────────────────────
// HEALTH
// ─────────────────────────────────────────────
export const healthApi = {
  async getSnapshot(projectId, force = false) {
    return request(`/api/agents/health/${projectId}${force ? '?force=true' : ''}`)
  },
}

// ─────────────────────────────────────────────
// WORKSPACE
// ─────────────────────────────────────────────
export const workspaceApi = {
  async get(projectId) {
    return request(`/api/workspace/${projectId}`)
  },
  async update(projectId, data) {
    return request(`/api/workspace/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },
  async getNotes(projectId) {
    return request(`/api/workspace/${projectId}/notes`)
  },
  async updateNotes(projectId, personal_notes) {
    return request(`/api/workspace/${projectId}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ personal_notes }),
    })
  },
  async getTags(projectType) {
    return request(`/api/workspace/tags/${projectType}`)
  },
}

// ─────────────────────────────────────────────
// REVIEW PERMISSIONS
// ─────────────────────────────────────────────
export const reviewApi = {
  async grantReview(projectId, userId, canReview) {
    return taskApi.grantReviewPermission(projectId, userId, canReview)
  },
}