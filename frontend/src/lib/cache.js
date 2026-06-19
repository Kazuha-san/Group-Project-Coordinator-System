const DEFAULT_TTL = 60 * 60 * 1000 // 1 hour default

export function getCache(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const { data, ts, ttl } = JSON.parse(raw)
    if (ttl !== null && Date.now() - ts > (ttl ?? DEFAULT_TTL)) {
      localStorage.removeItem(key)
      return null
    }
    return data
  } catch {
    try {
      // provide a small hint for debugging parse errors or access issues
      const err = new Error('getCache parse/localStorage error')
      console.warn('[cache] getCache failed for key:', key, err)
    } catch (e) {}
    return null
  }
}

export function setCache(key, data, ttl = DEFAULT_TTL) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, ts: Date.now(), ttl }))
  } catch (err) {
    try {
      if (err?.name === 'QuotaExceededError' || err?.code === 22) {
        console.warn('[cache] localStorage quota exceeded, attempting eviction:', key)
        // Evict some of the oldest `nexus_` keys to free space and retry
        try {
          const keys = Object.keys(localStorage)
            .filter(k => k && k.startsWith('nexus_'))
            .map(k => {
              try {
                const parsed = JSON.parse(localStorage.getItem(k))
                return { k, ts: parsed?.ts || 0 }
              } catch (e) {
                return { k, ts: 0 }
              }
            })
            .sort((a, b) => a.ts - b.ts)

          const evictCount = Math.min(10, keys.length)
          for (let i = 0; i < evictCount; i++) {
            try { localStorage.removeItem(keys[i].k) } catch (e) {}
          }
        } catch (e) {
          /* ignore eviction errors */
        }

        // Try once more
        try {
          localStorage.setItem(key, JSON.stringify({ data, ts: Date.now(), ttl }))
          return
        } catch (e) {
          console.warn('[cache] write still failing after eviction for key:', key)
        }
      } else {
        console.warn('[cache] setCache failed for key:', key, err)
      }
    } catch (e) {
      // swallow finally — we don't want cache failures to break the app
    }
  }
}

export function invalidateCache(...keys) {
  keys.forEach(k => localStorage.removeItem(k))
}

export function invalidateProjectCache(projectId, userId) {
  if (!projectId) return
  const keys = [
    `nexus_tasks_${projectId}`,
    `nexus_members_${projectId}`,
    `nexus_conflicts_${projectId}`,
    `nexus_dashboard_${projectId}`,
    `nexus_member_progress_${projectId}`,
    `nexus_bottlenecks_${projectId}`,
    `nexus_summary_leader_${projectId}`,
    `nexus_summary_member_${projectId}`,
    `nexus_deadline_${projectId}`,
    `nexus_github_${projectId}`,
    `nexus_drive_${projectId}`,
    `nexus_broadcasts_${projectId}`,
    `nexus_chat_history_${projectId}`,
    `nexus_ai_report_${projectId}`,
    `nexus_insights_bundle_${projectId}`,
  ]
  if (userId) {
    keys.push(`nexus_projects_${userId}`)
  }
  invalidateCache(...keys)
}

export function invalidateCachePrefix(prefix) {
  Object.keys(localStorage)
    .filter(k => k.startsWith(prefix))
    .forEach(k => localStorage.removeItem(k))
}
