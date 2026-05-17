import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import { useDroppable } from '@dnd-kit/core'
import { supabase } from '../../lib/supabase.js'
import { useTasks } from '../../hooks/useTasks.js'
import { tasks as tasksApi } from '../../lib/api.js'
import TaskCard from './TaskCard.jsx'
import CreateTaskModal from './CreateTaskModal.jsx'
import FilterBar from './FilterBar.jsx'
import RaiseConflictModal from '../conflicts/RaiseConflictModal.jsx'

// ── Column configuration ──────────────────────────────────────────────────────

const COLUMNS = [
  {
    id: 'todo',
    label: 'To Do',
    accent: 'bg-slate-400',
    headerColor: 'text-slate-300',
    ringColor: 'ring-slate-400/30',
    countBg: 'bg-slate-700/60 text-slate-400',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    accent: 'bg-blue-400',
    headerColor: 'text-blue-300',
    ringColor: 'ring-blue-400/30',
    countBg: 'bg-blue-900/40 text-blue-300',
  },
  {
    id: 'done',
    label: 'Done',
    accent: 'bg-emerald-400',
    headerColor: 'text-emerald-300',
    ringColor: 'ring-emerald-400/30',
    countBg: 'bg-emerald-900/40 text-emerald-300',
  },
]

// ── Column droppable wrapper ───────────────────────────────────────────────────

