import { useState, useEffect, useRef } from 'react'
import { useApp } from '@/contexts/AppContext'
import { workspaceApi } from '@/services/api'

// Pure string formatting — zero AI, zero Gemini calls
// Returns the display paragraph shown in task cards / detail views
function formatTaskForDisplay({ title, description, expectedOutput, dependencies }) {
  const parts = []
  if (description) parts.push(description.trim())
  if (expectedOutput) parts.push(`**Expected output:** ${expectedOutput.trim()}`)
  if (dependencies) parts.push(`**Prerequisites:** ${dependencies.trim()}`)
  return parts.join('\n\n')
}

// Returns the structured JSON object passed to AI agents as context
function formatTaskForAI({ title, description, expectedOutput, dependencies, tags }) {
  const depList = dependencies
    ? dependencies.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : []

  return {
    title: title || '',
    description: description || '',
    expectedOutput: expectedOutput || '',
    prerequisites: depList.length > 0 ? depList : undefined,
    tags: tags || [],
  }
}

export default function CreateTaskModal({ onClose, onSubmit, task }) {
  const { members: teamMembers, addTask, updateTask, activeProjectId, getProjectById, user } = useApp()
  const isEditing = Boolean(task?.id)

  const [title, setTitle] = useState(task?.title || '')
  const [desc, setDesc] = useState(task?.description || task?.desc || '')
  const [assignee, setAssignee] = useState(task?.assigned_to || '')
  const [dueDate, setDueDate] = useState(task?.due_date || task?.due || '')
  const [priority, setPriority] = useState(task?.priority || 'medium')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)

  // Tags
  const [selectedTags, setSelectedTags] = useState(task?.tags || [])
  const [availableTags, setAvailableTags] = useState({})

  // AI context (available when creating or editing)
  const [expectedOutput, setExpectedOutput] = useState(task?.ai_context?.expectedOutput || '')
  const [prerequisites, setPrerequisites] = useState(task?.ai_context?.prerequisites || task?.ai_context?.dependencies || '')
  const [aiExpanded, setAiExpanded] = useState(false)

  const selectedMember = teamMembers.find(m => m.id === assignee)

  // Click-outside handler for assignee dropdown
  const assigneeRef = useRef(null)
  useEffect(() => {
    function onDocMouseDown(e) {
      if (!assigneeRef.current) return
      if (!assigneeRef.current.contains(e.target)) {
        setShowAssigneeDropdown(false)
      }
    }
    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [])

  // Load available tags based on project type
  useEffect(() => {
    let mounted = true
    async function loadTags() {
      try {
        const project = getProjectById(activeProjectId)
        const projectType = project?.project_type || project?.projectType || 'software'
        const res = await workspaceApi.getTags(projectType)
        if (!mounted) return
        setAvailableTags(res?.tags || {})
      } catch (err) {
        console.error('Failed to load workspace tags:', err)
      }
    }
    if (activeProjectId) loadTags()
    return () => { mounted = false }
  }, [activeProjectId, getProjectById])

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
      const displayDescription = isEditing
        ? desc
        : formatTaskForDisplay({ title: trimmedTitle, description: desc, expectedOutput, dependencies })

      const aiContext = isEditing
        ? (task?.ai_context || undefined)
        : formatTaskForAI({ title: trimmedTitle, description: desc, expectedOutput, dependencies: prerequisites, tags: selectedTags })

      const payload = isEditing
        ? {
            title: trimmedTitle,
            description: desc,
            ...(assignee ? { assigned_to: assignee } : {}),
            ...(dueDate ? { due_date: dueDate } : {}),
            priority,
            tags: selectedTags,
            ...(aiContext ? { ai_context: aiContext } : {}),
          }
        : {
            title: trimmedTitle,
            description: displayDescription,
            ai_context: aiContext,
            assigned_to: assignee,
            due_date: dueDate,
            priority,
            tags: selectedTags,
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
            <input id="task-title" className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" placeholder="e.g., Review Literature Drafts" type="text" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-desc">Description</label>
            <textarea id="task-desc" className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none" placeholder="What needs to be done?" rows={3} value={desc} onChange={e => setDesc(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2" ref={assigneeRef}>
              <label className="text-sm font-medium text-[#464555]">Assign To</label>
              <div className="relative">
                <button type="button" onClick={() => setShowAssigneeDropdown(prev => !prev)} className="w-full flex items-center justify-between rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] outline-none transition-colors">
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

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#464555]" htmlFor="task-due">Due Date</label>
              <input id="task-due" className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#464555]">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#464555]">Tags <span className="text-xs font-normal text-[#777587]">(optional)</span></label>
              <div className="flex flex-wrap gap-2">
                {Object.keys(availableTags).length === 0 ? (
                  <p className="text-xs text-[#777587]">No tags available for this project type.</p>
                ) : (
                  Object.keys(availableTags).map(tagKey => {
                    const display = tagKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                    const selected = selectedTags.includes(tagKey)
                    return (
                      <button key={tagKey} type="button" onClick={() => setSelectedTags(prev => selected ? prev.filter(t => t !== tagKey) : [...prev, tagKey])} className={`px-3 py-1 rounded-full text-sm transition-colors ${selected ? 'bg-[#3525cd] text-white' : 'bg-white border border-[#c7c4d8] text-[#464555]'}`}>
                        {display}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-2">
            <button type="button" onClick={() => setAiExpanded(prev => !prev)} className="text-sm text-[#3525cd] flex items-center gap-2">
              <span className={`material-symbols-outlined transition-transform ${aiExpanded ? 'rotate-180' : ''}`}>expand_more</span>
              Add more context for AI (optional)
            </button>
            {aiExpanded && (
              <div className="mt-3 border border-[#e9e7f6] bg-[#faf8ff] rounded-lg p-3">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-[#515f74]">Expected Output <span className="font-normal text-[#777587]">(optional)</span></label>
                  <input type="text" value={expectedOutput} onChange={e => setExpectedOutput(e.target.value)} placeholder="What does 'done' look like?" className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" />
                </div>

                <div className="flex flex-col gap-2 mt-3">
                  <label className="text-xs font-medium text-[#515f74]">Prerequisites <span className="font-normal text-[#777587]">(optional)</span></label>
                  <input type="text" value={prerequisites} onChange={e => setPrerequisites(e.target.value)} placeholder="What must be done first?" className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" />
                </div>
              </div>
            )}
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
