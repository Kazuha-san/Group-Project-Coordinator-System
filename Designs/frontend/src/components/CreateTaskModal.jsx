import { useState } from 'react'

export default function CreateTaskModal({ onClose }) {
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [creating, setCreating] = useState(false)

  const handleSubmit = e => {
    e.preventDefault()
    setCreating(true)
    setTimeout(() => { setCreating(false); onClose() }, 1500)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8 relative flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-[#131b2e]">Create New Task</h2>
          <button onClick={onClose} className="text-[#464555] hover:text-[#131b2e] transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-title">Task Title</label>
            <input className="w-full rounded border border-[#c7c4d8] bg-white px-4 py-2 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" id="task-title" placeholder="e.g., Review Literature Drafts" type="text" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-desc">Description</label>
            <textarea className="w-full rounded border border-[#c7c4d8] bg-white px-4 py-2 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none" id="task-desc" placeholder="Enter task details..." rows={3} value={desc} onChange={e => setDesc(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]">Assign To</label>
            <button type="button" className="w-full flex items-center justify-between rounded border border-[#c7c4d8] bg-white px-4 py-2 text-base text-[#131b2e] focus:border-[#3525cd] outline-none transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">SJ</div>
                <span>Sarah Jenkins</span>
              </div>
              <span className="material-symbols-outlined text-[#464555]">arrow_drop_down</span>
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#464555]" htmlFor="task-due">Due Date</label>
            <input className="w-full rounded border border-[#c7c4d8] bg-white px-4 py-2 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors" id="task-due" type="date" />
          </div>
          <div className="flex flex-col gap-4 mt-2">
            <button type="submit" disabled={creating} className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3525cd] text-white py-3 px-4 text-sm font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed">
              {creating ? (<><span className="material-symbols-outlined animate-spin text-xl">progress_activity</span> Creating...</>) : 'Create Task'}
            </button>
            <button type="button" onClick={onClose} className="text-center text-sm text-[#464555] hover:text-[#131b2e] underline transition-colors">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
