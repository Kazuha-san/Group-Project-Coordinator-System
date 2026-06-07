function todayKey() {
  return new Date().toISOString().split('T')[0]
}

export function getDailyUsage(projectId) {
  const key = `nexus_daily_calls_${projectId}_${todayKey()}`
  return parseInt(localStorage.getItem(key) || '0', 10)
}

export function incrementDailyUsage(projectId) {
  const key = `nexus_daily_calls_${projectId}_${todayKey()}`
  const current = getDailyUsage(projectId)
  localStorage.setItem(key, String(current + 1))
  return current + 1
}

export function isAtDailyLimit(projectId, limit = 10) {
  return getDailyUsage(projectId) >= limit
}

export function getDailyRemaining(projectId, limit = 10) {
  return Math.max(0, limit - getDailyUsage(projectId))
}
