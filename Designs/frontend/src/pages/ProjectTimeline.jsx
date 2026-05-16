import DashboardLayout from '../components/DashboardLayout'

const members = [
  { name: 'Sarah Chen', role: 'Backend Lead', initials: 'SC', pct: 90, stroke: '#4f46e5', offset: 28, status: '90% Tasks Complete', statusColor: 'bg-[#eaedff] text-[#464555]' },
  { name: 'Marcus Johnson', role: 'Data Analyst', initials: 'MJ', pct: 60, stroke: '#a44100', offset: 113, status: 'Blocked: API Access', statusColor: 'bg-[#a44100]/10 text-[#a44100]', blocked: true },
  { name: 'Elena Rodriguez', role: 'UX Specialist', initials: 'ER', pct: 75, stroke: '#3525cd', offset: 70, status: '75% Tasks Complete', statusColor: 'bg-[#eaedff] text-[#464555]' },
]

const timeline = [
  { icon: 'check_circle', iconBg: 'bg-[#e2dfff] text-[#4f46e5]', title: 'Schema Finalized', time: '2 hours ago', desc: 'Sarah Chen approved the final v2 schema for the student records database.', urgent: false },
  { icon: 'comment', iconBg: 'bg-[#eaedff] text-[#464555]', title: 'Design Review Notes', time: 'Yesterday', desc: 'Elena added 3 comments regarding the accessibility of the new data tables.', urgent: false },
  { icon: 'report_problem', iconBg: 'bg-[#ffdad6] text-[#93000a]', title: 'API Blocker Reported', time: 'Yesterday', desc: 'Marcus Johnson reported authentication issues with the legacy grading API.', urgent: true },
]

export default function ProjectTimeline() {
  return (
    <DashboardLayout title="Project Timeline">
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        {/* Hero Progress */}
        <section className="glass-panel rounded-xl p-8 shadow-sm border border-[#c7c4d8] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-3/4 h-96 bg-gradient-to-bl from-[#dae2fd]/50 to-transparent rounded-bl-full pointer-events-none -z-10" />
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
            <div>
              <span className="text-xs font-bold text-[#3525cd] uppercase tracking-wider mb-1 block">Q3 Deliverable</span>
              <h2 className="text-4xl font-bold text-[#131b2e]">Data Architecture Overhaul</h2>
              <p className="text-base text-[#515f74] mt-2 max-w-2xl">Restructuring the primary student database to support the new analytics platform. Phase 2 currently underway.</p>
            </div>
            <div className="bg-[#ffdad6] text-[#93000a] px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 pulse-alert shadow-sm whitespace-nowrap">
              <span className="material-symbols-outlined text-sm">timer</span>
              Days remaining: 2
            </div>
          </div>
          <div className="relative pt-4 pb-2">
            <div className="flex justify-between text-xs font-bold text-[#515f74] mb-2">
              <span>Phase 1 (Complete)</span>
              <span className="text-[#3525cd] font-bold">78% Overall</span>
              <span>Phase 3 (Pending)</span>
            </div>
            <div className="h-4 w-full bg-[#e2e7ff] rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#3525cd] to-[#4d44e3] rounded-full progress-glow transition-all duration-1000 ease-out" style={{ width: '78%' }} />
            </div>
          </div>
        </section>

        {/* Member Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {members.map((m, i) => (
            <div key={i} className="glass-panel rounded-xl p-6 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
              <div className="absolute top-3 right-3 text-[#515f74] group-hover:text-[#3525cd] transition-colors">
                <span className="material-symbols-outlined">more_horiz</span>
              </div>
              <div className="relative w-24 h-24 mb-4">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="none" r="45" stroke="#f2f3ff" strokeWidth="8" />
                  <circle className="transition-all duration-1000 ease-out" cx="50" cy="50" fill="none" r="45" stroke={m.stroke} strokeDasharray="283" strokeDashoffset={m.offset} strokeLinecap="round" strokeWidth="8" />
                </svg>
                <div className="w-16 h-16 rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 border-2 border-white bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm">
                  {m.initials}
                </div>
              </div>
              <h3 className="text-xl font-semibold text-[#131b2e]">{m.name}</h3>
              <p className="text-sm text-[#515f74] mb-3">{m.role}</p>
              <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${m.statusColor}`}>
                {m.blocked && <span className="material-symbols-outlined text-xs">warning</span>}
                {m.status}
              </div>
            </div>
          ))}
        </section>

        {/* Activity Timeline */}
        <section className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 lg:p-8">
          <div className="flex justify-between items-center mb-8 border-b border-[#c7c4d8] pb-4">
            <h3 className="text-2xl font-semibold text-[#131b2e]">Recent Activity</h3>
            <button className="text-[#3525cd] text-sm font-semibold hover:underline flex items-center gap-1">
              View All <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
          <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-[#c7c4d8] before:via-[#c7c4d8] before:to-transparent">
            {timeline.map((item, i) => (
              <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-white shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10 ${item.iconBg}`}>
                  <span className="material-symbols-outlined text-lg">{item.icon}</span>
                </div>
                <div className={`w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border shadow-sm hover:shadow-md transition-shadow ${item.urgent ? 'border-[#ffdad6] bg-white' : 'border-[#c7c4d8] bg-[#faf8ff]'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xl font-semibold text-[#131b2e]">{item.title}</h4>
                    <time className="text-xs font-bold text-[#515f74]">{item.time}</time>
                  </div>
                  <p className="text-sm text-[#515f74]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}
