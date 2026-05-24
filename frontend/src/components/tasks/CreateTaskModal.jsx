import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'

export default function CreateTaskModal({ onClose, onSubmit }) {
  const { members: teamMembers, addTask } = useApp()
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [assignee, setAssignee] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState('medium')
  const [creating, setCreating] = useState(false)
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)

  const selectedMember = teamMembers.find(m => m.id === assignee)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      await addTask({
        title,
        description: desc,
        assigned_to: assignee,
        due_date: dueDate,
        priority
      })
      if (onSubmit) onSubmit({ title, desc, assignee, dueDate, priority })
      onClose()
    } catch (err) {
      console.error('Task creation failed:', err)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8 relative flex flex-col gap-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-[#131b2e]">Create New Task</h2>
          <button onClick={onClose} className="text-[#464555] hover:text-[#131b2e] transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-title">Task Title</label>
            <input className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" id="task-title" placeholder="e.g., Review Literature Drafts" type="text" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-desc">Description</label>
            <textarea className="w-full rounded-lg border border-[#c7c4d8] bg-white px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none" id="task-desc" placeholder="Enter task details..." rows={3} value={desc} onChange={e => setDesc(e.target.value)} />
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
            <button type="submit" disabled={creating || !title.trim()} className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3525cd] text-white py-3 px-4 text-sm font-semibold transition-all hover:bg-[#4f46e5] disabled:opacity-50 disabled:cursor-not-allowed">
              {creating ? (<><span className="material-symbols-outlined animate-spin text-xl">progress_activity</span> Creating...</>) : 'Create Task'}
            </button>
            <button type="button" onClick={onClose} className="text-center text-sm text-[#464555] hover:text-[#131b2e] underline transition-colors">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
