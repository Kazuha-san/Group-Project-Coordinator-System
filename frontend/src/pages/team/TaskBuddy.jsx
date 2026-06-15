import { useCallback, useMemo, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { aiApi, parseApiError } from '@/services/api'

const TASK_TODOS_KEY = 'nexus_task_todos_v1'
const BUDDY_CACHE_KEY = 'nexus_buddy_cache_v1'
const CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

function daysUntil(value) {
  if (!value) return null
  const due = new Date(value)
  if (Number.isNaN(due.getTime())) return null
  return Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24))
}

function readCache(projectId, userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(BUDDY_CACHE_KEY) || '{}')
    const entry = raw[`${projectId}:${userId}`]
    if (!entry) return null
    if (Date.now() - entry.ts > CACHE_TTL_MS) return null
    return entry.message
  } catch (_) { return null }
}

function writeCache(projectId, userId, message) {
  try {
    const raw = JSON.parse(localStorage.getItem(BUDDY_CACHE_KEY) || '{}')
    raw[`${projectId}:${userId}`] = { message, ts: Date.now() }
    localStorage.setItem(BUDDY_CACHE_KEY, JSON.stringify(raw))
  } catch (_) {}
}

export default function TaskBuddy({ projectId, userId }) {
  const { kanbanColumns, user, fetchTokenUsage } = useApp()

  const taskTodoMap = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(TASK_TODOS_KEY) || '{}') }
    catch (_) { return {} }
  }, [])

  const assignedTasksWithStats = useMemo(() => {
    return kanbanColumns
      .flatMap(col => col.tasks.map(task => ({ ...task, columnLabel: col.label })))
      .filter(task => task.assigned_to === user?.id)
      .map(task => {
        const todos = taskTodoMap[task.id] || []
        const done = todos.filter(i => i.done).length
        return { ...task, checklistDone: done, checklistTotal: todos.length }
      })
  }, [kanbanColumns, user?.id, taskTodoMap])

  const cached = useMemo(() => readCache(projectId, userId), [projectId, userId])
  const [message, setMessage] = useState(cached || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(true)

  const generate = useCallback(async () => {
    if (!projectId || !userId || loading) return
    const previousMessage = message
    setLoading(true)
    setError('')

    try {
      const focusText = assignedTasksWithStats
        .filter(t => !t.done)
        .map(t => {
          const days = daysUntil(t.due_date)
          const urgency = days === null ? '' : days < 0 ? ' (OVERDUE)' : days === 0 ? ' (due today)' : days <= 2 ? ` (due in ${days}d)` : ''
          return `"${t.title}": ${t.checklistDone}/${t.checklistTotal} checklist done, ${t.progress || 0}% progress, due ${t.due_date ? new Date(t.due_date).toLocaleDateString() : 'no date'}${urgency}`
        }).join('\n')

      const response = await aiApi.streamSteps(projectId, userId, {
        mode: 'buddy_checkin',
        focus: focusText,
      })

      if (!response.ok) {
        const errorText = await parseApiError(response)
        throw new Error(errorText)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body from AI service.')

      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })
        setMessage(accumulated)
      }

      const final = accumulated.trim()
      const fallbackText = 'Check your top open task, pick one concrete next step, and commit progress today.'
      if (final === fallbackText) {
        throw new Error('AI check-in service returned a fallback response. Please try again in a moment.')
      }

      setMessage(final)
      writeCache(projectId, userId, final)
      
      // Refresh token usage after AI call
      fetchTokenUsage(projectId).catch(() => {})
    } catch (err) {
      setError(err.message || 'Could not generate a check-in right now.')
      setMessage(previousMessage)
    } finally {
      setLoading(false)
    }
  }, [projectId, userId, loading, assignedTasksWithStats, message])

  if (assignedTasksWithStats.length === 0) return null

  return (
    <div className="mb-8 bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden">
      <div
        className="flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-[#f4f3ff] to-[#eef1ff] border-b border-[#dae2fd] cursor-pointer select-none"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[22px] text-[#3525cd]">account_circle</span>
          <div>
            <h3 className="text-base font-semibold text-[#131b2e]">Task Buddy</h3>
            <p className="text-xs text-[#515f74]">Your personal progress coach</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={e => { e.stopPropagation(); generate() }}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#3525cd] text-white text-sm font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{loading ? 'Checking in…' : message ? 'Check in again' : 'Check in'}</span>
          </button>
          <span className="material-symbols-outlined text-[20px] text-[#777587]">
            {open ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
          </span>
        </div>
      </div>

      {open && (
        <div className="p-6">
          {error && (
            <div className="rounded-xl border border-[#ffdad6] bg-[#fff1f0] p-4 text-sm text-[#93000a] mb-4">{error}</div>
          )}

          {loading && !message && (
            <div className="flex items-center gap-3 rounded-xl border border-[#dae2fd] bg-[#f2f3ff] p-4 text-sm text-[#515f74]">
              <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
              Your coach is looking at your tasks…
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-[#dae2fd] bg-[#f9f9ff] p-4 text-sm text-[#131b2e] leading-7 whitespace-pre-wrap">
              {message}
            </div>
          )}

          {!message && !loading && !error && (
            <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-white p-6 text-center">
              <span className="material-symbols-outlined text-[32px] text-[#c7c4d8] block mb-2">waving_hand</span>
              <p className="text-sm text-[#515f74]">Hit "Check in" and your coach will look at your tasks and tell you exactly what to focus on.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}