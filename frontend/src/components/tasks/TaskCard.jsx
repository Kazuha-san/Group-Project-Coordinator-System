import { useDraggable } from '@dnd-kit/core'

const STATUS_CONFIG = {
  todo:        { label: 'To Do',       classes: 'bg-slate-700/80 text-slate-300' },
  in_progress: { label: 'In Progress', classes: 'bg-blue-900/60 text-blue-300'  },
  done:        { label: 'Done',        classes: 'bg-green-900/60 text-green-300' },
}

function formatDate(dateStr) {
  if (!dateStr) return null
  // Parse as local date to avoid UTC offset shifting the day
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isOverdue(dateStr) {
  if (!dateStr) return false
  const [y, m, d] = dateStr.split('-').map(Number)
  const due = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due < today
}

/**
 * TaskCard — individual draggable task card.
 * @param {{ task: object, isDragging: boolean }} props
 */
export default function TaskCard({ task, isDragging }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: task.id,
    data: { status: task.status },
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  const badge = STATUS_CONFIG[task.status] || STATUS_CONFIG.todo
  const overdue = task.status !== 'done' && isOverdue(task.due_date)
  const formattedDate = formatDate(task.due_date)

  const avatarLetter = task.users?.name?.charAt(0)?.toUpperCase() || '?'

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={[
        'bg-slate-800 border rounded-lg p-4 cursor-grab active:cursor-grabbing select-none',
        'transition-all duration-150 group',
        isDragging
          ? 'opacity-40 border-slate-600'
          : 'border-slate-700/50 hover:border-slate-500/70 hover:shadow-lg hover:shadow-black/30 hover:-translate-y-0.5',
      ].join(' ')}
    >
      {/* Top row: avatar + status badge */}
      <div className="flex items-center justify-between mb-3">
        {task.users?.avatar_url ? (
          <img
            src={task.users.avatar_url}
            alt={task.users.name || 'Assignee'}
            className="w-8 h-8 rounded-full ring-2 ring-slate-600 object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white ring-2 ring-slate-600 flex-shrink-0">
            {avatarLetter}
          </div>
        )}

        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${badge.classes}`}>
          {badge.label}
        </span>
      </div>

      {/* Title */}
      <p className="text-sm font-semibold text-slate-100 leading-snug mb-1 line-clamp-2">
        {task.title}
      </p>

      {/* Assignee name */}
      {task.users?.name && (
        <p className="text-xs text-slate-500 mb-2 truncate">{task.users.name}</p>
      )}

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-slate-500 mb-2 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Due date */}
      {formattedDate && (
        <p className={`text-xs mb-3 flex items-center gap-1 ${overdue ? 'text-red-400 font-medium' : 'text-slate-500'}`}>
          <span>{overdue ? '⚠' : '📅'}</span>
          <span>{overdue ? `Overdue · ${formattedDate}` : formattedDate}</span>
        </p>
      )}

      {/* Raise Conflict — stub */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          // TODO: wire to conflict system
          alert('Conflict system coming soon!')
        }}
        className="w-full text-xs text-amber-400/80 border border-amber-400/20 bg-amber-400/5 hover:bg-amber-400/10 hover:text-amber-300 hover:border-amber-400/40 rounded-md py-1.5 transition-all duration-150 font-medium"
      >
        ⚡ Raise Conflict
      </button>
    </div>
  )
}
