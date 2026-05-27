import { useApp } from '@/contexts/AppContext'

export default function ProgressDashboard() {
  const { dashboardStats, upcomingDeadlines } = useApp()
  const {
    tasksCompleted,
    totalTasks,
    activeBlockers,
    commitsThisWeek,
    overallProgress,
    statusCounts = {}
  } = dashboardStats

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Page Header — New Milestone button removed per instruction */}
      <div>
        <h2 className="text-4xl font-bold text-[#131b2e]">Overview</h2>
        <p className="text-base text-[#464555] mt-1">Track milestone progress and team velocity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#f2f3ff] rounded-lg text-[#3525cd]">
              <span className="material-symbols-outlined fill">task_alt</span>
            </div>
            <span className="text-xs font-bold text-[#515f74] bg-[#d5e3fc]/50 px-2 py-1 rounded-full">{totalTasks || 0} total</span>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{tasksCompleted}</p>
            <p className="text-sm font-medium text-[#464555]">Tasks Completed</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#ffdad6] rounded-lg text-[#93000a]">
              <span className="material-symbols-outlined fill">warning</span>
            </div>
            <span className="text-xs font-bold text-[#ba1a1a] bg-[#ffdad6]/50 px-2 py-1 rounded-full">Action Req</span>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{activeBlockers}</p>
            <p className="text-sm font-medium text-[#464555]">Active Blockers</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-[#a44100] rounded-lg text-[#ffd2be]">
              <span className="material-symbols-outlined fill">commit</span>
            </div>
          </div>
          <div>
            <p className="text-4xl font-bold text-[#131b2e]">{commitsThisWeek}</p>
            <p className="text-sm font-medium text-[#464555]">Commits this week</p>
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Progress */}
        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 md:col-span-2 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-[#131b2e]">Project Progression</h3>
            <button className="text-[#3525cd] hover:bg-[#f2f3ff] p-2 rounded-full transition-colors">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
          <div className="flex-1 flex flex-col justify-center">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-[#464555]">Overall Completion</span>
              <span className="text-sm font-semibold text-[#3525cd]">{overallProgress}%</span>
            </div>
            <div className="w-full bg-[#e2e7ff] rounded-full h-3 mb-8 overflow-hidden">
              <div className="bg-[#3525cd] h-3 rounded-full transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                <p className="text-xs font-bold text-[#464555] mb-1 uppercase">To Do</p>
                <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.todo || 0}</p>
              </div>
              <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                <p className="text-xs font-bold text-[#464555] mb-1 uppercase">In Progress</p>
                <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.in_progress || 0}</p>
              </div>
              <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Done</p>
                <p className="text-xl font-semibold text-[#131b2e]">{statusCounts.done || 0}</p>
              </div>
              <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Total Tasks</p>
                <p className="text-xl font-semibold text-[#131b2e]">{totalTasks || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-[#c7c4d8]">
            <h3 className="text-xl font-semibold text-[#131b2e]">Upcoming Deadlines</h3>
          </div>
          <ul className="flex-1 divide-y divide-[#c7c4d8]/50">
            {upcomingDeadlines.length > 0 ? upcomingDeadlines.map((d, i) => (
              <li key={i} className="p-4 hover:bg-[#f2f3ff] transition-colors flex gap-4 items-start cursor-pointer">
                <div className={`flex flex-col items-center justify-center min-w-[3rem] rounded-lg p-2 ${d.urgent ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#e2e7ff] text-[#131b2e]'}`}>
                  <span className="text-xs font-bold uppercase">{d.month}</span>
                  <span className="text-xl font-semibold leading-none mt-1">{d.day}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#131b2e]">{d.title}</p>
                  <p className="text-xs text-[#464555] mt-1">{d.team}</p>
                </div>
              </li>
            )) : (
              <li className="p-6 text-sm font-medium text-[#464555]">No upcoming deadlines found.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

