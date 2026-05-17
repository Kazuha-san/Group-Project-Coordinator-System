import { useEffect, useMemo, useState } from 'react'
import { conflicts } from '../../lib/api.js'
import { useConflictDetail } from '../../hooks/useConflictDetail.js'
import ConflictStatusBadge from './ConflictStatusBadge.jsx'

const ACTION_OPTIONS = [
  { value: 'task_reassigned', label: 'Reassign Task' },
  { value: 'deadline_extended', label: 'Extend Deadline' },
  { value: 'resolved', label: 'Mark Resolved' },
  { value: 'escalated', label: 'Escalate' },
  { value: 'flagged', label: 'Flag for Review' },
]

function formatTime(timestamp) {
  if (!timestamp) return 'just now'
  return new Date(timestamp).toLocaleString()
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="M10 1.75l1.78 4.97 4.97 1.78-4.97 1.78L10 15.28l-1.78-4.97-4.97-1.78 4.97-1.78L10 1.75z" fill="currentColor" />
    </svg>
  )
}

function Avatar({ user }) {
  if (user?.avatar_url) {
    return <img src={user.avatar_url} alt={user.name || 'User'} className="h-10 w-10 rounded-full border border-slate-200 object-cover" />
  }

  const letter = user?.name?.charAt(0)?.toUpperCase() || '?'
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-600">
      {letter}
    </div>
  )
}

function mapSuggestionToAction(action) {
  const normalized = String(action || '').toLowerCase()
  if (normalized.includes('reassign')) return 'task_reassigned'
  if (normalized.includes('deadline')) return 'deadline_extended'
  if (normalized.includes('resolve')) return 'resolved'
  if (normalized.includes('escal')) return 'escalated'
  return 'flagged'
}

