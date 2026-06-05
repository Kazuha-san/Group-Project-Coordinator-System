const COOLDOWNS = {
  bottleneck: 1800000,
  summary: 3600000,
  deadline: 3600000,
  steps: 300000,
  github: 900000,
  drive: 900000,
};

export function isCoolingDown(agentType, projectId) {
  if (!agentType || !projectId) return false
  const key = `nexus_cooldown_${agentType}_${projectId}`
  const last = localStorage.getItem(key)
  if (!last) return false
  return Date.now() - parseInt(last, 10) < COOLDOWNS[agentType]
}

export function setCooldown(agentType, projectId) {
  if (!agentType || !projectId) return
  const key = `nexus_cooldown_${agentType}_${projectId}`
  localStorage.setItem(key, Date.now().toString())
}

export function timeRemaining(agentType, projectId) {
  if (!agentType || !projectId) return 0
  const key = `nexus_cooldown_${agentType}_${projectId}`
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
