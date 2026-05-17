import { useDraggable } from '@dnd-kit/core'

const STATUS_CONFIG = {
  todo:        { label: 'To Do',       classes: 'bg-surface-container text-outline border border-surface-container-high' },
  in_progress: { label: 'In Progress', classes: 'bg-primary/10 text-primary border border-primary/20'  },
  done:        { label: 'Done',        classes: 'bg-secondary/10 text-secondary border border-secondary/20' },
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
 * @param {{ task: object, isDragging: boolean, currentUserId?: string, isLeader?: boolean }} props
 */
export default function TaskCard({ task, isDragging, onRaiseConflict, currentUserId, isLeader = false }) {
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
        'bg-surface-container-lowest border rounded-xl p-4 cursor-grab active:cursor-grabbing select-none',
        'transition-all duration-150 group soft-shadow',
        isDragging
          ? 'opacity-40 border-surface-container'
          : 'border-surface-container hover:border-primary/50 hover:shadow-lg hover:-translate-y-0.5',
      ].join(' ')}
    >
      {/* Top row: avatar + status badge */}
      <div className="flex items-center justify-between mb-3">
        {task.users?.avatar_url ? (
          <img
            src={task.users.avatar_url}
            alt={task.users.name || 'Assignee'}
            className="w-8 h-8 rounded-lg border border-outline-variant object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
            {avatarLetter}
          </div>
        )}

        <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${badge.classes}`}>
          {badge.label}
        </span>
      </div>

      {/* Title */}
      <p className="text-sm font-bold text-on-surface leading-snug mb-1 line-clamp-2">
        {task.title}
      </p>

      {/* Assignee name */}
      {task.users?.name && (
        <p className="text-xs text-outline font-semibold mb-2 truncate">{task.users.name}</p>
      )}

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-on-surface-variant mb-2 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Due date */}
      {formattedDate && (
        <p className={`text-xs mb-3 flex items-center gap-1 font-semibold ${overdue ? 'text-error' : 'text-outline'}`}>
          <span>{overdue ? '⚠' : '📅'}</span>
          <span>{overdue ? `Overdue · ${formattedDate}` : formattedDate}</span>
        </p>
      )}

      {/* Raise Conflict — stub */}
      {task.assigned_to === currentUserId && !isLeader && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onRaiseConflict?.(task)
          }}
          className="w-full text-xs text-tertiary font-bold border border-tertiary/20 bg-tertiary/5 hover:bg-tertiary/10 rounded-lg py-1.5 transition-all duration-150 flex items-center justify-center gap-1"
        >
          ⚡ Raise Conflict
        </button>
      )}
    </div>
  )
}
