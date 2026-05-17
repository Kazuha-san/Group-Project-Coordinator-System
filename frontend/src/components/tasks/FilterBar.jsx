/**
 * FilterBar — client-side filter controls for the Kanban board.
 *
 * Props:
 *   members      — array of { id, name, avatar_url }
 *   filters      — { member, status, dueDate }
 *   onFilterChange(key, value) — called when a filter changes
 *   onClear()    — resets all filters
 */
export default function FilterBar({ members, filters, onFilterChange, onClear }) {
  const hasActiveFilter =
    filters.member !== 'all' || filters.status !== 'all' || filters.dueDate !== 'all'

  const selectClass =
    'bg-slate-800 border border-slate-700/60 text-slate-300 text-xs rounded-lg px-3 py-2 ' +
    'focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 ' +
    'hover:border-slate-600 transition-colors duration-150 cursor-pointer'

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Filter label */}
      <span className="text-xs font-medium text-slate-500 uppercase tracking-wider hidden sm:block">
        Filter
      </span>

      {/* Member filter */}
      <select
        id="filter-member"
        value={filters.member}
        onChange={(e) => onFilterChange('member', e.target.value)}
        className={selectClass}
      >
        <option value="all">All Members</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>

      {/* Status filter */}
      <select
        id="filter-status"
        value={filters.status}
        onChange={(e) => onFilterChange('status', e.target.value)}
        className={selectClass}
      >
        <option value="all">All Statuses</option>
        <option value="todo">To Do</option>
        <option value="in_progress">In Progress</option>
        <option value="done">Done</option>
      </select>

      {/* Due date filter */}
      <select
        id="filter-due-date"
        value={filters.dueDate}
        onChange={(e) => onFilterChange('dueDate', e.target.value)}
        className={selectClass}
      >
        <option value="all">All Due Dates</option>
        <option value="today">Due Today</option>
        <option value="week">Due This Week</option>
        <option value="overdue">Overdue</option>
      </select>

      {/* Clear filters */}
      {hasActiveFilter && (
        <button
          type="button"
          id="clear-filters-btn"
          onClick={onClear}
          className="text-xs text-indigo-400 hover:text-indigo-300 border border-indigo-500/30 hover:border-indigo-400/50 bg-indigo-500/5 hover:bg-indigo-500/10 rounded-lg px-3 py-2 transition-all duration-150 font-medium"
        >
          ✕ Clear Filters
        </button>
      )}

      {/* Active filter indicator */}
      {hasActiveFilter && (
        <span className="text-xs text-slate-500">
          Showing filtered results
        </span>
      )}
    </div>
  )
}
