import { useApp } from '@/contexts/AppContext'

export default function TimelineView() {
  const { upcomingDeadlines, dashboardStats } = useApp()
  const { overallProgress, activeBlockers } = dashboardStats

  const today = new Date()
  const currentMonthName = today.toLocaleString('default', { month: 'long' })
  const currentYear = today.getFullYear()
  const currentMonthShort = today.toLocaleString('default', { month: 'short' })

  // Calendar calculations
  const year = today.getFullYear()
  const month = today.getMonth() // 0-indexed
  const activeDay = today.getDate()

  // First day of current month
  const firstDayIndex = new Date(year, month, 1).getDay() // 0 = Sunday, 1 = Monday...
  // Convert firstDayIndex so Monday is 0, Sunday is 6
  const startDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1

  const totalDays = new Date(year, month + 1, 0).getDate()
  const prevMonthTotalDays = new Date(year, month, 0).getDate()

  // Build the 42 cells grid
  const cells = []

  // 1. Prev month padding days
  for (let i = startDay - 1; i >= 0; i--) {
    cells.push({
      dayNum: prevMonthTotalDays - i,
      isCurrentMonth: false,
      isToday: false,
      deadlines: []
    })
  }

  // 2. Current month days
  for (let i = 1; i <= totalDays; i++) {
    const dayDeadlines = upcomingDeadlines.filter(d => 
      d.month.toLowerCase() === currentMonthShort.toLowerCase() && 
      Number(d.day) === i
    )
    cells.push({
      dayNum: i,
      isCurrentMonth: true,
      isToday: i === activeDay,
      deadlines: dayDeadlines
    })
  }

  // 3. Next month padding days
  const remainingCells = 42 - cells.length
  for (let i = 1; i <= remainingCells; i++) {
    cells.push({
      dayNum: i,
      isCurrentMonth: false,
      isToday: false,
      deadlines: []
    })
  }

  return (
    <div className="flex-1 p-4 md:p-8 grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-7xl mx-auto w-full items-start animate-fade-in">
      {/* Calendar Section */}
      <div className="lg:col-span-3 flex flex-col gap-6">
        {/* Calendar Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-3xl font-semibold text-[#131b2e]">{currentMonthName} {currentYear}</h3>
            <p className="text-base text-[#515f74] mt-1">Timeline & key milestone delivery schedule.</p>
          </div>
          <div className="flex items-center gap-2 bg-white rounded-lg border border-[#c7c4d8] p-1 shadow-sm">
            <button className="p-2 hover:bg-[#f2f3ff] rounded-md transition-colors"><span className="material-symbols-outlined">chevron_left</span></button>
            <button className="px-4 py-2 text-sm font-semibold hover:bg-[#f2f3ff] rounded-md transition-colors text-[#131b2e]">Today</button>
            <button className="p-2 hover:bg-[#f2f3ff] rounded-md transition-colors"><span className="material-symbols-outlined">chevron_right</span></button>
          </div>
        </div>

        {/* The Grid */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden">
          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-[#c7c4d8] bg-[#f2f3ff]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div key={d} className="py-3 text-center text-sm font-bold text-[#515f74]">{d}</div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 auto-rows-[120px] bg-[#faf8ff]">
            {cells.map((cell, idx) => {
              const cellClass = `border-r border-b border-[#c7c4d8] p-2 text-sm relative transition-colors ${
                cell.isCurrentMonth ? 'text-[#131b2e]' : 'text-[#515f74]/40'
              } ${cell.isToday ? 'bg-[#eaedff]/40 font-bold' : ''}`

              return (
                <div key={idx} className={cellClass}>
                  <div className="flex justify-between items-start">
                    {cell.isToday ? (
                      <span className="w-6 h-6 rounded-full bg-[#3525cd] text-white flex items-center justify-center font-bold">
                        {cell.dayNum}
                      </span>
                    ) : (
                      <span>{cell.dayNum}</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-col gap-1 overflow-y-auto max-h-[85px] no-scrollbar">
                    {cell.deadlines.map((deadline, dIdx) => (
                      <div
                        key={dIdx}
                        title={`${deadline.title} - ${deadline.team}`}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate ${
                          deadline.urgent 
                            ? 'bg-[#ffdad6] text-[#93000a] border-l-2 border-[#ba1a1a]' 
                            : 'bg-[#dae2fd] text-[#131b2e] border-l-2 border-[#3525cd]'
                        }`}
                      >
                        {deadline.title}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Summary Sidebar */}
      <div className="lg:col-span-1 flex flex-col gap-6">
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6">
          <h4 className="text-xl font-semibold text-[#131b2e] mb-4">Upcoming Deadlines</h4>
          <div className="flex flex-col gap-4">
            {upcomingDeadlines.length > 0 ? upcomingDeadlines.slice(0, 3).map((d, idx) => (
              <div key={idx} className="flex gap-3 items-start group">
                <div className="flex flex-col items-center min-w-[40px]">
                  <span className="text-xs font-bold text-[#515f74] uppercase">{d.month}</span>
                  <span className={`text-xl font-semibold ${d.urgent ? 'text-[#ba1a1a]' : 'text-[#3525cd]'}`}>{d.day}</span>
                </div>
                <div className="flex-1 pb-4 border-b border-[#c7c4d8] group-last:border-0 group-last:pb-0">
                  <h5 className="text-sm font-semibold text-[#131b2e]">{d.title}</h5>
                  <p className="text-xs text-[#515f74] mt-1">{d.team}</p>
                </div>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#515f74]">
                No upcoming deadlines found.
              </div>
            )}
          </div>
        </div>

        {/* Mini Project Stats Card */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#e2dfff]/40 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
          <h4 className="text-xl font-semibold text-[#131b2e] mb-2">Project Health</h4>
          <p className="text-sm text-[#515f74] mb-4">{activeBlockers > 0 ? `${activeBlockers} blocker${activeBlockers === 1 ? '' : 's'} need attention.` : 'No active blockers detected.'}</p>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-[#131b2e]">Tasks Completed</span>
                <span className="text-[#3525cd]">{overallProgress}%</span>
              </div>
              <div className="w-full bg-[#eaedff] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#3525cd] h-1.5 rounded-full transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

