import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import TaskCompletionReportModal from '@/components/common/TaskCompletionReportModal'
import TaskBuddy from './TaskBuddy'
import TaskAssistantPanel from '@/components/ai/TaskAssistantPanel'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove } from '@dnd-kit/sortable'
import { normalizeTaskStatus, isTaskInReview } from '@/lib/taskStatus'
import { taskApi } from '@/services/api'

const TASK_TODOS_KEY = 'nexus_task_todos_v1'
const TASK_NOTES_KEY = 'nexus_task_notes_v1'

function readLocalJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch (_) {
    return fallback
  }
}

function writeLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function formatDueDate(value) {
  if (!value) return 'No due date'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function daysUntil(value) {
  if (!value) return null
  const now = new Date()
  const due = new Date(value)
  if (Number.isNaN(due.getTime())) return null
  const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24))
  return diff
}

function urgencyLabel(days) {
  if (days === null) return { label: 'No date', color: 'bg-[#f2f3ff] text-[#777587]' }
  if (days < 0) return { label: 'Overdue', color: 'bg-[#ffdad6] text-[#93000a]' }
  if (days === 0) return { label: 'Due today', color: 'bg-[#ffe0b2] text-[#a44100]' }
  if (days <= 2) return { label: `${days}d left`, color: 'bg-[#ffe0b2] text-[#a44100]' }
  if (days <= 7) return { label: `${days}d left`, color: 'bg-[#fff9c4] text-[#5c4b00]' }
  return { label: `${days}d left`, color: 'bg-[#eaedff] text-[#464555]' }
}

// ─── Task Brief Display Component ─────────────────────────────────────────────
// Displays enhanced task brief using ai_context or falls back to raw description
function TaskBriefDisplay({ task }) {
  const aiContext = task?.ai_context || {}
  const hasAiContext = Object.keys(aiContext).length > 0 && (
    aiContext.expectedOutput || 
    aiContext.prerequisites || 
    aiContext.context || 
    aiContext.deliverables
  )

  if (hasAiContext) {
    return (
      <div className="space-y-4">
        {aiContext.context && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4 md:p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">info</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Context</span>
            </div>
            <p className="text-[15px] md:text-[16px] leading-7 text-[#131b2e] whitespace-pre-wrap">
              {aiContext.context}
            </p>
          </div>
        )}

        {aiContext.prerequisites && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4 md:p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">checklist</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Prerequisites</span>
            </div>
            <p className="text-[15px] md:text-[16px] leading-7 text-[#131b2e] whitespace-pre-wrap">
              {aiContext.prerequisites}
            </p>
          </div>
        )}

        {aiContext.expectedOutput && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4 md:p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">target</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Expected Output</span>
            </div>
            <p className="text-[15px] md:text-[16px] leading-7 text-[#131b2e] whitespace-pre-wrap">
              {aiContext.expectedOutput}
            </p>
          </div>
        )}

        {aiContext.deliverables && (
          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4 md:p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="material-symbols-outlined text-[#4f46e5] text-[16px]">inventory_2</span>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5]">Deliverables</span>
            </div>
            <p className="text-[15px] md:text-[16px] leading-7 text-[#131b2e] whitespace-pre-wrap">
              {aiContext.deliverables}
            </p>
          </div>
        )}
      </div>
    )
  }

  // Fallback to markdown-style parsing of raw description
  return formatTaskDescriptionForDisplay(task?.description || task?.desc || 'No description was provided.')
}