export default function ConflictDetail({
  conflictId,
  currentUserId,
  isLeader,
  members = [],
  onClose,
  onUpdated,
}) {
  const { conflict, aiSuggestion, auditLog, messages, loading, error, refetch } = useConflictDetail(conflictId, currentUserId)
  const [actionType, setActionType] = useState('flagged')
  const [aiSuggestionUsed, setAiSuggestionUsed] = useState(false)
  const [note, setNote] = useState('')
  const [params, setParams] = useState({ task_id: '', new_assigned_to: '', due_date: '' })
  const [sendingAction, setSendingAction] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [sendingMessage, setSendingMessage] = useState(false)
  const [localError, setLocalError] = useState(null)

  useEffect(() => {
    setActionType('flagged')
    setAiSuggestionUsed(false)
    setNote('')
    setParams({ task_id: conflict?.task?.id || '', new_assigned_to: '', due_date: '' })
  }, [conflict?.id])

  const neutralSummary = aiSuggestion?.neutral_summary || ''
  const suggestions = aiSuggestion?.suggestions || []
  const conflictTask = conflict?.task || null
  const raiser = conflict?.raised_by_user
  const counterpart = conflict?.against_user || conflict?.task?.users
  const selectableMembers = useMemo(
    () => members.filter((member) => member.id !== currentUserId),
    [members, currentUserId]
  )

  async function handleSubmitAction(event) {
    event.preventDefault()
    if (!isLeader) return

    setLocalError(null)
    setSendingAction(true)
    try {
      await conflicts.action(conflictId, {
        action_type: actionType,
        leader_id: currentUserId,
        note: note.trim() || null,
        ai_suggestion_used: aiSuggestionUsed,
        params: {
          ...params,
          task_id: params.task_id || conflictTask?.id || null,
        },
      })
      await refetch()
      onUpdated?.()
    } catch (err) {
      setLocalError(err.message || 'Failed to submit action')
    } finally {
      setSendingAction(false)
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault()
    if (!messageText.trim()) return

    setSendingMessage(true)
    setLocalError(null)
    try {
      await conflicts.message(conflictId, {
        sender_id: currentUserId,
        message: messageText.trim(),
      })
      setMessageText('')
      await refetch()
    } catch (err) {
      setLocalError(err.message || 'Failed to send message')
    } finally {
      setSendingMessage(false)
    }
  }

  function applySuggestion(suggestion) {
    setActionType(mapSuggestionToAction(suggestion.action))
    setAiSuggestionUsed(true)
    if (conflictTask?.id) {
      setParams((current) => ({ ...current, task_id: conflictTask.id }))
    }
  }

  if (!conflictId) return null

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-5 w-56 rounded bg-slate-200" />
          <div className="h-4 w-3/4 rounded bg-slate-200" />
          <div className="grid gap-3 md:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-28 rounded-2xl bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
        {error}
      </div>
    )
  }

  if (!conflict) return null

  return (
    <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Conflict detail</p>
          <h3 className="mt-1 text-xl font-semibold text-slate-900">Leader workspace</h3>
          <p className="mt-1 text-sm text-slate-500">Review the report, act on it, and keep the record complete.</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
          >
            Back to list
          </button>
        )}
      </div>

      {localError && (
        <div className="mx-6 mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {localError}
        </div>
      )}

      <div className="space-y-6 p-6">
        <section className="grid gap-6 lg:grid-cols-[1.05fr,0.95fr]">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <ConflictStatusBadge status={conflict.status} />
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${conflict.severity === 'serious' ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-amber-100 text-amber-700 border border-amber-200'}`}>
                {conflict.severity === 'serious' ? 'Serious issue' : 'Minor concern'}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                {conflict.type === 'task_conflict' ? 'Task conflict' : 'Member conflict'}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <Avatar user={raiser} />
                <div>
                  <div className="font-medium text-slate-900">{raiser?.name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">Raised by</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Avatar user={counterpart} />
                <div>
                  <div className="font-medium text-slate-900">{counterpart?.name || 'N/A'}</div>
                  <div className="text-xs text-slate-500">{conflict.type === 'member_conflict' ? 'Against' : 'Task owner'}</div>
                </div>
              </div>

              {conflictTask && (
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Related task</div>
                  <div className="mt-1 font-medium text-slate-900">{conflictTask.title}</div>
                  {conflictTask.due_date && <div className="mt-1 text-xs text-slate-500">Due {conflictTask.due_date}</div>}
                </div>
              )}

              <blockquote className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm leading-6 text-slate-700">
                {conflict.description}
              </blockquote>

              <div className="text-xs text-slate-500">Raised {formatTime(conflict.created_at)}</div>
            </div>
          </div>

          <div className="rounded-3xl border border-indigo-100 bg-indigo-50 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700">
              <SparkleIcon />
              AI Suggested Resolutions
            </div>
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">AI-generated neutral summary - not a judgment</p>
            <p className="mt-3 italic text-slate-500">{neutralSummary || 'AI analysis is loading.'}</p>

            <div className="mt-5 space-y-3">
              {suggestions.length === 0 ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="animate-pulse rounded-2xl border border-indigo-100 bg-white/70 p-4">
                      <div className="h-4 w-2/5 rounded bg-indigo-100" />
                      <div className="mt-3 h-3 w-full rounded bg-indigo-100" />
                      <div className="mt-2 h-3 w-4/5 rounded bg-indigo-100" />
                    </div>
                  ))}
                </div>
              ) : (
                suggestions.slice(0, 3).map((suggestion, index) => (
                  <article key={`${suggestion.action}-${index}`} className="rounded-2xl border border-indigo-100 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{suggestion.action}</div>
                        <p className="mt-2 text-sm leading-6 text-slate-700">{suggestion.rationale}</p>
                        <p className="mt-2 text-xs text-slate-500">{suggestion.impact}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applySuggestion(suggestion)}
                        className="rounded-full bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                      >
                        Apply This
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {isLeader && (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-sm font-semibold text-slate-900">Leader Action Panel</h4>
            <p className="mt-1 text-sm text-slate-500">Choose a response, add a note, and record the decision.</p>

            <form onSubmit={handleSubmitAction} className="mt-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Action type</label>
                  <select
                    value={actionType}
                    onChange={(event) => setActionType(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                  >
                    {ACTION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Action note</label>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    placeholder="Add a note for the record (optional)"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
              </div>

              {(actionType === 'task_reassigned' || actionType === 'deadline_extended') && (
                <div className="grid gap-4 md:grid-cols-2">
                  {actionType === 'task_reassigned' && (
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Reassign task to</label>
                      <select
                        value={params.new_assigned_to}
                        onChange={(event) => setParams((current) => ({ ...current, new_assigned_to: event.target.value }))}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                      >
                        <option value="">Select a teammate</option>
                        {selectableMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {actionType === 'deadline_extended' && (
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">New due date</label>
                      <input
                        type="date"
                        value={params.due_date}
                        onChange={(event) => setParams((current) => ({ ...current, due_date: event.target.value }))}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                      />
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={aiSuggestionUsed}
                  onChange={(event) => setAiSuggestionUsed(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                AI suggestion was used in this decision
              </label>

              <button
                type="submit"
                disabled={sendingAction}
                className="rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sendingAction ? 'Submitting…' : 'Submit Action'}
              </button>
            </form>
          </section>
        )}

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-900">Audit Trail</h4>
          <p className="mt-1 text-sm text-slate-500">Every leader action is logged in chronological order.</p>

          <div className="relative mt-5 pl-6">
            <div className="absolute left-2 top-1 bottom-1 w-px bg-slate-200" />
            {auditLog.length > 0 ? auditLog.map((entry) => (
              <article key={entry.id} className="relative mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 last:mb-0">
                <span className="absolute -left-[18px] top-5 h-3 w-3 rounded-full border-2 border-white bg-indigo-500" />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{entry.action_taken}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      by {entry.action_by_user?.name || 'Unknown'} · {formatTime(entry.created_at)}
                    </div>
                  </div>
                  {entry.ai_suggestion_used && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">AI used</span>
                  )}
                </div>
                {entry.note && <p className="mt-3 text-sm text-slate-700">{entry.note}</p>}
              </article>
            )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                No actions logged yet.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Clarification Thread</h4>
              <p className="mt-1 text-sm text-slate-500">Private thread - visible only to you and {raiser?.name || 'the raiser'}</p>
            </div>
          </div>

          <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            {messages.length > 0 ? messages.map((message) => {
              const isMine = message.sender_id === currentUserId
              return (
                <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl border px-4 py-3 text-sm shadow-sm ${isMine ? 'border-indigo-200 bg-indigo-50 text-indigo-900' : 'border-slate-200 bg-white text-slate-700'}`}>
                    <div className="mb-1 text-xs font-medium text-slate-400">{message.sender?.name || 'Unknown'}</div>
                    <p className="whitespace-pre-wrap leading-6">{message.message}</p>
                    <div className="mt-2 text-[11px] text-slate-400">{formatTime(message.created_at)}</div>
                  </div>
                </div>
              )
            }) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                No clarification messages yet.
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="mt-4 flex items-end gap-3">
            <textarea
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              rows={2}
              placeholder="Write a private clarification message..."
              className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={sendingMessage}
              className="rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sendingMessage ? 'Sending…' : 'Send'}
            </button>
          </form>
        </section>
      </div>
    </section>
  )
}
