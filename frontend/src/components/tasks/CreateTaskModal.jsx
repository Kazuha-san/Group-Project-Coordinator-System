import { useState, useEffect } from 'react'
import { useToast } from '../ui/ToastProvider.jsx'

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
  const { addToast } = useToast()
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
      if (projectId?.startsWith('demo')) {
        addToast('Task created', 'success')
        onSuccess?.()
        onClose()
        return
      }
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

      addToast('Task created', 'success')
      onSuccess()
      onClose()
    } catch (err) {
      setServerError(err.message || 'Failed to create task. Please try again.')
      addToast(err.message || 'Failed to create task', 'error')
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
      'w-full bg-surface-container-low border rounded-lg px-3 py-2.5 text-sm text-on-surface',
      'placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-150',
      errors[field]
        ? 'border-error focus:ring-error/20'
        : 'border-surface-container hover:border-outline',
    ].join(' ')

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Modal panel */}
      <div className="w-full max-w-md bg-surface-container-lowest border border-surface-container rounded-xl shadow-2xl animate-[fadeInScale_0.2s_ease]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Create New Task</h2>
            <p className="text-xs text-outline mt-0.5 font-medium">Fill in the details to assign a task</p>
          </div>
          <button
            type="button"
            id="close-modal-btn"
            onClick={onClose}
            className="text-outline hover:text-on-surface hover:bg-surface-container-low rounded-lg p-1.5 transition-all duration-150"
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
            <div className="bg-error-container border border-error/30 rounded-lg px-4 py-3 text-xs text-error font-medium">
              {serverError}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Title <span className="text-error">*</span>
            </label>
            <input
              id="task-title-input"
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g. Build the login page"
              className={inputClass('title')}
            />
            {errors.title && <p className="mt-1 text-xs text-error font-medium">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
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
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Assign To <span className="text-error">*</span>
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
              <p className="mt-1 text-xs text-error font-medium">{errors.assigned_to}</p>
            )}
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Due Date <span className="text-error">*</span>
            </label>
            <input
              id="task-due-date-input"
              type="date"
              value={form.due_date}
              onChange={(e) => handleChange('due_date', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className={inputClass('due_date') + ' [color-scheme:light]'}
            />
            {errors.due_date && <p className="mt-1 text-xs text-error font-medium">{errors.due_date}</p>}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 text-sm font-semibold text-outline hover:text-on-surface bg-surface-container-low hover:bg-surface-container border border-surface-container rounded-lg py-2.5 transition-all duration-150"
            >
              Cancel
            </button>
            <button
              id="create-task-submit-btn"
              type="submit"
              disabled={submitting}
              className="flex-1 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim disabled:opacity-60 rounded-lg py-2.5 transition-all duration-150 flex items-center justify-center gap-2 shadow-md"
            >
              {submitting ? 'Creating…' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