// ─── Format Task Description for Display (Legacy) ─────────────────────────────
// Parses the task description which may contain:
// - Main description
// - **Expected output:** section
// - **Prerequisites:** section
function formatTaskDescriptionForDisplay(description) {
  if (!description) return null
  
  // Split by double newlines to separate sections
  const parts = description.split('\n\n')
  
  // Find and format expected output and prerequisites sections
  const formattedParts = []
  let hasExpectedOutput = false
  let hasPrerequisites = false
  
  for (const part of parts) {
    const trimmed = part.trim()
    
    if (trimmed.startsWith('**Expected output:**')) {
      const content = trimmed.replace('**Expected output:**', '').trim()
      formattedParts.push(
        <div key={formattedParts.length} className="mt-2">
          <span className="font-semibold text-[#3525cd]">Expected output: </span>
          <span className="text-[#464555]">{content}</span>
        </div>
      )
      hasExpectedOutput = true
    } else if (trimmed.startsWith('**Prerequisites:**')) {
      const content = trimmed.replace('**Prerequisites:**', '').trim()
      formattedParts.push(
        <div key={formattedParts.length} className="mt-2">
          <span className="font-semibold text-[#3525cd]">Prerequisites: </span>
          <span className="text-[#464555]">{content}</span>
        </div>
      )
      hasPrerequisites = true
    } else if (trimmed) {
      formattedParts.push(
        <div key={formattedParts.length} className={formattedParts.length > 0 && (hasExpectedOutput || hasPrerequisites) ? 'mt-2' : ''}>
          {trimmed}
        </div>
      )
    }
  }
  
  // If no special sections found, just return the description as-is
  if (formattedParts.length === 0) {
    return <div>{description}</div>
  }
  
  return <div>{formattedParts}</div>
}

// ─── Sortable Todo Item ─────────────────────────────────────────────────────────

