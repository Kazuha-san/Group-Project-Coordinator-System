import { useApp } from '@/contexts/AppContext'

export default function TimelineManagement() {
  const { activeProjectId, getProjectById, timelineMembers, activityTimeline, dashboardStats, upcomingDeadlines } = useApp()
  const project = getProjectById(activeProjectId)
  const nextDeadline = upcomingDeadlines[0]
  const daysRemaining = nextDeadline?.days_remaining
  const overallProgress = dashboardStats.overallProgress || 0

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Hero Progress */}
      <section className="glass-panel rounded-xl p-8 shadow-sm border border-[#c7c4d8] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-3/4 h-96 bg-gradient-to-bl from-[#dae2fd]/50 to-transparent rounded-bl-full pointer-events-none -z-10" />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
          <div>
            <span className="text-xs font-bold text-[#3525cd] uppercase tracking-wider mb-1 block">Project Timeline</span>
            <h2 className="text-4xl font-bold text-[#131b2e]">{project?.name || 'Current Project'}</h2>
            <p className="text-base text-[#515f74] mt-2 max-w-2xl">{project?.description || 'Milestones and task activity for this workspace.'}</p>
          </div>
          {nextDeadline && (
            <div className={`${nextDeadline.urgent ? 'bg-[#ffdad6] text-[#93000a] pulse-alert' : 'bg-[#e2e7ff] text-[#131b2e]'} px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 shadow-sm whitespace-nowrap`}>
              <span className="material-symbols-outlined text-sm">timer</span>
              {daysRemaining >= 0 ? `Days remaining: ${daysRemaining}` : 'Deadline passed'}
            </div>
          )}
        </div>
        <div className="relative pt-4 pb-2">
          <div className="flex justify-between text-xs font-bold text-[#515f74] mb-2">
            <span>Started</span><span className="text-[#3525cd]">{overallProgress}% Overall</span><span>Complete</span>
          </div>
          <div className="h-4 w-full bg-[#e2e7ff] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#3525cd] to-[#4d44e3] rounded-full progress-glow transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
          </div>
        </div>
      </section>

      {/* Member Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {timelineMembers.length > 0 ? timelineMembers.map((m, i) => (
          <div key={i} className="glass-panel rounded-xl p-6 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="relative w-24 h-24 mb-4">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" fill="none" r="45" stroke="#f2f3ff" strokeWidth="8" />
                <circle className="transition-all duration-1000" cx="50" cy="50" fill="none" r="45" stroke={m.stroke} strokeDasharray="283" strokeDashoffset={m.offset} strokeLinecap="round" strokeWidth="8" />
              </svg>
              <div className="w-16 h-16 rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 border-2 border-white bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm">{m.initials}</div>
            </div>
            <h3 className="text-xl font-semibold text-[#131b2e]">{m.name}</h3>
            <p className="text-sm text-[#515f74] mb-3">{m.role}</p>
            <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${m.statusColor}`}>
              {m.blocked && <span className="material-symbols-outlined text-xs">warning</span>}
              {m.status}
            </div>
          </div>
        )) : (
          <div className="md:col-span-3 rounded-xl border border-dashed border-[#c7c4d8] bg-white p-8 text-center text-[#515f74]">
            Team timeline appears once members are added to this project.
          </div>
        )}
      </section>

      {/* Activity Timeline */}
      <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8 border-b border-[#c7c4d8] pb-4">
          <h3 className="text-2xl font-semibold text-[#131b2e]">Recent Activity</h3>
          <button className="text-[#3525cd] text-sm font-semibold hover:underline flex items-center gap-1">View All <span className="material-symbols-outlined text-sm">arrow_forward</span></button>
        </div>
        <div className="space-y-8">
          {activityTimeline.length > 0 ? activityTimeline.map((item, i) => (
            <div key={i} className="flex gap-4">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 shadow-sm ${item.iconBg}`}>
                <span className="material-symbols-outlined text-lg">{item.icon}</span>
              </div>
              <div className={`flex-1 p-4 rounded-xl border shadow-sm ${item.urgent ? 'border-[#ffdad6] bg-white' : 'border-[#c7c4d8] bg-[#faf8ff]'}`}>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-base font-semibold text-[#131b2e]">{item.title}</h4>
                  <time className="text-xs font-bold text-[#515f74]">{item.time}</time>
                </div>
                <p className="text-sm text-[#515f74]">{item.desc}</p>
              </div>
            </div>
          )) : (
            <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-6 text-sm text-[#515f74]">
              No recent task or conflict activity found.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

