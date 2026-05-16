import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'

export default function ConflictDetails() {
  const navigate = useNavigate()

  return (
    <DashboardLayout title="Conflict Feed">
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
        {/* Breadcrumb */}
        <nav className="flex text-sm text-[#464555] mb-4">
          <ol className="inline-flex items-center space-x-2">
            <li><button onClick={() => navigate('/conflicts')} className="hover:text-[#3525cd] transition-colors">Conflict Feed</button></li>
            <li><div className="flex items-center"><span className="material-symbols-outlined text-sm mx-1">chevron_right</span><span className="text-[#131b2e]">Ticket #4092</span></div></li>
          </ol>
        </nav>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-4xl font-bold text-[#131b2e] mb-2">Frontend Architecture Disagreement</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#ffdad6] text-[#93000a] text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">warning</span> Serious
              </span>
              <span className="bg-[#dae2fd] text-[#131b2e] text-xs font-bold px-2.5 py-0.5 rounded-full">Task Conflict</span>
              <span className="text-[#464555] text-sm">Reported 2 hours ago</span>
            </div>
          </div>
          <button className="bg-[#eaedff] text-[#3525cd] hover:bg-[#e2e7ff] text-sm font-semibold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors border border-[#c7c4d8]">
            <span className="material-symbols-outlined">edit</span>Edit Details
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Parties & Complaint */}
            <div className="bg-white rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4">Involved Parties</h3>
              <div className="flex flex-wrap gap-6 mb-6">
                {[
                  { initials: 'MJ', name: 'Marcus Johnson', sub: 'Reporter • Lead Developer' },
                  { initials: 'ER', name: 'Elena Rodriguez', sub: 'UI/UX Lead' },
                ].map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-[#4f46e5] text-white flex items-center justify-center font-bold border-2 border-white">{p.initials}</div>
                      {i === 0 && <div className="absolute -bottom-1 -right-1 bg-[#dae2fd] rounded-full p-0.5 border border-white"><span className="material-symbols-outlined text-xs text-[#515f74]">record_voice_over</span></div>}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#131b2e]">{p.name}</p>
                      <p className="text-xs text-[#464555]">{p.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
              <h3 className="text-sm font-semibold text-[#131b2e] mb-2">Original Complaint</h3>
              <blockquote className="bg-[#f2f3ff] border-l-4 border-[#515f74] p-4 rounded-r-lg text-base text-[#464555] italic">
                "Elena insists on using a custom styling solution that severely impacts rendering performance on the dashboard views. I've explained the technical constraints, but she is prioritizing visual consistency over application load times. We are at a standstill."
              </blockquote>
            </div>

            {/* AI Resolution Hub */}
            <div className="bg-[#eaedff] rounded-xl border border-[#c3c0ff] p-6">
              <div className="flex items-center gap-2 mb-4 text-[#3525cd]">
                <span className="material-symbols-outlined fill">auto_awesome</span>
                <h3 className="text-xl font-semibold">AI Resolution Hub</h3>
              </div>
              <p className="text-base text-[#464555] mb-6 italic">
                Based on project documentation and similar past conflicts, this appears to be a standard design vs. performance tradeoff issue. Consider mediating a compromise using a lightweight utility-first framework.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { title: 'Technical Compromise Session', icon: 'lightbulb', desc: 'Schedule a 30-min session to review Tailwind CSS as a middle ground for both performance and design needs.' },
                  { title: 'Reassign Priority Weights', icon: 'balance', desc: 'Formally document the dashboard view as a "Performance Critical" zone in the project charter to guide future decisions.' },
                ].map((s, i) => (
                  <div key={i} className="bg-white p-4 rounded-lg border border-[#c7c4d8] shadow-sm hover:shadow transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-sm font-semibold text-[#131b2e]">{s.title}</h4>
                      <span className="material-symbols-outlined text-[#3525cd]">{s.icon}</span>
                    </div>
                    <p className="text-sm text-[#464555] mb-3">{s.desc}</p>
                    <button className="text-[#3525cd] text-xs font-bold flex items-center gap-1 hover:underline">
                      <span className="material-symbols-outlined text-base">task_alt</span> Apply Suggestion
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Coordinator Action */}
            <div className="bg-white rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4">Coordinator Action</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#131b2e] mb-1">Proposed Resolution</label>
                  <select className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-base text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd]">
                    <option>Select an action...</option>
                    <option>Schedule Mediation Meeting</option>
                    <option>Enforce Technical Constraints</option>
                    <option>Request Alternative Designs</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#131b2e] mb-1">Internal Notes</label>
                  <textarea className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-base text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] placeholder:text-[#464555]" placeholder="Add private notes for the audit trail..." rows={3} />
                </div>
                <div className="flex justify-end gap-2">
                  <button className="px-4 py-2 text-sm font-semibold text-[#464555] bg-[#faf8ff] hover:bg-[#f2f3ff] rounded-lg border border-[#c7c4d8] transition-colors">Save Draft</button>
                  <button className="px-4 py-2 text-sm font-semibold text-white bg-[#3525cd] hover:bg-[#4f46e5] rounded-lg transition-colors">Submit Resolution</button>
                </div>
              </div>
            </div>

            {/* Discussion */}
            <div className="bg-white rounded-xl border border-[#c7c4d8] p-6 shadow-sm flex flex-col h-[400px]">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4">Discussion</h3>
              <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold shrink-0">MJ</div>
                  <div className="bg-[#f2f3ff] p-3 rounded-lg rounded-tl-none max-w-[80%]">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-xs font-bold text-[#131b2e]">Marcus J.</span>
                      <span className="text-xs text-[#464555] ml-2">10:30 AM</span>
                    </div>
                    <p className="text-sm text-[#464555]">I've run the Lighthouse scores, we are dropping below 60 on mobile due to the CSS overhead.</p>
                  </div>
                </div>
                <div className="flex gap-3 flex-row-reverse">
                  <div className="w-8 h-8 rounded-full bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold shrink-0">ER</div>
                  <div className="bg-[#4f46e5] text-white p-3 rounded-lg rounded-tr-none max-w-[80%]">
                    <div className="flex justify-between items-baseline mb-1 flex-row-reverse">
                      <span className="text-xs font-bold">Elena R.</span>
                      <span className="text-xs opacity-80 mr-2">10:45 AM</span>
                    </div>
                    <p className="text-sm">We agreed on a specific brand aesthetic. If we strip out the custom fonts and shadows, it looks like a generic template.</p>
                  </div>
                </div>
              </div>
              <div className="relative">
                <input className="w-full bg-[#eaedff] border border-[#c7c4d8] rounded-full pl-4 pr-12 py-2 text-base text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd]" placeholder="Type a message..." type="text" />
                <button className="absolute right-2 top-1/2 transform -translate-y-1/2 text-[#3525cd] hover:text-[#4f46e5] p-1 rounded-full">
                  <span className="material-symbols-outlined">send</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Audit Trail */}
            <div className="bg-white rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined">history</span>Audit Trail
              </h3>
              <div className="relative border-l border-[#c7c4d8] ml-3 space-y-6">
                {[
                  { color: 'bg-[#3525cd]', label: 'Ticket Created', sub: 'by Marcus J. • Today, 9:00 AM' },
                  { color: 'bg-[#515f74]', label: 'Elena R. added to discussion', sub: 'System • Today, 9:05 AM' },
                  { color: 'bg-[#515f74]', label: 'AI Summary Generated', sub: 'System • Today, 9:10 AM' },
                  { color: 'bg-[#777587]', label: 'Pending Coordinator Review', sub: 'Status Update', muted: true },
                ].map((e, i) => (
                  <div key={i} className="relative pl-6">
                    <span className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full ${e.color} ring-4 ring-white`} />
                    <div className={`text-sm font-semibold ${e.muted ? 'text-[#464555]' : 'text-[#131b2e]'}`}>{e.label}</div>
                    <div className="text-xs text-[#464555]">{e.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Project Health */}
            <div className="bg-white rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
              <h3 className="text-xs font-bold text-[#464555] mb-4 uppercase tracking-wider">Project Health Context</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-[#131b2e]">Milestone Progress</span>
                    <span className="text-[#3525cd] font-semibold">65%</span>
                  </div>
                  <div className="w-full bg-[#e2e7ff] rounded-full h-2">
                    <div className="bg-[#3525cd] h-2 rounded-full" style={{ width: '65%' }} />
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-[#f2f3ff] rounded-lg">
                  <span className="material-symbols-outlined text-[#515f74]">group</span>
                  <div>
                    <div className="text-xs font-bold text-[#131b2e]">Team Morale Score</div>
                    <div className="text-xs text-[#464555]">Average (3.2/5)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </DashboardLayout>
  )
}
