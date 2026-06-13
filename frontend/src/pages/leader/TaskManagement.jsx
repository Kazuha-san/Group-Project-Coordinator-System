import { useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import CreateTaskModal from '@/components/tasks/CreateTaskModal'
import { taskApi } from '@/services/api'

// ─────────────────────────────────────────────
// Components
// ─────────────────────────────────────────────

function TaskDistribution({ memberProgress }) {
  const members = memberProgress?.members || []
  
  if (!members.length) {
    return (
      <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 text-center">
        <p className="text-sm text-[#515f74]">Assign tasks to see distribution</p>
      </div>
    )
  }
  
  const maxTotal = Math.max(...members.map(m => (m.totalTasks || m.total || 0)), 1)
  
  const getStatusCounts = (member) => {
    const completedTasks = member.completedTasks || member.completed || 0
    const totalTasks = member.totalTasks || member.total || 0
    const overdueTasks = member.overdueTasks || 0
    
    return {
      done: completedTasks,
      in_progress: totalTasks - completedTasks - overdueTasks,
      todo: overdueTasks,
      overdue: overdueTasks
    }
  }
  
  return (
    <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-[#4f46e5]">bar_chart</span>
        <h3 className="text-lg font-semibold text-[#131b2e]">Task Distribution</h3>
      </div>
      
      <div className="flex items-end justify-between gap-4 min-h-[140px]">
        {members.map((member, i) => {
          const counts = getStatusCounts(member)
          const total = member.totalTasks || member.total || 0
          const done = counts.done
          const inProgress = counts.in_progress
          const todo = counts.todo
          
          const barHeight = Math.max(8, Math.min(120, (total / maxTotal) * 120))
          
          const avatarInitials = member.name ? member.name.split(' ')[0][0].toUpperCase() : 'NA'
          
          return (
            <div key={i} className="flex flex-col items-center gap-2 w-full">
              {/* Task count above bar */}
              <span className="text-xs font-bold text-[#131b2e]">{total}</span>
              
              {/* Vertical stacked bar */}
              <div 
                className="relative w-10 bg-[#f2f3ff] rounded-t-lg flex flex-col items-center overflow-hidden"
                style={{ height: `${barHeight}px` }}
              >
                {done > 0 && (
                  <div 
                    className="w-full bg-[#059669]" 
                    style={{ height: `${(done / total) * 100}%` }}
                  />
                )}
                {inProgress > 0 && (
                  <div 
                    className="w-full bg-[#4f46e5]" 
                    style={{ height: `${(inProgress / total) * 100}%` }}
                  />
                )}
                {todo > 0 && (
                  <div 
                    className="w-full bg-[#9ca3af]" 
                    style={{ height: `${(todo / total) * 100}%` }}
                  />
                )}
              </div>
              
              {/* Avatar and name */}
              <div className="flex flex-col items-center gap-1">
                <div className="h-8 w-8 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold">
                  {avatarInitials}
                </div>
                <span className="text-xs font-medium text-[#6b7280] truncate w-full text-center">
                  {member.name?.split(' ')[0] || 'Member'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MemberTaskInspector({ memberProgress, members }) {
  const [selectedMember, setSelectedMember] = useState(null)
  
  const membersList = memberProgress?.members || []
  
  const getStatusBadgeClass = (status) => {
    const classes = {
      done: 'bg-[#f0fdf4] text-[#059669]',
      completed: 'bg-[#f0fdf4] text-[#059669]',
      in_progress: 'bg-[#fffbeb] text-[#92400e]',
      todo: 'bg-[#f2f3ff] text-[#4f46e5]',
      overdue: 'bg-[#fef2f2] text-[#ba1a1a]'
    }
    return classes[status] || 'bg-[#e5e7eb] text-[#374151]'
  }
  
  const closeModal = () => setSelectedMember(null)
  
  return (
    <div className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-[#6750a4]">people</span>
        <h3 className="text-lg font-semibold text-[#131b2e]">Member Tasks</h3>
      </div>
      
      <div className="space-y-3 max-h-[400px] overflow-y-auto">
        {membersList.length === 0 ? (
          <p className="text-sm text-[#515f74] text-center py-4">No member data available</p>
        ) : (
          membersList.map((member, i) => {
            const totalTasks = member.totalTasks || 0
            const completedTasks = member.completedTasks || 0
            const completionPct = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0
            
            return (
              <div
                key={i}
                onClick={() => setSelectedMember(member)}
                className="flex items-center justify-between p-3 bg-[#faf8ff] rounded-lg border border-[#e9e9f0] hover:bg-[#f2f3ff] hover:border-[#4f46e5] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-[#f2f3ff] text-[#4f46e5] flex items-center justify-center text-xs font-bold">
                    {member.name ? member.name.charAt(0).toUpperCase() : 'NA'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#131b2e]">{member.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-[#6b7280]">{totalTasks} tasks</span>
                      {member.role === 'leader' && (
                        <span className="bg-[#f2f3ff] text-[#4f46e5] text-[9px] px-1.5 py-0.5 rounded-full">Leader</span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[#6b7280]">arrow_forward_ios</span>
              </div>
            )
          })
        )}
      </div>
      
      {/* Modal Overlay */}
      {selectedMember && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={closeModal}>
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-[#c7c4d8] flex items-start justify-between bg-[#faf8ff]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#f2f3ff] text-[#4f46e5] flex items-center justify-center text-sm font-bold">
                  {selectedMember.name ? selectedMember.name.charAt(0).toUpperCase() : 'NA'}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#131b2e]">{selectedMember.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">
                      {selectedMember.totalTasks || selectedMember.total || 0} total tasks
                    </span>
                    {selectedMember.role === 'leader' && (
                      <span className="bg-[#f2f3ff] text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full">Leader</span>
                    )}
                  </div>
                </div>
              </div>
              <button 
                onClick={closeModal}
                className="text-[#6b7280] hover:text-[#131b2e] transition-colors p-1 hover:bg-[#e9e9f0] rounded-lg"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            {/* Body */}
            <div className="p-5 overflow-y-auto">
              {/* Overall Progress */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-[#777587]">Overall Progress</span>
                  <span className="text-sm font-semibold text-[#131b2e]">{selectedMember.completion_percentage || selectedMember.percentage || selectedMember.combined_score || 0}% complete</span>
                </div>
                <div className="w-full bg-[#f2f3ff] rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-[#4f46e5] h-2.5 rounded-full"
                    style={{ width: `${selectedMember.completion_percentage || selectedMember.percentage || selectedMember.combined_score || 0}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-[#6b7280] mt-1">
                  <span>{selectedMember.completedTasks || selectedMember.completed || 0} done</span>
                  <span>{selectedMember.totalTasks || selectedMember.total || 0} total</span>
                </div>
              </div>
              
              {/* Task List */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#131b2e]">Tasks</h4>
                {selectedMember.tasks && selectedMember.tasks.length > 0 ? (
                  selectedMember.tasks.map((task, j) => {
                    const taskStatus = task.status || 'todo'
                    const completionWeight = task.completion_weight || 0
                    const progressPct = taskStatus === 'done' || taskStatus === 'completed' ? 100 : Math.round(completionWeight * 100)
                    
                    return (
                      <div key={j} className="bg-[#f9fafb] rounded-lg p-3 border border-[#e9e9f0]">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h5 className="text-sm font-medium text-[#131b2e]">{task.title}</h5>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${getStatusBadgeClass(taskStatus)}`}>
                            {taskStatus}
                          </span>
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="w-full bg-[#e9e9f0] rounded-full h-1.5 mb-2 overflow-hidden">
                          <div 
                            className="bg-[#4f46e5] h-1.5 rounded-full"
                            style={{ width: `${progressPct}%` }}
                          ></div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b7280]">
                          {task.due_date && (
                            <span className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[10px]">calendar_today</span>
                              {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                          {task.priority && (
                            <span className="bg-[#fffbeb] text-[#92400e] px-1.5 py-0.5 rounded border border-[#fde68a]">
                              {task.priority}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="text-sm text-[#6b7280] italic">No tasks assigned</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function TaskManagement() {
  const { kanbanColumns: columns, moveTask, members, memberProgress } = useApp()
  const { projectId } = useParams()
  const { showToast } = useToast()
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [viewingTask, setViewingTask] = useState(null)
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

    if (shouldDisableDragToColumn(targetColumnId)) {
      showToast(`Cannot move tasks to ${targetColumnId} column`, 'warning')
      return
    }

    const { taskId, sourceColumnId } = dragItem.current
    if (sourceColumnId === targetColumnId) return

    moveTask(taskId, sourceColumnId, targetColumnId)

    dragItem.current = null
  }

  const formatDate = (dateStr, completed = false) => {
    if (!dateStr) return ''
    if (completed) return 'Completed'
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

  const getColumnHeaderColor = (columnId) => {
    if (columnId === 'in_review') return 'bg-[#fffbeb] border-[#fcd34d]'
    if (columnId === 'done') return 'bg-[#f0fdf4] border-[#bbf7d0]'
    return 'bg-[#f2f3ff] border-[#c7c4d8]'
  }

  const shouldDisableDragToColumn = (columnId) => {
    return columnId === 'done'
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

      

      {/* Task Distribution & Member Task Inspector */}
      <div className="px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <TaskDistribution memberProgress={memberProgress} />
          <MemberTaskInspector memberProgress={memberProgress} members={members} />
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-auto p-8 bg-[#f2f3ff]">
        <div className="flex gap-6 min-h-[460px] min-w-max pb-4">
          {columns.map(col => (
            <div
              key={col.id}
              className={`w-[340px] flex flex-col rounded-lg border h-full max-h-full transition-colors ${getColumnHeaderColor(col.id)}`}
              onDragOver={handleDragOver}
              onDragEnter={(e) => handleDragEnter(e, col.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              {/* Column Header */}
              <div className={`p-4 border-b flex justify-between items-center shrink-0 ${col.id === 'in_review' ? 'border-[#fcd34d] bg-[#fef3c7]' : col.id === 'done' ? 'border-[#bbf7d0] bg-[#ecfdf5]' : 'border-[#c7c4d8] bg-[#f2f3ff]'}`}>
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
                        <span className="text-xs font-bold">{formatDate(card.due, card.done)}</span>
                      </div>
                      <div className="h-6 w-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-[10px] font-bold border border-white">
                        {getTaskAssigneeInitials(card)}
                      </div>
                    </div>

                    {card.last_rejection_reason && (
                      <div className="mt-3 rounded bg-[#fef2f2] border border-[#fecaca] p-2 flex items-start gap-2">
                        <span className="material-symbols-outlined text-[#ba1a1a] text-sm flex-shrink-0">error</span>
                        <p className="text-xs text-[#991b1b]">{card.last_rejection_reason}</p>
                      </div>
                    )}

                    {card.status === 'in_review' && (card.completion_description || card.proof_of_work) && (
                      <div className="mt-3 rounded bg-[#fef3c7] border border-[#fcd34d] p-2">
                        <p className="text-xs font-semibold text-[#a16207] mb-1">Submitted for Review:</p>
                        {card.completion_description && (
                          <p className="text-xs text-[#92400e] mb-1"><strong>What:</strong> {card.completion_description.substring(0, 100)}...</p>
                        )}
                        {card.proof_of_work && (
                          <p className="text-xs text-[#92400e]"><strong>Proof:</strong> {card.proof_of_work.substring(0, 100)}...</p>
                        )}
                      </div>
                    )}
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
              <p className="text-sm font-semibold text-[#131b2e]">{formatDate(task.due || task.due_date, task.done) || 'No due date'}</p>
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
