const COMPLETED_STATUSES = new Set(['done', 'completed'])
const IN_REVIEW_STATUS = 'in_review'

export function normalizeTaskStatus(status) {
  if (typeof status !== 'string') return ''
  return status.trim().toLowerCase()
}

export function isTaskComplete(taskOrStatus) {
  if (!taskOrStatus) return false
  if (typeof taskOrStatus === 'string') return COMPLETED_STATUSES.has(normalizeTaskStatus(taskOrStatus))
  return Boolean(taskOrStatus.done) || COMPLETED_STATUSES.has(normalizeTaskStatus(taskOrStatus.status))
}

export function isTaskInReview(taskOrStatus) {
  if (!taskOrStatus) return false
  if (typeof taskOrStatus === 'string') return normalizeTaskStatus(taskOrStatus) === IN_REVIEW_STATUS
  return normalizeTaskStatus(taskOrStatus.status) === IN_REVIEW_STATUS
}

export function isTaskOverdue(task) {
  if (!task) return false
  if (isTaskComplete(task)) return false
  const dueDate = new Date(task.due_date || task.due)
  if (Number.isNaN(dueDate.getTime())) return false
  return dueDate < new Date()
}
