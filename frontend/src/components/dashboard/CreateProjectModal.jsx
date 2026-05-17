import { useState, useEffect } from 'react'
import { useToast } from '../ui/ToastProvider.jsx'

const GITHUB_REGEX = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(\/)?$/

/**
 * CreateProjectModal — form for creating a new project.
 *
 * Props:
 *   currentUserId — UUID of the logged-in user (becomes leader)
 *   onClose()     — close the modal
 *   onSuccess(project) — called with the newly created project
 */
export default function CreateProjectModal({ currentUserId, onClose, onSuccess }) {
  const { addToast } = useToast()
  const [form, setForm] = useState({
    name: '',
    description: '',
    github_repo_url: '',
    deadline: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)

  // Close on Escape
  useEffect(() => {
    const handle = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [onClose])

  function validate() {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Project name is required'
    if (!form.description.trim()) errs.description = 'Description is required'
    if (!form.github_repo_url.trim()) {
      errs.github_repo_url = 'GitHub repo URL is required'
    } else if (!GITHUB_REGEX.test(form.github_repo_url.trim())) {
      errs.github_repo_url = 'Must be a valid GitHub URL (e.g. https://github.com/owner/repo)'
    }
    if (!form.deadline) {
      errs.deadline = 'Deadline is required'
    } else if (new Date(form.deadline) <= new Date(new Date().toDateString())) {
      errs.deadline = 'Deadline must be a future date'
    }
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError(null)
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setSubmitting(true)
    try {
      if (import.meta.env.DEV || currentUserId?.startsWith?.('mock') || currentUserId === 'mock-dev-user-id') {
        addToast('Project created', 'success')
        onSuccess({ ...form, leader_id: currentUserId, id: `demo-project-${Date.now()}` })
        onClose()
        return
      }
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/projects/create`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, leader_id: currentUserId }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      addToast('Project created', 'success')
      onSuccess(data)
      onClose()
    } catch (err) {
      setServerError(err.message || 'Failed to create project. Please try again.')
      addToast(err.message || 'Failed to create project', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function set(field, value) {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined }))
  }

  const input = (field) =>
    [
      'w-full bg-surface-container-low border rounded-lg px-3 py-2.5 text-sm text-on-surface',
      'placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-150',
      errors[field]
        ? 'border-error focus:ring-error/20'
        : 'border-surface-container hover:border-outline',
    ].join(' ')

  const today = new Date().toISOString().split('T')[0]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg bg-surface-container-lowest border border-surface-container rounded-xl shadow-2xl animate-[fadeInScale_0.2s_ease]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Create New Project</h2>
            <p className="text-xs text-outline mt-0.5 font-medium">Set up your project and invite your team</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-outline hover:text-on-surface hover:bg-surface-container-low rounded-lg p-1.5 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {serverError && (
            <div className="bg-error-container border border-error/30 rounded-lg px-4 py-3 text-xs text-error font-medium">
              {serverError}
            </div>
          )}

          {/* Project Name */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Project Name <span className="text-error">*</span>
            </label>
            <input
              id="project-name-input"
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. AI Study Planner"
              className={input('name')}
            />
            {errors.name && <p className="mt-1 text-xs text-error font-medium">{errors.name}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Description <span className="text-error">*</span>
            </label>
            <textarea
              id="project-description-input"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Brief description of the project goals"
              rows={3}
              className={input('description') + ' resize-none'}
            />
            {errors.description && <p className="mt-1 text-xs text-error font-medium">{errors.description}</p>}
          </div>

          {/* GitHub Repo URL */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              GitHub Repository URL <span className="text-error">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12" />
                </svg>
              </span>
              <input
                id="project-github-input"
                type="url"
                value={form.github_repo_url}
                onChange={(e) => set('github_repo_url', e.target.value)}
                placeholder="https://github.com/your-org/repo-name"
                className={input('github_repo_url') + ' pl-9'}
              />
            </div>
            {errors.github_repo_url && <p className="mt-1 text-xs text-error font-medium">{errors.github_repo_url}</p>}
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Deadline <span className="text-error">*</span>
            </label>
            <input
              id="project-deadline-input"
              type="date"
              value={form.deadline}
              onChange={(e) => set('deadline', e.target.value)}
              min={today}
              className={input('deadline') + ' [color-scheme:light]'}
            />
            {errors.deadline && <p className="mt-1 text-xs text-error font-medium">{errors.deadline}</p>}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 text-sm font-semibold text-outline hover:text-on-surface bg-surface-container-low hover:bg-surface-container border border-surface-container rounded-lg py-2.5 transition-all"
            >
              Cancel
            </button>
            <button
              id="create-project-submit-btn"
              type="submit"
              disabled={submitting}
              className="flex-1 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim disabled:opacity-60 rounded-lg py-2.5 transition-all flex items-center justify-center gap-2 shadow-md"
            >
              {submitting ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
