import { useCallback, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import CreateTaskModal from '@/components/tasks/CreateTaskModal'
import { aiApi, taskApi } from '@/services/api'

export default function TaskManagement() {
  const { kanbanColumns: columns, moveTask, members } = useApp()
  const { projectId } = useParams()
  const { showToast } = useToast()
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [viewingTask, setViewingTask] = useState(null)
  const [taskSummaries, setTaskSummaries] = useState([])
  const [loadingSummaries, setLoadingSummaries] = useState(false)
  const [showReportsModal, setShowReportsModal] = useState(false)
  const [reportsList, setReportsList] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const dragItem = useRef(null)
  const dragOverColumn = useRef(null)

  const handleDragStart = (e, taskId, sourceColumnId) => {
    dragItem.current = { taskId, sourceColumnId }
    e.dataTransfer.effectAllowed = 'move'
    e.target.classList.add('dragging')
  }

  const handleDragEnd = (e) => {
    e.target.classList.remove('dragging')
    dragItem.current = null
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

  const getInitials = (value = '') => {
    return value
      .split(/[ @._-]+/)
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'NA'
  }

  const getTaskMember = (task) => {
    return members.find(member => member.id === task.assigned_to) || task.users || null
  }

  const getTaskAssigneeInitials = (task) => {
    const member = getTaskMember(task)
    const name = member?.name || member?.email || ''
    if (name) return getInitials(name)
    return task.assignee && task.assignee !== '??' ? task.assignee : 'NA'
  }

  const getTaskAssigneeName = (task) => {
    const member = getTaskMember(task)
    return member?.name || member?.email || 'Unassigned'
  }

  const fetchTaskSummaries = useCallback(async () => {
    if (!projectId) return
    setLoadingSummaries(true)
    try {
      const res = await aiApi.getSummary(projectId, { summaryType: 'leader_tasks' })
      setTaskSummaries(res.task_summaries || [])
      showToast('Task summaries generated.', 'success')
    } catch (err) {
      console.error('Failed to generate task summaries:', err)
      showToast('Failed to generate task summaries.', 'error')
    } finally {
      setLoadingSummaries(false)
    }
  }, [projectId, showToast])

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

      

      {/* Kanban Board */}
      <div className="flex-1 overflow-auto p-8 bg-[#f2f3ff]">
        <div className="flex gap-6 min-h-[460px] min-w-max pb-4">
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
                  <h3 className="text-lg font-semibold text-[#131b2e]">{col.label}</h3>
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
                    onClick={() => setViewingTask(card)}
                    className={`bg-white border rounded-lg shadow-sm p-4 hover:shadow-md transition-all cursor-pointer active:scale-[0.99]
                      ${card.overdue ? 'border-[#3525cd] border-2 -rotate-1 drag-shadow' : 'border-[#c7c4d8]'}
                      ${card.done ? 'opacity-70' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${card.tagColor}`}>{card.tag}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onMouseDown={e => e.stopPropagation()}
                          onClick={e => {
                            e.stopPropagation()
                            setEditingTask(card)
                          }}
                          className="text-[#777587] hover:text-[#3525cd] hover:bg-[#f2f3ff] p-1 rounded transition-colors"
                          title="Edit task"
                          aria-label={`Edit ${card.title}`}
                        >
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button
                          type="button"
                          onMouseDown={e => e.stopPropagation()}
                          onClick={async (e) => {
                            e.stopPropagation()
                            setReportsLoading(true)
                            try {
                              const res = await taskApi.getReports(card.id)
                              setReportsList(res || [])
                              setShowReportsModal(true)
                            } catch (err) {
                              console.error('Failed to fetch reports:', err)
                              showToast('Failed to fetch reports or permission denied', 'error')
                            } finally {
                              setReportsLoading(false)
                            }
                          }}
                          className="text-[#777587] hover:text-[#3525cd] hover:bg-[#f2f3ff] p-1 rounded transition-colors"
                          title="View reports"
                        >
                          <span className="material-symbols-outlined text-base">description</span>
                        </button>
                        {card.hasConflict && (
                          <button className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded transition-colors" title="Raise Conflict">
                            <span className="material-symbols-outlined text-base">warning</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <h4 className={`text-sm font-medium text-[#131b2e] mb-3 ${card.done ? 'line-through text-[#777587]' : ''}`}>{card.title}</h4>
                    <div className="flex justify-between items-center">
                      <div className={`flex items-center gap-1.5 ${card.overdue ? 'text-[#ba1a1a]' : 'text-[#777587]'}`}>
                        <span className="material-symbols-outlined text-base">{card.done ? 'check_circle' : 'calendar_today'}</span>
                        <span className="text-xs font-bold">{formatDate(card.due)}</span>
                      </div>
                      <div className="h-6 w-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-[10px] font-bold border border-white">
                        {getTaskAssigneeInitials(card)}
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

        <section className="mt-8 bg-white border border-[#c7c4d8] rounded-lg shadow-sm p-6 min-w-[720px]">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#3525cd]">summarize</span>
                <h2 className="text-xl font-semibold text-[#131b2e]">AI Task Summaries</h2>
              </div>
              <p className="text-sm text-[#464555] mt-1">Each summary names who owns the task and what they did or need to do.</p>
            </div>
            <button
              type="button"
              onClick={fetchTaskSummaries}
              disabled={loadingSummaries}
              className="bg-[#3525cd] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-colors flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
            >
              <span className={`material-symbols-outlined text-lg ${loadingSummaries ? 'animate-spin' : ''}`}>{loadingSummaries ? 'progress_activity' : 'auto_awesome'}</span>
              {loadingSummaries ? 'Generating...' : 'Generate Summaries'}
            </button>
          </div>

          <div className="space-y-3">
            {taskSummaries.length > 0 ? taskSummaries.map(task => (
              <div key={task.task_id || task.title} className="rounded-lg border border-[#eaedff] bg-[#faf8ff] p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#131b2e]">{task.title || 'Untitled task'}</h3>
                    <p className="text-xs font-bold uppercase text-[#777587] mt-1">Assigned to {task.assignee || 'Unassigned'}</p>
                  </div>
                  <span className="inline-flex w-fit items-center rounded-full bg-[#dae2fd] px-2.5 py-1 text-[11px] font-bold uppercase text-[#464555]">AI Summary</span>
                </div>
                <p className="text-sm leading-6 text-[#464555] mt-3">{task.summary}</p>
                <p className="text-sm leading-6 text-[#131b2e] mt-2">{task.status}</p>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#464555]">
                Generate summaries to review who is responsible for each task and what work has been done.
              </div>
            )}
          </div>
        </section>
      </div>

      {showCreateTask && <CreateTaskModal onClose={() => setShowCreateTask(false)} />}
      {viewingTask && (
        <TaskDetailsModal
          task={viewingTask}
          assigneeName={getTaskAssigneeName(viewingTask)}
          assigneeInitials={getTaskAssigneeInitials(viewingTask)}
          statusLabel={columns.find(col => col.tasks.some(task => task.id === viewingTask.id))?.label || viewingTask.status || 'Task'}
          formatDate={formatDate}
          onClose={() => setViewingTask(null)}
          onEdit={() => {
            setEditingTask(viewingTask)
            setViewingTask(null)
          }}
        />
      )}
      {showReportsModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Task Reports</h3>
              <button onClick={() => setShowReportsModal(false)} className="text-gray-500">Close</button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              {reportsLoading ? (
                <div>Loading...</div>
              ) : reportsList.length === 0 ? (
                <div className="text-sm text-gray-600">No reports submitted yet.</div>
              ) : reportsList.map(r => (
                <div key={r.id} className="border rounded p-3 bg-[#faf8ff]">
                  <div className="text-xs text-gray-500 mb-1">Submitted by: {r.submitted_by} • {new Date(r.submitted_at).toLocaleString()}</div>
                  <div className="text-sm text-gray-800 whitespace-pre-wrap">{r.description || 'No description provided.'}</div>
                  {r.files && r.files.length > 0 && (
                    <div className="mt-2 text-sm">
                      <div className="font-semibold">Files:</div>
                      <ul className="list-disc ml-5">
                        {r.files.map((f, i) => (
                          <li key={i} className="truncate">
                            {f.url ? (<a className="text-[#3525cd] hover:underline" href={f.url} target="_blank" rel="noreferrer">{f.name || f.url}</a>) : (f.name)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {editingTask && <CreateTaskModal task={editingTask} onClose={() => setEditingTask(null)} />}
    </div>
  )
}

function TaskDetailsModal({ task, assigneeName, assigneeInitials, statusLabel, formatDate, onClose, onEdit }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl p-8 relative animate-slide-up">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#dae2fd] text-[#464555]">{task.priority || task.tag || 'Task'}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#f2f3ff] text-[#3525cd]">{statusLabel}</span>
            </div>
            <h2 className="text-2xl font-semibold text-[#131b2e] leading-tight">{task.title || 'Untitled task'}</h2>
          </div>
          <button onClick={onClose} className="text-[#464555] hover:text-[#131b2e] transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#777587] mb-2">Description</p>
            <p className="text-sm leading-6 text-[#464555] whitespace-pre-wrap">{task.description || task.desc || 'No description was provided.'}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#c7c4d8] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#777587] mb-2">Assigned To</p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-xs font-bold">
                  {assigneeInitials}
                </div>
                <p className="text-sm font-semibold text-[#131b2e]">{assigneeName}</p>
              </div>
            </div>
            <div className="rounded-lg border border-[#c7c4d8] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#777587] mb-2">Due Date</p>
              <p className="text-sm font-semibold text-[#131b2e]">{formatDate(task.due || task.due_date) || 'No due date'}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-8">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#c7c4d8] text-sm font-semibold text-[#464555] hover:bg-[#f2f3ff] transition-colors">Close</button>
          <button type="button" onClick={onEdit} className="px-4 py-2 rounded-lg bg-[#3525cd] text-sm font-semibold text-white hover:bg-[#4f46e5] transition-colors">Edit Task</button>
        </div>
      </div>
    </div>
  )
}
