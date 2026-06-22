const COOLDOWNS = {
  bottleneck: 20000,
  summary: 60 * 60 * 1000, // 60 minutes for manual refresh
  member_summary: 10 * 60 * 1000, // 10 minutes for manual refresh
  deadline: 20000,
  steps: 20000,
  github: 20000,
  drive: 20000,
};

export function isCoolingDown(agentType, projectId, userId) {
  if (!agentType || !projectId) return false
  const key = `nexus_cooldown_${agentType}_${projectId}_${userId || 'unknown'}`
  const last = localStorage.getItem(key)
  if (!last) return false
  return Date.now() - parseInt(last, 10) < COOLDOWNS[agentType]
}

export function setCooldown(agentType, projectId, userId) {
  if (!agentType || !projectId) return
  const key = `nexus_cooldown_${agentType}_${projectId}_${userId || 'unknown'}`
  localStorage.setItem(key, Date.now().toString())
}

export function timeRemaining(agentType, projectId, userId) {
  if (!agentType || !projectId) return 0
  const key = `nexus_cooldown_${agentType}_${projectId}_${userId || 'unknown'}`
  const last = localStorage.getItem(key)
  if (!last) return 0
  const remaining = COOLDOWNS[agentType] - (Date.now() - parseInt(last, 10))
  return Math.max(0, remaining)
}

export function formatCooldown(ms) {
  if (!ms || ms <= 0) return 'Available'
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes > 0) {
    return `Available in ${minutes}m ${seconds}s`
  }
  return `Available in ${seconds}s`
}
