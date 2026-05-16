import { useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import CreateTaskModal from '../components/CreateTaskModal'

const columns = [
  {
    id: 'todo', title: 'To Do', count: 4,
    countColor: 'bg-[#dae2fd] text-[#464555]',
    cards: [
      { id: 1, tag: 'Research', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Compile literature review on hybrid learning models', due: 'Oct 12', assignee: 'AK', hasConflict: true, overdue: false },
      { id: 2, tag: 'Setup', tagColor: 'bg-[#a44100] text-[#ffd2be]', title: 'Provision staging server for new dashboard', due: 'Oct 15', assignee: 'MT', hasConflict: false, overdue: false },
      { id: 3, tag: 'Design', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Create wireframes for mobile navigation flow', due: 'Oct 18', assignee: 'ER', hasConflict: false, overdue: false },
      { id: 4, tag: 'Docs', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Update API documentation for v2 endpoints', due: 'Oct 22', assignee: 'DC', hasConflict: false, overdue: false },
    ]
  },
  {
    id: 'inprogress', title: 'In Progress', count: 2,
    countColor: 'bg-[#e2dfff] text-[#3323cc]',
    cards: [
      { id: 5, tag: 'Evaluation', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Draft mid-term assessment criteria matrix', due: 'Yesterday (Overdue)', assignee: 'SJ', hasConflict: true, overdue: true },
      { id: 6, tag: 'Backend', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Implement JWT authentication module', due: 'Oct 16', assignee: 'MJ', hasConflict: false, overdue: false },
    ]
  },
  {
    id: 'done', title: 'Done', count: 12,
    countColor: 'bg-[#dae2fd] text-[#464555]',
    cards: [
      { id: 7, tag: 'Planning', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Finalize syllabus structure for Fall semester', due: 'Oct 01', assignee: 'SJ', hasConflict: false, overdue: false, done: true },
      { id: 8, tag: 'Research', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Submit ethics review board application', due: 'Sep 28', assignee: 'AK', hasConflict: false, overdue: false, done: true },
    ]
  },
]

export default function KanbanBoard() {
  const [showCreateTask, setShowCreateTask] = useState(false)

  return (
    <DashboardLayout title="Professional Hybrid">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-8 py-5 border-b border-[#c7c4d8] bg-[#faf8ff] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#131b2e]">Professional Hybrid</h1>
            <p className="text-sm text-[#464555]">Q3 Academic Evaluation Implementation</p>
          </div>
          <button
            onClick={() => setShowCreateTask(true)}
            className="bg-[#3525cd] hover:bg-[#4f46e5] text-white px-6 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap"
          >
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
            <button className="px-3 py-1 rounded-full bg-[#4f46e5] text-white text-sm font-medium hover:bg-[#3525cd] transition-colors">Active</button>
            <button className="px-3 py-1 rounded-full border border-[#c7c4d8] text-[#464555] text-sm font-medium hover:bg-[#f2f3ff] transition-colors">Blocked</button>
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
              <div key={col.id} className="w-[340px] flex flex-col bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] h-full max-h-full">
                {/* Column Header */}
                <div className="p-4 border-b border-[#c7c4d8] flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-[#131b2e]">{col.title}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.countColor}`}>{col.count}</span>
                  </div>
                  <button className="text-[#777587] hover:text-[#131b2e] transition-colors">
                    <span className="material-symbols-outlined">more_horiz</span>
                  </button>
                </div>

                {/* Cards */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {col.cards.map(card => (
                    <div
                      key={card.id}
                      className={`bg-white border rounded shadow-sm p-4 hover:shadow transition-shadow cursor-pointer
                        ${card.overdue ? 'border-[#3525cd] border-2 -rotate-1 drag-shadow' : 'border-[#c7c4d8]'}
                        ${card.done ? 'opacity-70' : ''}
                      `}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${card.tagColor}`}>{card.tag}</span>
                        {card.hasConflict && (
                          <button className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded transition-colors" title="Raise Conflict">
                            <span className="material-symbols-outlined text-base">warning</span>
                          </button>
                        )}
                      </div>
                      <h4 className={`text-base font-medium text-[#131b2e] mb-3 ${card.done ? 'line-through text-[#777587]' : ''}`}>{card.title}</h4>
                      <div className="flex justify-between items-center">
                        <div className={`flex items-center gap-1.5 ${card.overdue ? 'text-[#ba1a1a]' : 'text-[#777587]'}`}>
                          <span className="material-symbols-outlined text-base">{card.done ? 'check_circle' : 'calendar_today'}</span>
                          <span className="text-xs font-bold">{card.due}</span>
                        </div>
                        <div className="flex -space-x-2">
                          <div className="h-6 w-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-[10px] font-bold border border-white z-10">
                            {card.assignee}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {col.id === 'inprogress' && (
                    <div className="bg-[#dae2fd] border-2 border-dashed border-[#c7c4d8] rounded h-32 opacity-50" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showCreateTask && <CreateTaskModal onClose={() => setShowCreateTask(false)} />}
    </DashboardLayout>
  )
}