function KanbanColumn({ column, tasks, activeId, onRaiseConflict }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      ref={setNodeRef}
      className={[
        'flex flex-col min-w-0 flex-1 rounded-xl border transition-all duration-200 min-h-[520px]',
        isOver
          ? 'border-indigo-500/50 bg-indigo-950/10 shadow-lg shadow-indigo-900/10'
          : 'border-slate-700/40 bg-slate-900/50',
      ].join(' ')}
    >
      {/* Column header */}
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 flex-shrink-0">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${column.accent}`} />
        <h3 className={`text-xs font-semibold uppercase tracking-widest ${column.headerColor}`}>
          {column.label}
        </h3>
        <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${column.countBg}`}>
          {tasks.length}
        </span>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-slate-800 mb-3 flex-shrink-0" />

      {/* Cards */}
      <div className="px-3 pb-3 space-y-2.5 flex-1">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} isDragging={activeId === task.id} onRaiseConflict={onRaiseConflict} />
        ))}

        {tasks.length === 0 && (
          <div
            className={[
              'flex flex-col items-center justify-center h-24 rounded-lg border border-dashed',
              'text-xs text-slate-600 transition-colors duration-200',
              isOver ? 'border-indigo-500/40 text-indigo-500/60 bg-indigo-500/5' : 'border-slate-700/40',
            ].join(' ')}
          >
            {isOver ? '↓ Drop here' : 'No tasks'}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Date filter helper ────────────────────────────────────────────────────────

function matchesDueFilter(task, dueFilter) {
  if (dueFilter === 'all') return true
  if (!task.due_date) return false

  const [y, m, d] = task.due_date.split('-').map(Number)
  const due = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const weekEnd = new Date(today)
  weekEnd.setDate(weekEnd.getDate() + 7)

  if (dueFilter === 'today') return due.toDateString() === today.toDateString()
  if (dueFilter === 'week')  return due >= today && due <= weekEnd
  if (dueFilter === 'overdue') return due < today
  return true
}

// ── Main KanbanBoard ──────────────────────────────────────────────────────────

/**
 * KanbanBoard — the main task board with drag-and-drop, filters, and task creation.
 *
 * Props:
 *   projectId     — UUID of the project to display tasks for
 *   currentUserId — UUID of the currently logged-in user (optional)
 */
export default function KanbanBoard({ projectId, currentUserId }) {
  const { tasks, loading, error, refetch } = useTasks(projectId)
  const [activeId, setActiveId] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showConflict, setShowConflict] = useState(false)
  const [conflictTask, setConflictTask] = useState(null)
  const [members, setMembers] = useState([])
  const [filters, setFilters] = useState({ member: 'all', status: 'all', dueDate: 'all' })

  // Fetch project members for filter bar and create modal
  useEffect(() => {
    if (!projectId) return
    supabase
      .from('project_members')
      .select('user_id, users(id, name, avatar_url)')
      .eq('project_id', projectId)
      .then(({ data }) => {
        if (data) setMembers(data.map((r) => r.users).filter(Boolean))
      })
  }, [projectId])

  // dnd-kit sensors — require 8px move to start drag (prevents accidental drags)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  // Client-side filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filters.member !== 'all' && task.assigned_to !== filters.member) return false
      if (filters.status !== 'all' && task.status !== filters.status) return false
      if (!matchesDueFilter(task, filters.dueDate)) return false
      return true
    })
  }, [tasks, filters])

  // Group filtered tasks by column
  const tasksByStatus = useMemo(() => {
    return COLUMNS.reduce((acc, col) => {
      acc[col.id] = filteredTasks.filter((t) => t.status === col.id)
      return acc
    }, {})
  }, [filteredTasks])

  const activeTask = useMemo(() => tasks.find((t) => t.id === activeId), [tasks, activeId])

  // Update task status in Supabase (Realtime will sync the UI automatically)
  const updateTaskStatus = useCallback(async (taskId, newStatus) => {
    try {
      await tasksApi.updateStatus(taskId, newStatus)
    } catch (err) {
      console.error('Failed to update task status:', err)
      alert('Failed to update task status. You must be the assignee of this task or the project leader.')
    }
  }, [])

  function handleDragStart({ active }) {
    setActiveId(active.id)
  }

  async function handleDragEnd({ active, over }) {
    setActiveId(null)
    if (!over) return
    const task = tasks.find((t) => t.id === active.id)
    if (!task || task.status === over.id) return
    await updateTaskStatus(active.id, over.id)
  }

  function handleFilterChange(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function handleRaiseConflict(task) {
    setConflictTask(task)
    setShowConflict(true)
  }

  function clearFilters() {
    setFilters({ member: 'all', status: 'all', dueDate: 'all' })
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 text-indigo-500 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-slate-500 animate-pulse">Loading tasks…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="bg-red-950/60 border border-red-500/30 rounded-xl px-6 py-5 text-center max-w-sm">
          <p className="text-sm font-medium text-red-400 mb-1">Failed to load tasks</p>
          <p className="text-xs text-red-500/70 mb-4">{error}</p>
          <button
            onClick={refetch}
            className="text-xs font-medium text-red-300 border border-red-500/30 hover:bg-red-500/10 rounded-lg px-4 py-2 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full min-h-screen">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <span className="text-indigo-400">📋</span>
              Task Board
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {tasks.length} task{tasks.length !== 1 ? 's' : ''} · drag cards to update status
            </p>
          </div>

          <button
            id="open-create-task-btn"
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 rounded-lg px-4 py-2.5 transition-all duration-150 shadow-lg shadow-indigo-900/30 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Task
          </button>
        </div>
      </header>

      {/* ── Filter bar ───────────────────────────────────────────────────────── */}
      <div className="border-b border-slate-800/60 bg-slate-950/60 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto">
          <FilterBar
            members={members}
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={clearFilters}
          />
        </div>
      </div>

      {/* ── Kanban columns ───────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {COLUMNS.map((col) => (
                <KanbanColumn
                  key={col.id}
                  column={col}
                  tasks={tasksByStatus[col.id] || []}
                  activeId={activeId}
                  onRaiseConflict={handleRaiseConflict}
                />
              ))}
            </div>

            {/* Drag overlay — floating card shown while dragging */}
            <DragOverlay dropAnimation={null}>
              {activeTask ? (
                <div className="rotate-1 scale-105 opacity-100 shadow-2xl shadow-black/50 pointer-events-none rounded-lg">
                  <TaskCard task={activeTask} isDragging={false} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </main>

      {/* ── Create task modal ─────────────────────────────────────────────────── */}
      {showCreate && (
        <CreateTaskModal
          projectId={projectId}
          members={members}
          onClose={() => setShowCreate(false)}
          onSuccess={refetch}
        />
      )}

      {showConflict && (
        <RaiseConflictModal
          projectId={projectId}
          currentUserId={currentUserId}
          members={members}
          tasks={tasks}
          initialTask={conflictTask}
          onClose={() => {
            setShowConflict(false)
            setConflictTask(null)
          }}
          onSuccess={refetch}
        />
      )}
    </div>
  )
}
