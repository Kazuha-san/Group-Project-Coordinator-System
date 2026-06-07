export const DAILY_TOKEN_LIMIT = 50000 // adjust as needed

function todayKey() {
  return new Date().toISOString().split('T')[0]
}

export function getTokensUsed(scope) {
  const key = `nexus_tokens_${scope}_${todayKey()}`
  return parseInt(localStorage.getItem(key) || '0', 10)
}

export function addTokensUsed(scope, count) {
  const key = `nexus_tokens_${scope}_${todayKey()}`
  const current = getTokensUsed(scope)
  localStorage.setItem(key, String(current + count))
}

export function getTokensRemaining(scope, limit = DAILY_TOKEN_LIMIT) {
  return Math.max(0, limit - getTokensUsed(scope))
}

export function isTokenBudgetExhausted(scope, limit = DAILY_TOKEN_LIMIT) {
  return getTokensUsed(scope) >= limit
}
