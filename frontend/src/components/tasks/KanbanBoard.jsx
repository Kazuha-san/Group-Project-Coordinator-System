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
    accent: 'bg-outline',
    headerColor: 'text-on-surface-variant',
    ringColor: 'ring-outline/30',
    countBg: 'bg-surface-container text-outline border border-surface-container-high',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    accent: 'bg-primary',
    headerColor: 'text-primary',
    ringColor: 'ring-primary/30',
    countBg: 'bg-primary/10 text-primary border border-primary/20',
  },
  {
    id: 'done',
    label: 'Done',
    accent: 'bg-secondary',
    headerColor: 'text-secondary',
    ringColor: 'ring-secondary/30',
    countBg: 'bg-secondary/10 text-secondary border border-secondary/20',
  },
]

// ── Column droppable wrapper ───────────────────────────────────────────────────

function KanbanColumn({ column, tasks, activeId, onRaiseConflict, currentUserId, isLeader }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      ref={setNodeRef}
      className={[
        'flex flex-col min-w-0 flex-1 rounded-xl border transition-all duration-200 min-h-[520px]',
        isOver
          ? 'border-primary/50 bg-primary/5 shadow-lg'
          : 'border-surface-container bg-surface-container-lowest soft-shadow',
      ].join(' ')}
    >
      {/* Column header */}
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 flex-shrink-0">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${column.accent}`} />
        <h3 className={`text-xs font-bold uppercase tracking-widest ${column.headerColor}`}>
          {column.label}
        </h3>
        <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${column.countBg}`}>
          {tasks.length}
        </span>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-surface-container mb-3 flex-shrink-0" />

      {/* Cards */}
      <div className="px-3 pb-3 space-y-2.5 flex-1">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isDragging={activeId === task.id}
            onRaiseConflict={onRaiseConflict}
            currentUserId={currentUserId}
            isLeader={isLeader}
          />
        ))}

        {tasks.length === 0 && (
          <div
            className={[
              'flex flex-col items-center justify-center h-24 rounded-lg border border-dashed',
              'text-xs text-outline transition-colors duration-200',
              isOver ? 'border-primary/40 text-primary bg-primary/5' : 'border-surface-container',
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
export default function KanbanBoard({ projectId, currentUserId, embedMode = false, isLeader = false }) {
  const { tasks, loading, error, refetch } = useTasks(projectId)
  const [localTasks, setLocalTasks] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showConflict, setShowConflict] = useState(false)
  const [conflictTask, setConflictTask] = useState(null)
  const [members, setMembers] = useState([])
  const [filters, setFilters] = useState({ member: 'all', status: 'all', dueDate: 'all' })

  // Synchronize local tasks state
  useEffect(() => {
    console.log('KanbanBoard useEffect [tasks]: setting localTasks to:', tasks)
    setLocalTasks(tasks || [])
  }, [tasks])

  // Fetch project members for filter bar and create modal
  useEffect(() => {
    if (!projectId) return

    if (projectId.startsWith('demo')) {
      const mockMembers = [
        {
          id: 'mock-dev-user-id',
          name: 'Alex Rivera (You)',
          avatar_url: '',
          github_username: 'Kazuha-san',
        },
        {
          id: 'member-2',
          name: 'Sarah Chen',
          avatar_url: '',
          github_username: 'sarahchen',
        },
        {
          id: 'member-3',
          name: 'Marcus Vance',
          avatar_url: '',
          github_username: 'marcusv',
        },
      ]
      setMembers(mockMembers)
      return
    }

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
    const list = Array.isArray(localTasks) ? localTasks : []
    console.log('KanbanBoard filteredTasks useMemo: list is:', list)
    return list.filter((task) => {
      if (filters.member !== 'all' && task.assigned_to !== filters.member) return false
      if (filters.status !== 'all' && task.status !== filters.status) return false
      if (!matchesDueFilter(task, filters.dueDate)) return false
      return true
    })
  }, [localTasks, filters])

  // Group filtered tasks by column
  const tasksByStatus = useMemo(() => {
    const list = Array.isArray(filteredTasks) ? filteredTasks : []
    return COLUMNS.reduce((acc, col) => {
      acc[col.id] = list.filter((t) => t.status === col.id)
      return acc
    }, {})
  }, [filteredTasks])

  const activeTask = useMemo(() => localTasks.find((t) => t.id === activeId), [localTasks, activeId])

  // Update task status in Supabase (Realtime will sync the UI automatically)
  const updateTaskStatus = useCallback(async (taskId, newStatus) => {
    if (projectId.startsWith('demo')) {
      // Instantly update task locally for high-fidelity interactive simulation!
      setLocalTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
      )
      return
    }
    try {
      await tasksApi.updateStatus(taskId, newStatus)
    } catch (err) {
      console.error('Failed to update task status:', err)
      alert('Failed to update task status. You must be the assignee of this task or the project leader.')
    }
  }, [projectId])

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
          <svg className="w-8 h-8 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-outline animate-pulse font-medium">Loading tasks…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="bg-error-container border border-error/30 rounded-xl px-6 py-5 text-center max-w-sm">
          <p className="text-sm font-bold text-error mb-1">Failed to load tasks</p>
          <p className="text-xs text-error/70 mb-4 font-medium">{error}</p>
          <button
            onClick={refetch}
            className="text-xs font-semibold text-error border border-error/30 hover:bg-error/10 rounded-lg px-4 py-2 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex flex-col h-full ${embedMode ? '' : 'min-h-screen'} bg-background relative overflow-hidden`}>
      {/* Background Gradient Blobs for depth */}
      {!embedMode && (
        <>
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-10 blur-[100px] z-0"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-10 blur-[100px] z-0"></div>
        </>
      )}

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      {!embedMode ? (
        <header className="fixed top-0 left-0 w-full h-[64px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
          <div>
            <h1 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="text-primary">📋</span>
              Task Manager
            </h1>
            <p className="text-xs text-outline mt-0.5 font-medium">
              {localTasks.length} task{localTasks.length !== 1 ? 's' : ''} · drag cards to update status
            </p>
          </div>

          <div className="flex items-center gap-4 mr-36 relative z-50">
            <button
              id="open-create-task-btn"
              type="button"
              onClick={() => setShowCreate(true)}
              hidden={!isLeader}
              className="flex items-center gap-2 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim rounded-lg px-4 py-2.5 transition-all shadow-md flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New Task
            </button>
          </div>
        </header>
      ) : (
        <div className="flex items-center justify-between py-2 border-b border-surface-container/60 mb-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
              📋 Task Manager
            </h2>
            <p className="text-xs text-outline font-medium mt-0.5">
              {localTasks.length} task{localTasks.length !== 1 ? 's' : ''} · drag cards to update status
            </p>
          </div>
          {isLeader && (
            <button
              id="open-create-task-btn"
              type="button"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 text-xs font-semibold text-on-primary bg-primary hover:scale-[1.02] active:scale-[0.98] rounded-lg px-4 py-2 transition-transform shadow-md"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New Task
            </button>
          )}
        </div>
      )}

      {/* ── Filter bar ───────────────────────────────────────────────────────── */}
      {!embedMode ? (
        <div className="fixed top-[64px] left-0 w-full z-40 bg-background/80 backdrop-blur-xl border-b border-surface-container px-6 py-3">
          <div className="max-w-7xl mx-auto">
            <FilterBar
              members={members}
              filters={filters}
              onFilterChange={handleFilterChange}
              onClear={clearFilters}
            />
          </div>
        </div>
      ) : (
        <div className="bg-surface-container-lowest border border-surface-container rounded-xl p-3.5 mb-6 shadow-sm">
          <FilterBar
            members={members}
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={clearFilters}
          />
        </div>
      )}

      {/* ── Kanban columns ───────────────────────────────────────────────────── */}
      <main className={`flex-1 overflow-auto ${embedMode ? 'pt-0' : 'pt-40'} z-10 relative`}>
        <div className={`max-w-7xl mx-auto ${embedMode ? 'px-0 py-0' : 'px-4 sm:px-6 py-6'}`}>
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
                  currentUserId={currentUserId}
                  isLeader={isLeader}
                />
              ))}
            </div>

            {/* Drag overlay — floating card shown while dragging */}
            <DragOverlay dropAnimation={null}>
              {activeTask ? (
                <div className="rotate-1 scale-105 opacity-100 shadow-2xl pointer-events-none rounded-lg">
                  <TaskCard task={activeTask} isDragging={false} currentUserId={currentUserId} isLeader={isLeader} />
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
          tasks={localTasks}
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
