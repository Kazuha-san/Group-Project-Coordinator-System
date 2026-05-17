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
    'bg-surface-container-low border border-surface-container text-on-surface text-xs font-semibold rounded-lg px-3 py-2 ' +
    'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ' +
    'hover:border-outline transition-colors duration-150 cursor-pointer shadow-sm'

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Filter label */}
      <span className="text-xs font-bold text-outline uppercase tracking-wider hidden sm:block">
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
          className="text-xs text-primary hover:text-primary-fixed-dim border border-primary/20 hover:border-primary/40 bg-primary/5 hover:bg-primary/10 rounded-lg px-3 py-2 transition-all duration-150 font-bold shadow-sm"
        >
          ✕ Clear Filters
        </button>
      )}

      {/* Active filter indicator */}
      {hasActiveFilter && (
        <span className="text-xs text-outline font-medium">
          Showing filtered results
        </span>
      )}
    </div>
  )
}
