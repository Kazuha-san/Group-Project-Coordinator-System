import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase.js'
import api from '../../lib/api.js'

/**
 * CreateTaskModal — modal form for creating a new task.
 *
 * Props:
 *   projectId   — UUID of the current project
 *   members     — array of { id, name, avatar_url } (project members)
 *   onClose()   — close the modal
 *   onSuccess() — called after successful creation (triggers refetch)
 */
export default function CreateTaskModal({ projectId, members, onClose, onSuccess }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    due_date: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)

  // Close on Escape key
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function validate() {
    const errs = {}
    if (!form.title.trim()) errs.title = 'Title is required'
    if (!form.assigned_to) errs.assigned_to = 'Assignee is required'
    if (!form.due_date) errs.due_date = 'Due date is required'
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError(null)

    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/tasks/create`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: projectId,
            assigned_to: form.assigned_to,
            title: form.title.trim(),
            description: form.description.trim(),
            due_date: form.due_date,
          }),
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.detail || `Server error: ${response.status}`)
      }

      onSuccess()
      onClose()
    } catch (err) {
      setServerError(err.message || 'Failed to create task. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const inputClass = (field) =>
    [
      'w-full bg-slate-800 border rounded-lg px-3 py-2.5 text-sm text-slate-200',
      'placeholder:text-slate-600 focus:outline-none focus:ring-2 transition-all duration-150',
      errors[field]
        ? 'border-red-500/60 focus:ring-red-500/30'
        : 'border-slate-700/60 focus:ring-indigo-500/40 focus:border-indigo-500/50 hover:border-slate-600',
    ].join(' ')

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Modal panel */}
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/60 animate-[fadeInScale_0.2s_ease]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Create New Task</h2>
            <p className="text-xs text-slate-500 mt-0.5">Fill in the details to assign a task</p>
          </div>
          <button
            type="button"
            id="close-modal-btn"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg p-1.5 transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Server error */}
          {serverError && (
            <div className="bg-red-950/60 border border-red-500/30 rounded-lg px-4 py-3 text-xs text-red-400">
              {serverError}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              id="task-title-input"
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g. Build the login page"
              className={inputClass('title')}
            />
            {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Description
            </label>
            <textarea
              id="task-description-input"
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Optional — add context or acceptance criteria"
              rows={3}
              className={inputClass('description') + ' resize-none'}
            />
          </div>

          {/* Assign To */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Assign To <span className="text-red-400">*</span>
            </label>
            <select
              id="task-assignee-select"
              value={form.assigned_to}
              onChange={(e) => handleChange('assigned_to', e.target.value)}
              className={inputClass('assigned_to') + ' cursor-pointer'}
            >
              <option value="">Select a member…</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {errors.assigned_to && (
              <p className="mt-1 text-xs text-red-400">{errors.assigned_to}</p>
            )}
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Due Date <span className="text-red-400">*</span>
            </label>
            <input
              id="task-due-date-input"
              type="date"
              value={form.due_date}
              onChange={(e) => handleChange('due_date', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className={inputClass('due_date') + ' [color-scheme:dark]'}
            />
            {errors.due_date && <p className="mt-1 text-xs text-red-400">{errors.due_date}</p>}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 text-sm font-medium text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 hover:border-slate-600 rounded-lg py-2.5 transition-all duration-150"
            >
              Cancel
            </button>
            <button
              id="create-task-submit-btn"
              type="submit"
              disabled={submitting}
              className="flex-1 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-60 rounded-lg py-2.5 transition-all duration-150 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating…
                </>
              ) : (
                'Create Task'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
