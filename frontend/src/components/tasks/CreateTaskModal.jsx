import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'

// Pure string formatting — zero AI, zero Gemini calls
// Returns the display paragraph shown in task cards / detail views
function formatTaskForDisplay({ title, description, expectedOutput, dependencies, technologies }) {
  const parts = []
  if (description) parts.push(description.trim())
  if (expectedOutput) parts.push(`**Expected output:** ${expectedOutput.trim()}`)
  if (dependencies) parts.push(`**Dependencies:** ${dependencies.trim()}`)
  if (technologies) parts.push(`**Tech / Tools:** ${technologies.trim()}`)
  return parts.join('\n\n')
}

// Returns the structured JSON object passed to AI agents as context
function formatTaskForAI({ title, description, expectedOutput, dependencies, technologies }) {
  const depList = dependencies
    ? dependencies.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : []
  const techList = technologies
    ? technologies.split(/[,;]+/).map(s => s.trim()).filter(Boolean)
    : []

  return {
    title: title || '',
    description: description || '',
    expectedOutput: expectedOutput || '',
    dependencies: depList,
    technologies: techList,
  }
}

export default function CreateTaskModal({ onClose, onSubmit, task }) {
  const { members: teamMembers, addTask, updateTask, activeProjectId } = useApp()
  const { user } = useApp()
  const isEditing = Boolean(task?.id)
  const [title, setTitle] = useState(task?.title || '')
  const [desc, setDesc] = useState(task?.description || task?.desc || '')
  const [assignee, setAssignee] = useState(task?.assigned_to || '')
  const [dueDate, setDueDate] = useState(task?.due_date || task?.due || '')
  const [priority, setPriority] = useState(task?.priority || 'medium')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)

  // Context fields for AI formatting (not shown to user after submission)
  const [expectedOutput, setExpectedOutput] = useState('')
  const [dependencies, setDependencies] = useState('')
  const [technologies, setTechnologies] = useState('')

  const selectedMember = teamMembers.find(m => m.id === assignee)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('Task title is required.')
      return
    }
    if (!isEditing && (!assignee || !dueDate)) {
      setError('Choose an assignee and due date before creating the task.')
      return
    }

    setSaving(true)
    setError('')
    try {
      // Format fields into display paragraph and AI context on submit (no Gemini)
      const displayDescription = isEditing
        ? desc  // when editing, keep description as-is
        : formatTaskForDisplay({ title: trimmedTitle, description: desc, expectedOutput, dependencies, technologies })

      const aiContext = isEditing
        ? undefined
        : formatTaskForAI({ title: trimmedTitle, description: desc, expectedOutput, dependencies, technologies })

      const payload = isEditing
        ? {
            title: trimmedTitle,
            description: desc,
            ...(assignee ? { assigned_to: assignee } : {}),
            ...(dueDate ? { due_date: dueDate } : {}),
            priority,
          }
        : {
            title: trimmedTitle,
            description: displayDescription,
            ai_context: aiContext,
            assigned_to: assignee,
            due_date: dueDate,
            priority,
          }

      if (isEditing) {
        await updateTask(task.id, payload)
      } else {
        await addTask(payload)
      }
      if (onSubmit) onSubmit({ title, desc, assignee, dueDate, priority })
      onClose()
    } catch (err) {
      console.error(`Task ${isEditing ? 'update' : 'creation'} failed:`, err)
      setError(err?.message || `Task ${isEditing ? 'update' : 'creation'} failed. Please try again.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl p-6 relative flex flex-col gap-4 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-[#131b2e]">{isEditing ? 'Edit Task' : 'Create New Task'}</h2>
          <button onClick={onClose} className="text-[#464555] hover:text-[#131b2e] transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-title">Task Title</label>
            <input className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" id="task-title" placeholder="e.g., Review Literature Drafts" type="text" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-desc">Description</label>
            <textarea
              className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
              id="task-desc"
              placeholder="What needs to be done?"
              rows={2}
              value={desc}
              onChange={e => setDesc(e.target.value)}
            />

            {/* Context fields — only shown when creating, hidden when editing */}
            {!isEditing && (
              <div className="flex flex-col gap-2 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#515f74]">Expected Output <span className="font-normal text-[#777587]">(optional)</span></label>
                  <input
                    type="text"
                    value={expectedOutput}
                    onChange={(e) => setExpectedOutput(e.target.value)}
                    placeholder="What does 'done' look like?"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#515f74]">Dependencies <span className="font-normal text-[#777587]">(optional)</span></label>
                  <input
                    type="text"
                    value={dependencies}
                    onChange={(e) => setDependencies(e.target.value)}
                    placeholder="What does this need before it can start?"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#515f74]">Tech / Tools <span className="font-normal text-[#777587]">(optional)</span></label>
                  <input
                    type="text"
                    value={technologies}
                    onChange={(e) => setTechnologies(e.target.value)}
                    placeholder="Languages, libraries, or services?"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                  />
                </div>

                <p className="text-xs text-[#777587] flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  These details are auto-formatted for AI context when you create the task.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]">Assign To</label>
            <div className="relative">
              <button type="button" onClick={() => setShowAssigneeDropdown(!showAssigneeDropdown)} className="w-full flex items-center justify-between rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] outline-none transition-colors">
                {selectedMember ? (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">{selectedMember.initials}</div>
                    <span>{selectedMember.name}</span>
                  </div>
                ) : (
                  <span className="text-[#777587]">Select a member</span>
                )}
                <span className="material-symbols-outlined text-[#464555]">arrow_drop_down</span>
              </button>
              {showAssigneeDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#c7c4d8] rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
                  {teamMembers.map(m => (
                    <button key={m.id} type="button" onClick={() => { setAssignee(m.id); setShowAssigneeDropdown(false) }} className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#f2f3ff] transition-colors text-left">
                      <div className="w-6 h-6 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">{m.initials}</div>
                      <span className="text-sm text-[#131b2e]">{m.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#464555]" htmlFor="task-due">Due Date</label>
              <input className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" id="task-due" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#464555]">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 mt-2">
            {error && (
              <p className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] px-3 py-2 text-sm font-medium text-[#93000a]">{error}</p>
            )}
            <button type="submit" disabled={saving || !title.trim() || (!isEditing && (!assignee || !dueDate))} className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3525cd] text-white py-3 px-4 text-sm font-semibold transition-all hover:bg-[#4f46e5] disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? (<><span className="material-symbols-outlined animate-spin text-xl">progress_activity</span> {isEditing ? 'Saving...' : 'Creating...'}</>) : (isEditing ? 'Save Changes' : 'Create Task')}
            </button>
            <button type="button" onClick={onClose} className="text-center text-sm text-[#464555] hover:text-[#131b2e] underline transition-colors">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}