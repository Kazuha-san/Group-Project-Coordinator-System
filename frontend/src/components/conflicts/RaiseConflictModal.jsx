import { useEffect, useMemo, useState } from 'react'
import { conflicts } from '../../lib/api.js'
import { useToast } from '../ui/ToastProvider.jsx'

const DEFAULT_FORM = {
  type: 'task_conflict',
  against: '',
  task_id: '',
  severity: 'minor',
  description: '',
}

function getCharacterCount(value) {
  return `${value.length}/500`
}

export default function RaiseConflictModal({
  projectId,
  currentUserId,
  members = [],
  tasks = [],
  initialTask = null,
  initialAgainst = null,
  onClose,
  onSuccess,
}) {
  const { addToast } = useToast()
  const [form, setForm] = useState(DEFAULT_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    const nextForm = { ...DEFAULT_FORM }
    if (initialTask?.id) {
      nextForm.type = 'task_conflict'
      nextForm.task_id = initialTask.id
    }
    if (initialAgainst?.id) {
      nextForm.type = 'member_conflict'
      nextForm.against = initialAgainst.id
    }
    setForm(nextForm)
  }, [initialTask, initialAgainst])

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const filteredTasks = useMemo(
    () => (tasks || []).filter((task) => task && (!currentUserId || task.assigned_to === currentUserId || task.assigned_to)),
    [tasks, currentUserId]
  )

  const teammateOptions = (members || []).filter((member) => member && member.id !== currentUserId)

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)

    if (!form.description.trim() || form.description.trim().length < 20) {
      setError('Please describe the conflict in at least 20 characters.')
      return
    }

    if (form.type === 'task_conflict' && !form.task_id) {
      setError('Select the task that this conflict is about.')
      return
    }

    if (form.type === 'member_conflict' && !form.against) {
      setError('Select the teammate involved in this conflict.')
      return
    }

    setSubmitting(true)
    try {
      if (projectId?.startsWith('demo')) {
        setSuccessMessage('Your report has been submitted. Your leader will review it shortly.')
        addToast('Conflict report submitted', 'success')
        onSuccess?.()
        window.setTimeout(() => {
          onClose()
        }, 900)
        return
      }
      const payload = {
        project_id: projectId,
        raised_by: currentUserId,
        type: form.type,
        against: form.type === 'member_conflict' ? form.against : null,
        task_id: form.type === 'task_conflict' ? form.task_id : null,
        description: form.description.trim(),
        severity: form.severity,
      }

      await conflicts.raise(payload)
      setSuccessMessage('Your report has been submitted. Your leader will review it shortly.')
      addToast('Conflict report submitted', 'success')
      onSuccess?.()
      window.setTimeout(() => {
        onClose()
      }, 900)
    } catch (err) {
      setError(err.message || 'Failed to submit conflict report')
      addToast(err.message || 'Failed to submit conflict report', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const descriptionCount = getCharacterCount(form.description)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Conflict report</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">Submit a structured conflict report</h2>
            <p className="mt-1 text-sm text-slate-500">This will be reviewed by your project leader only.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 p-2 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {successMessage}
            </div>
          )}

          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">What kind of conflict are you reporting?</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${form.type === 'task_conflict' ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input
                  type="radio"
                  className="sr-only"
                  checked={form.type === 'task_conflict'}
                  onChange={() => updateField('type', 'task_conflict')}
                />
                <div className="text-sm font-semibold text-slate-900">I can&apos;t complete my assigned task</div>
                <div className="mt-1 text-xs text-slate-500">Use this when the issue is tied to a task or deadline.</div>
              </label>
              <label className={`cursor-pointer rounded-2xl border p-4 transition-colors ${form.type === 'member_conflict' ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input
                  type="radio"
                  className="sr-only"
                  checked={form.type === 'member_conflict'}
                  onChange={() => updateField('type', 'member_conflict')}
                />
                <div className="text-sm font-semibold text-slate-900">I have an issue with a teammate</div>
                <div className="mt-1 text-xs text-slate-500">Use this when the issue is between team members.</div>
              </label>
            </div>
          </div>

          {form.type === 'task_conflict' ? (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-800">Related task</label>
              <select
                value={form.task_id}
                onChange={(event) => updateField('task_id', event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              >
                <option value="">Select a task</option>
                {filteredTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-800">Teammate involved</label>
              <select
                value={form.against}
                onChange={(event) => updateField('against', event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              >
                <option value="">Select a teammate</option>
                {teammateOptions.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">Severity</p>
            <div className="flex gap-3">
              <label className={`flex-1 cursor-pointer rounded-2xl border p-4 transition-colors ${form.severity === 'minor' ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input
                  type="radio"
                  className="sr-only"
                  checked={form.severity === 'minor'}
                  onChange={() => updateField('severity', 'minor')}
                />
                <div className="text-sm font-semibold text-slate-900">Minor concern</div>
                <div className="mt-1 text-xs text-slate-500">Important, but not urgent.</div>
              </label>
              <label className={`flex-1 cursor-pointer rounded-2xl border p-4 transition-colors ${form.severity === 'serious' ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input
                  type="radio"
                  className="sr-only"
                  checked={form.severity === 'serious'}
                  onChange={() => updateField('severity', 'serious')}
                />
                <div className="text-sm font-semibold text-slate-900">Serious issue</div>
                <div className="mt-1 text-xs text-slate-500">Needs prompt leader attention.</div>
              </label>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label className="text-sm font-medium text-slate-800">Describe what happened objectively</label>
              <span className="text-xs text-slate-400">{descriptionCount}</span>
            </div>
            <textarea
              value={form.description}
              onChange={(event) => updateField('description', event.target.value.slice(0, 500))}
              rows={5}
              maxLength={500}
              placeholder="Keep it factual, specific, and calm."
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Conflict Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
