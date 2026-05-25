import { useState, useRef } from 'react'
import { useApp } from '@/contexts/AppContext'
import CreateTaskModal from '@/components/tasks/CreateTaskModal'

export default function TaskManagement() {
  const { kanbanColumns: columns, moveTask } = useApp()
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const dragItem = useRef(null)
  const dragOverColumn = useRef(null)

  /* TODO: BACKEND INTEGRATION - GET /api/projects/:projectId/tasks */
  /* TODO: BACKEND INTEGRATION - PATCH /api/tasks/:taskId/status on drag-drop */

  const handleDragStart = (e, taskId, sourceColumnId) => {
    dragItem.current = { taskId, sourceColumnId }
    e.dataTransfer.effectAllowed = 'move'
    e.target.classList.add('dragging')
  }

  const handleDragEnd = (e) => {
    e.target.classList.remove('dragging')
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDragEnter = (e, columnId) => {
    dragOverColumn.current = columnId
    e.currentTarget.classList.add('drop-highlight')
  }

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drop-highlight')
  }

  const handleDrop = (e, targetColumnId) => {
    e.currentTarget.classList.remove('drop-highlight')
    if (!dragItem.current) return

    const { taskId, sourceColumnId } = dragItem.current
    if (sourceColumnId === targetColumnId) return

    moveTask(taskId, sourceColumnId, targetColumnId)

    dragItem.current = null
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    const now = new Date()
    if (d < now) return 'Overdue'
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="px-8 py-5 border-b border-[#c7c4d8] bg-[#faf8ff] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#131b2e]">Task Management</h1>
          <p className="text-sm text-[#464555]">Drag tasks between columns to update status</p>
        </div>
        <button onClick={() => setShowCreateTask(true)} className="bg-[#3525cd] hover:bg-[#4f46e5] text-white px-6 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap">
          <span className="material-symbols-outlined text-xl">add_task</span>
          Create Task
        </button>
      </div>

      {/* Filter Bar */}
      <div className="px-8 py-3 border-b border-[#c7c4d8] bg-[#faf8ff] flex flex-wrap items-center gap-4">
        <button className="flex items-center gap-2 px-3 py-1.5 border border-[#c7c4d8] rounded bg-[#faf8ff] hover:bg-[#f2f3ff] text-sm font-medium text-[#131b2e] transition-colors">
          <span className="material-symbols-outlined text-lg text-[#777587]">group</span>
          All Members
          <span className="material-symbols-outlined text-lg text-[#777587]">arrow_drop_down</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#777587] uppercase tracking-wider mr-1">Status:</span>
          <button onClick={() => setFilterStatus('all')} className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${filterStatus === 'all' ? 'bg-[#4f46e5] text-white' : 'border border-[#c7c4d8] text-[#464555] hover:bg-[#f2f3ff]'}`}>All</button>
          <button onClick={() => setFilterStatus('active')} className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${filterStatus === 'active' ? 'bg-[#4f46e5] text-white' : 'border border-[#c7c4d8] text-[#464555] hover:bg-[#f2f3ff]'}`}>Active</button>
        </div>
        <button className="flex items-center gap-2 px-3 py-1.5 border border-[#c7c4d8] rounded bg-[#faf8ff] hover:bg-[#f2f3ff] text-sm font-medium text-[#131b2e] transition-colors ml-auto">
          <span className="material-symbols-outlined text-lg text-[#777587]">calendar_today</span>
          Due Date
          <span className="material-symbols-outlined text-lg text-[#777587]">arrow_drop_down</span>
        </button>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-8 bg-[#f2f3ff]">
        <div className="flex gap-6 h-full min-w-max pb-4">
          {columns.map(col => (
            <div
              key={col.id}
              className="w-[340px] flex flex-col bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] h-full max-h-full transition-colors"
              onDragOver={handleDragOver}
              onDragEnter={(e) => handleDragEnter(e, col.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              {/* Column Header */}
              <div className="p-4 border-b border-[#c7c4d8] flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-[#131b2e]">{col.title}</h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#dae2fd] text-[#464555]">{col.tasks.length}</span>
                </div>
                <button className="text-[#777587] hover:text-[#131b2e] transition-colors">
                  <span className="material-symbols-outlined">more_horiz</span>
                </button>
              </div>

              {/* Cards */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {col.tasks.map(card => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, card.id, col.id)}
                    onDragEnd={handleDragEnd}
                    className={`bg-white border rounded-lg shadow-sm p-4 hover:shadow-md transition-all cursor-grab active:cursor-grabbing
                      ${card.overdue ? 'border-[#3525cd] border-2 -rotate-1 drag-shadow' : 'border-[#c7c4d8]'}
                      ${card.done ? 'opacity-70' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${card.tagColor}`}>{card.tag}</span>
                      {card.hasConflict && (
                        <button className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded transition-colors" title="Raise Conflict">
                          <span className="material-symbols-outlined text-base">warning</span>
                        </button>
                      )}
                    </div>
                    <h4 className={`text-sm font-medium text-[#131b2e] mb-3 ${card.done ? 'line-through text-[#777587]' : ''}`}>{card.title}</h4>
                    <div className="flex justify-between items-center">
                      <div className={`flex items-center gap-1.5 ${card.overdue ? 'text-[#ba1a1a]' : 'text-[#777587]'}`}>
                        <span className="material-symbols-outlined text-base">{card.done ? 'check_circle' : 'calendar_today'}</span>
                        <span className="text-xs font-bold">{formatDate(card.due)}</span>
                      </div>
                      <div className="h-6 w-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-[10px] font-bold border border-white">
                        {card.assignee}
                      </div>
                    </div>
                  </div>
                ))}
                {col.tasks.length === 0 && (
                  <div className="text-center py-8 text-sm text-[#777587]">Drop tasks here</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showCreateTask && <CreateTaskModal onClose={() => setShowCreateTask(false)} />}
    </div>
  )
}