function SortableTodoItem({ item, toggleTodo, removeTodo, deleteMode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex items-start gap-3 p-3 pr-8 border border-[#e2e7ff] rounded-xl bg-[#fcfcff] hover:border-[#c7c4d8] hover:bg-white transition-colors ${isDragging ? 'ring-2 ring-[#3525cd] shadow-lg' : ''}`}
    >
      <input
        type="checkbox"
        checked={!!item.done}
        onChange={() => toggleTodo(item.id)}
        className="mt-0.5 h-4 w-4 accent-[#3525cd] flex-shrink-0 cursor-pointer"
        onClick={e => e.stopPropagation()}
      />
      <span
        className={`flex-1 text-sm leading-6 ${item.done ? 'text-[#777587] line-through' : 'text-[#131b2e]'}`}
        onClick={() => !deleteMode && toggleTodo(item.id)}
      >
        {item.text}
      </span>

      {deleteMode ? (
        <button
          type="button"
          onClick={() => removeTodo(item.id)}
          className="absolute right-2 top-2 text-[#93000a] hover:text-[#ff0000] p-0.5 rounded transition-colors"
          aria-label="Delete item"
          onClickCapture={(e) => e.stopPropagation()}
        >
          <span className="material-symbols-outlined text-[18px]">delete</span>
        </button>
      ) : (
        <div
          className="absolute bottom-0 right-0 w-8 h-8 flex items-end justify-end pb-1.5 pr-2 cursor-grab active:cursor-grabbing text-[#c7c4d8] hover:text-[#3525cd] transition-colors"
          {...listeners}
          {...attributes}
          aria-label="Drag to reorder"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <line x1="4" y1="13" x2="13" y2="4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="8" y1="13" x2="13" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AssignedTasks() {
  const { projectId } = useParams()
  const { kanbanColumns, updateTaskProgress, user } = useApp()
  const [selectedTask, setSelectedTask] = useState(null)
  const [progress, setProgress] = useState(0)
  const [todoDraft, setTodoDraft] = useState('')
  const [taskTodoMap, setTaskTodoMap] = useState(() => readLocalJson(TASK_TODOS_KEY, {}))
  const [taskNotesMap, setTaskNotesMap] = useState(() => readLocalJson(TASK_NOTES_KEY, {}))
  const [deleteMode, setDeleteMode] = useState(false)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [showReviewSubmitModal, setShowReviewSubmitModal] = useState(false)
  const [reviewSubmitDescription, setReviewSubmitDescription] = useState('')
  const [reviewSubmitProof, setReviewSubmitProof] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const todoListRef = useRef(null)
  const autoProgressSyncedRef = useRef({})
  const { showToast } = useToast()

  // Dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  )

  useEffect(() => { writeLocalJson(TASK_TODOS_KEY, taskTodoMap) }, [taskTodoMap])
  useEffect(() => { writeLocalJson(TASK_NOTES_KEY, taskNotesMap) }, [taskNotesMap])

  const assignedTasks = useMemo(() => {
    return kanbanColumns
      .flatMap(col => col.tasks.map(task => ({
        ...task,
        desc: task.description || task.desc || '',
        due: task.due || task.due_date,
        columnId: col.id,
        columnLabel: col.label,
      })))
      .filter(task => task.assigned_to === user?.id)
  }, [kanbanColumns, user?.id])

  const getTaskDescription = useCallback((task) => task?.description || task?.desc || '', [])
  
  const formatTaskDescription = (task) => {
    const desc = getTaskDescription(task)
    return formatTaskDescriptionForDisplay(desc)
  }

  const openTaskModal = useCallback((task) => {
    setSelectedTask(task)
    setDeleteMode(false)
    autoProgressSyncedRef.current[task.id] = Number(task.progress || 0)
  }, [taskTodoMap])

  const selectedTaskTodos = useMemo(() => {
    if (!selectedTask?.id) return []
    return taskTodoMap[selectedTask.id] || []
  }, [selectedTask?.id, taskTodoMap])

  const selectedTaskNotes = useMemo(() => {
    if (!selectedTask?.id) return ''
    return taskNotesMap[selectedTask.id] || ''
  }, [selectedTask?.id, taskNotesMap])

  const todoStats = useMemo(() => {
    const total = selectedTaskTodos.length
    const done = selectedTaskTodos.filter(i => i.done).length
    return { total, done, completionRatio: total > 0 ? done / total : 0 }
  }, [selectedTaskTodos])

  // Progress is 90% from task list completion
  // The remaining 10% is achieved when the task gets 'completed' status after review
  const computedProgress = useMemo(() => {
    const todoScore = todoStats.completionRatio * 90
    return Math.round(todoScore)
  }, [todoStats.completionRatio])

  // Progress is synced immediately (no debounce needed without GitHub logic)
  useEffect(() => {
    if (selectedTask) setProgress(computedProgress)
  }, [selectedTask, computedProgress])

  // Auto-sync progress to backend
  useEffect(() => {
    if (!selectedTask?.id) return
    const id = window.setTimeout(() => {
      updateTaskProgress(selectedTask.id, computedProgress)
    }, 500)
    return () => window.clearTimeout(id)
  }, [computedProgress, selectedTask?.id, updateTaskProgress])

  // ─── Delete mode: exit on outside click ────────────────────────────────────
  useEffect(() => {
    if (!deleteMode) return
    const handleOutsideClick = (e) => {
      if (todoListRef.current && !todoListRef.current.contains(e.target)) {
        setDeleteMode(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [deleteMode])

  // ─── Todo handlers ──────────────────────────────────────────────────────────

  const handleTodosGenerated = useCallback((newItems) => {
    if (!selectedTask?.id || !newItems || newItems.length === 0) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: [...(prev[selectedTask.id] || []), ...newItems],
    }))
  }, [selectedTask?.id])

  const addManualTodo = useCallback(() => {
    const text = todoDraft.trim()
    if (!selectedTask?.id || !text) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: [
        ...(prev[selectedTask.id] || []),
        { id: `manual-${Date.now()}`, text, done: false },
      ],
    }))
    setTodoDraft('')
  }, [selectedTask?.id, todoDraft])

  const toggleTodo = useCallback((todoId) => {
    if (!selectedTask?.id) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: (prev[selectedTask.id] || []).map(item =>
        item.id === todoId ? { ...item, done: !item.done } : item
      ),
    }))
  }, [selectedTask?.id])

  // ─── Drag and drop handlers ─────────────────────────────────────────────────

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event
    if (!active || !over || active.id === over.id || !selectedTask?.id) return

    setTaskTodoMap(prev => {
      const items = prev[selectedTask.id] || []
      const oldIndex = items.findIndex(i => i.id === active.id)
      const newIndex = items.findIndex(i => i.id === over.id)
      if (oldIndex === -1 || newIndex === -1) return prev
      return { ...prev, [selectedTask.id]: arrayMove(items, oldIndex, newIndex) }
    })
  }, [selectedTask?.id])

  const removeTodo = useCallback((todoId) => {
    if (!selectedTask?.id) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: (prev[selectedTask.id] || []).filter(item => item.id !== todoId),
    }))
  }, [selectedTask?.id])

  const updatePersonalNotes = useCallback((value) => {
    if (!selectedTask?.id) return
    setTaskNotesMap(prev => ({ ...prev, [selectedTask.id]: value }))
  }, [selectedTask?.id])

  const handleMarkComplete = useCallback(() => {
    if (!selectedTask) return
    const status = normalizeTaskStatus(selectedTask.status)
    if (status === 'in_progress') {
      // Show review submit modal for in_progress tasks
      setReviewSubmitDescription('')
      setReviewSubmitProof('')
      setShowReviewSubmitModal(true)
    } else if (status === 'todo') {
      // Show completion modal for todo tasks
      setShowCompletionModal(true)
    } else if (isTaskInReview(selectedTask)) {
      showToast('This task is awaiting review', 'info')
    }
  }, [selectedTask, showToast])

  const handleSubmitForReview = useCallback(async () => {
    if (!selectedTask?.id || !reviewSubmitDescription.trim() || !reviewSubmitProof.trim()) {
      showToast('Please fill in both description and proof of work', 'warning')
      return
    }
    try {
      setReviewSubmitting(true)
      await taskApi.submitForReview(selectedTask.id, {
        description: reviewSubmitDescription,
        proof_of_work: reviewSubmitProof,
      })
      showToast('Task submitted for review successfully', 'success')
      setShowReviewSubmitModal(false)
      setReviewSubmitDescription('')
      setReviewSubmitProof('')
    } catch (err) {
      showToast(err.message || 'Failed to submit task for review', 'error')
    } finally {
      setReviewSubmitting(false)
    }
  }, [selectedTask?.id, reviewSubmitDescription, reviewSubmitProof, showToast])

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-8 min-h-screen">
      <div className="max-w-4xl mx-auto">

        {/* ── TASK LIST VIEW ── */}
        {!selectedTask ? (
          <>
            <h2 className="text-3xl font-semibold text-[#131b2e] mb-2">Assigned Tasks</h2>
            <p className="text-base text-[#515f74] mb-6">Click on a task to update your progress.</p>

            {/* Task Buddy panel - replaces Plan of Action Panel */}
            {assignedTasks.length > 0 && (
              <TaskBuddy
                projectId={projectId}
                userId={user?.id}
              />
            )}

            <div className="flex flex-col gap-6 animate-fade-in">
              {assignedTasks.length > 0 ? assignedTasks.map(t => {
                const days = daysUntil(t.due_date)
                const { label, color } = urgencyLabel(days)
                
                // Determine card styling based on status
                const isOverdue = t.overdue || t.status === 'overdue';
                const isDone = t.done || t.status === 'done' || t.status === 'completed';
                const isReview = t.status === 'in_review';
                const isProgress = t.status === 'in_progress';
                
                let cardClasses = 'bg-white rounded-xl shadow-sm overflow-hidden relative group hover:shadow-md transition-shadow cursor-pointer';
                let borderLeftColor = 'bg-[#3525cd]';
                
                // In review tasks get priority - they don't show overdue styling even if past due
                if (isReview) {
                  cardClasses += ' bg-[#fffbeb] border border-[#fcd34d] border-l-4 border-l-[#f59e0b]';
                  borderLeftColor = 'bg-[#f59e0b]';
                } else if (isOverdue) {
                  cardClasses += ' bg-[#fff5f5] border border-[#fca5a5] border-l-4 border-l-[#ef4444]';
                  borderLeftColor = 'bg-[#ef4444]';
                } else if (isProgress) {
                  cardClasses += ' border-l-4 border-l-[#6366f1]';
                  borderLeftColor = 'bg-[#6366f1]';
                } else {
                  // todo or default
                  cardClasses += ' border border-[#c7c4d8]';
                }
                
                if (isDone) {
                  cardClasses += ' bg-[#f0fdf4] border border-[#86efac]';
                  borderLeftColor = 'bg-[#059669]';
                }
                
                // Don't show overdue/urgency badge for completed or review tasks
                const showUrgencyBadge = !isDone && !isReview;
                
                return (
                  <article
                    key={t.id}
                    onClick={() => openTaskModal(t)}
                    className={cardClasses}
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${borderLeftColor}`} />
                    <div className="pl-8 p-6 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex gap-2 flex-wrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${t.priorityColor || 'bg-[#dae2fd] text-[#464555]'}`}>
                            {t.priority || 'Task'}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dae2fd] text-[#131b2e]">{t.tag || 'Task'}</span>
                        </div>
                        {showUrgencyBadge && (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${color}`}>
                            {label}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <h3 className={`text-lg md:text-xl font-semibold truncate ${isDone ? 'line-through text-[#6b7280]' : 'text-[#131b2e]'}`}>{t.title}</h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f2f3ff] text-[#3525cd]">
                              <span className={`w-1.5 h-1.5 rounded-full ${isDone ? 'bg-[#0f7a4b]' : 'bg-[#a44100]'}`} />
                              {isDone ? 'Done' : 'Active'}
                            </span>
                            {isReview && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fffbeb] border border-[#fcd34d]">
                                <span className="material-symbols-outlined text-[10px]">schedule</span>
                                <span className="text-[9px] font-bold text-[#92400e] uppercase tracking-wide">Review</span>
                              </span>
                            )}
                          </div>
                        </div>
                        <div className={`text-sm leading-6 ${isDone ? 'text-[#6b7280]' : 'text-[#464555]'}`}>
                          <TaskBriefDisplay task={t} />
                          {!getTaskDescription(t) && <span className="italic opacity-70">No task description was provided by the leader.</span>}
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs text-[#777587] mb-1">
                          <span>Progress</span>
                          <span className="font-semibold">{t.progress || 0}%</span>
                        </div>
                        <div className="h-2.5 bg-[#eaedff] rounded-full overflow-hidden">
                          <div className="h-full bg-[#3525cd] rounded-full" style={{ width: `${t.progress || 0}%` }} />
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        {!isDone && (
                          <button type="button" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3525cd] text-white text-sm font-semibold hover:bg-[#4f46e5] transition-colors">
                            Open task
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              }) : (
                <div className="col-span-full rounded-xl border border-dashed border-[#c7c4d8] bg-white p-8 text-center text-[#515f74]">
                  No tasks are assigned to you yet.
                </div>
              )}
            </div>
          </>
        ) : (

        /* ── TASK DETAIL VIEW ── */
          <div className="animate-fade-in pb-8">
            <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#c7c4d8] pb-6">
              <div>
                <button onClick={() => setSelectedTask(null)} className="flex items-center gap-2 text-[#3525cd] font-semibold text-sm mb-4 hover:underline">
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>Back to Tasks
                </button>
                <h2 className="text-[36px] leading-[44px] tracking-[-0.02em] font-bold text-[#131b2e] mb-2">Task Detail</h2>
                <p className="text-base text-[#515f74]">Review the full task brief before updating progress.</p>
              </div>
            </header>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-lg p-6 md:p-8 mx-auto max-w-6xl overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7 space-y-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eaedff] text-[#464555] flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${selectedTask.done ? 'bg-[#3525cd]' : 'bg-[#e2dfff]'}`} />
                        {selectedTask.done ? 'Done' : 'Active'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${selectedTask.priorityColor || 'bg-[#dae2fd] text-[#464555]'}`}>
                        {selectedTask.priority || 'Task'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f2f3ff] text-[#3525cd]">
                        {selectedTask.columnLabel || 'Assigned'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[28px] md:text-[34px] leading-tight font-bold text-[#131b2e] mb-2">{selectedTask.title}</h3>
                    </div>

                    

                    <section className="rounded-2xl border border-[#c7c4d8] bg-[#f2f3ff] p-5 md:p-6">
                      <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[#777587] mb-3">Task Brief</h3>
                      <div className="text-[16px] md:text-[17px] leading-7 text-[#131b2e]">
                        <TaskBriefDisplay task={selectedTask} />
                        {!getTaskDescription(selectedTask) && <span className="block mt-3 italic opacity-70">No description was provided for this task.</span>}
                      </div>
                    </section>
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <section className="rounded-2xl border border-[#c7c4d8] bg-[#faf8ff] p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-[#131b2e]">Progress</h3>
                          <p className="text-sm text-[#515f74]">Driven by checklist completion.</p>
                        </div>
                        <span className="text-2xl font-bold text-[#3525cd]">{progress}%</span>
                      </div>
                      <div className="space-y-3">
                        <div className="h-2.5 bg-[#dae2fd] rounded-full overflow-hidden">
                          <div className="h-full bg-[#3525cd] rounded-full transition-all" style={{ width: `${progress}%` }} />
                        </div>
                        <div className="text-xs text-[#777587]">
                          Checklist: {todoStats.done}/{todoStats.total} complete
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-[#c7c4d8] bg-white p-6 shadow-sm">
                      <h3 className="text-xl font-semibold text-[#131b2e] mb-4">Task Details</h3>
                      <div className="space-y-3 text-sm text-[#464555]">
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Title</span>
                          <span className="text-right">{selectedTask.title}</span>
                        </div>
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Status</span>
                          <span className="text-right">{selectedTask.done ? 'Done' : selectedTask.columnLabel || 'Assigned'}</span>
                        </div>
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Due</span>
                          <span className="text-right">{formatDueDate(selectedTask.due_date)}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="font-semibold text-[#131b2e]">Priority</span>
                          <span className="text-right">{selectedTask.priority || 'Task'}</span>
                        </div>
                      </div>
                    </section>

                    {selectedTask.last_rejection_reason && (
                      <div className="rounded-lg bg-[#fef2f2] border border-[#fecaca] px-4 py-3 flex items-start gap-3">
                        <span className="material-symbols-outlined text-[#ba1a1a] flex-shrink-0 mt-0.5">error</span>
                        <div className="flex-1">
                          <h4 className="font-semibold text-[#7f1d1d]">Revision Requested</h4>
                          <p className="text-sm text-[#991b1b] mt-0.5">{selectedTask.last_rejection_reason}</p>
                        </div>
                      </div>
                    )}

                    {isTaskInReview(selectedTask) && (
                      <div className="rounded-lg bg-[#fef3c7] border border-[#fcd34d] px-4 py-3 flex items-center gap-3">
                        <span className="material-symbols-outlined text-[#92400e]">schedule</span>
                        <p className="text-sm font-medium text-[#b45309]">Awaiting review from your team lead</p>
                      </div>
                    )}

                    <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                      <button onClick={handleMarkComplete} disabled={reviewSubmitting} className="flex items-center justify-center gap-2 px-6 py-3 border border-[#3525cd] text-[#3525cd] rounded-lg text-sm font-semibold hover:bg-[#eaedff] transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                        <span className="material-symbols-outlined text-[20px]">{isTaskInReview(selectedTask) ? 'schedule' : 'check_circle'}</span>
                        {isTaskInReview(selectedTask) ? 'Awaiting Review' : normalizeTaskStatus(selectedTask.status) === 'in_progress' ? 'Submit for Review' : 'Mark as Complete'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Bottom panels ── */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">

              {/* Todo List with drag-and-drop */}
              <section ref={todoListRef} className="bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-3 p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
                  <div>
                    <h3 className="text-xl font-semibold text-[#131b2e]">Task Checklist</h3>
                    <p className="text-sm text-[#515f74] mt-0.5">{todoStats.done}/{todoStats.total} items done</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteMode(d => !d)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      deleteMode
                        ? 'bg-[#ffdad6] text-[#93000a] hover:bg-[#ffb4ab]'
                        : 'bg-[#f2f3ff] text-[#777587] hover:bg-[#eaedff]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">{deleteMode ? 'close' : 'delete'}</span>
                    {deleteMode ? 'Done deleting' : 'Delete items'}
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  {deleteMode && (
                    <div className="rounded-lg bg-[#fff8f0] border border-[#ffe0b2] px-3 py-2 text-xs text-[#a44100] flex items-center gap-2">
                      <span className="material-symbols-outlined text-[15px]">info</span>
                      Tap the trash icon next to any item to remove it. Click "Done deleting" when finished.
                    </div>
                  )}

                  {selectedTaskTodos.length > 0 ? (
                    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                      <SortableContext items={selectedTaskTodos.map(item => item.id)}>
                        <div className="space-y-2">
                          {selectedTaskTodos.map(item => (
                            <SortableTodoItem
                              key={item.id}
                              item={item}
                              toggleTodo={toggleTodo}
                              removeTodo={removeTodo}
                              deleteMode={deleteMode}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-white p-4 text-sm text-[#515f74]">
                      No items yet. Add items manually below or use Context-to-Checklist to paste and parse.
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={todoDraft}
                      onChange={e => setTodoDraft(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addManualTodo()}
                      placeholder="Add a todo item…"
                      className="flex-1 bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd]"
                    />
                    <button
                      type="button"
                      onClick={addManualTodo}
                      className="px-4 py-2 rounded-lg border border-[#c7c4d8] text-sm font-semibold text-[#3525cd] hover:bg-[#f2f3ff]"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </section>

              {/* Context-to-Checklist - replaces Task Assistant */}
              <section className="bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden animate-fade-in lg:col-span-2 lg:order-last">
                <div className="p-6 border-b border-[#e2e7ff] bg-gradient-to-r from-[#f4f3ff] to-[#eef1ff]">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[22px] text-[#3525cd]">assistant</span>
                    <div>
                      <h3 className="text-xl font-semibold text-[#131b2e]">Task Assistant</h3>
                      <p className="text-sm text-[#515f74]">AI suggestions and context-to-steps for your current task.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <TaskAssistantPanel
                    projectId={projectId}
                    userId={user?.id}
                    selectedTask={selectedTask}
                    onTodosGenerated={handleTodosGenerated}
                  />
                </div>
              </section>

              {/* Personal Notes */}
              <section className="bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
                  <h3 className="text-xl font-semibold text-[#131b2e]">Personal Notes</h3>
                  <p className="text-sm text-[#515f74] mt-1">Keep your own implementation notes for this task.</p>
                </div>
                <div className="p-6">
                  <textarea
                    value={selectedTaskNotes}
                    onChange={e => updatePersonalNotes(e.target.value)}
                    placeholder="Write what you completed, blockers, and next actions…"
                    className="w-full min-h-[220px] bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd]"
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {showCompletionModal && selectedTask && (
          <TaskCompletionReportModal
            isOpen={showCompletionModal}
            onClose={() => setShowCompletionModal(false)}
            projectId={projectId}
            taskId={selectedTask.id}
            onSubmitted={() => {
              updateTaskProgress(selectedTask.id, 100)
              setShowCompletionModal(false)
              setSelectedTask(null)
            }}
          />
        )}

        {showReviewSubmitModal && selectedTask && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => !reviewSubmitting && setShowReviewSubmitModal(false)}>
            <div 
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-[#c7c4d8] bg-[#faf8ff]">
                <h3 className="text-xl font-semibold text-[#131b2e]">Submit Task for Review</h3>
                <p className="text-sm text-[#515f74] mt-1">Provide details about your work and proof of completion</p>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#131b2e] mb-2">Description of Work</label>
                  <textarea
                    value={reviewSubmitDescription}
                    onChange={e => setReviewSubmitDescription(e.target.value)}
                    disabled={reviewSubmitting}
                    placeholder="Describe what you completed, including key achievements and changes made..."
                    className="w-full h-32 bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd] disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#131b2e] mb-2">Proof of Work</label>
                  <textarea
                    value={reviewSubmitProof}
                    onChange={e => setReviewSubmitProof(e.target.value)}
                    disabled={reviewSubmitting}
                    placeholder="Include links to commits, pull requests, code examples, or other evidence of your work..."
                    className="w-full h-32 bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd] disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-[#c7c4d8] bg-[#f9f9ff] flex gap-3 justify-end">
                <button
                  onClick={() => setShowReviewSubmitModal(false)}
                  disabled={reviewSubmitting}
                  className="px-6 py-2 rounded-lg border border-[#c7c4d8] text-sm font-semibold text-[#131b2e] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitForReview}
                  disabled={reviewSubmitting}
                  className="px-6 py-2 rounded-lg bg-[#3525cd] text-sm font-semibold text-white hover:bg-[#4f46e5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
