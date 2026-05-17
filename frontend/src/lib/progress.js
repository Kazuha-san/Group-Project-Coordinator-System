const DAY_MS = 24 * 60 * 60 * 1000

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function toArray(value) {
  return Array.isArray(value) ? value : []
}

function isCompletedTask(task) {
  return task?.status === 'done' || task?.status === 'completed'
}

function unwrapSnapshot(githubSnapshot) {
  return githubSnapshot?.content || githubSnapshot || {}
}

function parseDeadline(deadline) {
  if (!deadline) return null

  const parsed = new Date(deadline)
  if (Number.isNaN(parsed.getTime())) return null

  return parsed
}

function matchesGithubUser(record, githubUsername) {
  if (!githubUsername) return false

  const login = record?.author?.login || record?.user?.login || record?.login
  const name = record?.author?.name || record?.user?.name || record?.name
  const candidate = `${login || ''} ${name || ''}`.toLowerCase()
  return candidate.includes(String(githubUsername).toLowerCase())
}

// Overall project completion — currently a simple done/total ratio.
// Later this will incorporate AI scores, bottleneck penalties, and deadline weighting.
export function calcProjectProgress(tasks) {
  const taskList = toArray(tasks)
  if (taskList.length === 0) return 0

  const completed = taskList.filter(isCompletedTask).length
  return Math.round((completed / taskList.length) * 100)
}

// Per-member task completion — currently counts completed tasks assigned to one user.
// Later this can weight task difficulty, blocker impact, and deadline proximity.
export function calcMemberTaskProgress(tasks, userId) {
  const taskList = toArray(tasks).filter((task) => task?.assigned_to === userId)
  const completed = taskList.filter(isCompletedTask).length
  const total = taskList.length
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

  return { completed, total, percentage }
}

// GitHub contribution score — currently uses commit count and merged PR count as raw stats.
// Later this will include issue closures, review activity, and AI-derived contribution quality.
export function calcMemberGithubScore(githubSnapshot, githubUsername) {
  const snapshot = unwrapSnapshot(githubSnapshot)
  const commits = toArray(snapshot.commits)
  const pullRequests = toArray(snapshot.pull_requests)
  const contributors = toArray(snapshot.contributors)

  const contributorMatch = contributors.find((contributor) => {
    const login = contributor?.login || contributor?.author?.login || contributor?.name || ''
    return String(login).toLowerCase() === String(githubUsername || '').toLowerCase()
  })

  const memberCommits = contributorMatch
    ? Number(contributorMatch.contributions || contributorMatch.commits || 0)
    : commits.filter((commit) => matchesGithubUser(commit, githubUsername)).length

  const totalCommits = contributors.length
    ? contributors.reduce((sum, contributor) => sum + Number(contributor.contributions || contributor.commits || 0), 0)
    : commits.length

  const prsMerged = pullRequests.filter((pullRequest) => {
    const merged = Boolean(pullRequest?.merged_at)
    const matchesUser = matchesGithubUser(pullRequest, githubUsername)
    return merged && matchesUser
  }).length

  const score = totalCommits > 0 ? Math.round((memberCommits / totalCommits) * 100) : 0

  return { commits: memberCommits, prs_merged: prsMerged, score: clamp(score, 0, 100) }
}

// Combined member score — currently an equal-weight average of task and GitHub scores.
// Later this will include weighted AI agent output, bottleneck penalties, and deadline risk.
export function calcMemberCombinedScore(taskProgress, githubScore) {
  const taskPercentage = Number(taskProgress?.percentage || 0)
  const githubPercentage = Number(githubScore?.score || 0)
  return Math.round((taskPercentage + githubPercentage) / 2)
}

// Deadline health — currently a simple countdown plus a linear expected-progress ramp.
// Later this will account for scope, AI estimates, blockers, and non-linear deadline pressure.
export function calcDeadlineHealth(deadline, projectProgress) {
  const deadlineDate = parseDeadline(deadline)
  if (!deadlineDate) {
    return { daysRemaining: 0, isAtRisk: false, expectedProgress: 0 }
  }

  const now = new Date()
  const daysRemaining = Math.ceil((deadlineDate.getTime() - now.getTime()) / DAY_MS)
  const expectedProgress = daysRemaining < 0
    ? 100
    : clamp(Math.round(((30 - daysRemaining) / 30) * 100), 0, 100)

  const isAtRisk = daysRemaining < 0 || (daysRemaining <= 7 && Number(projectProgress || 0) < expectedProgress)

  return {
    daysRemaining,
    isAtRisk,
    expectedProgress,
  }
}