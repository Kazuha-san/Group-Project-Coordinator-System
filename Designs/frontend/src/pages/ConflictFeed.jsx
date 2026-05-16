import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'

const conflicts = [
  {
    id: 1, severity: 'Critical Block', severityColor: 'bg-[#ffdad6] text-[#93000a]', severityIcon: 'error',
    barColor: 'bg-[#ba1a1a]', tag: 'Resource Allocation', time: '2 hours ago',
    person1: 'Sarah J.', person2: 'David M.',
    icon: 'sync_problem', iconStyle: 'solid',
    title: 'Spectrometer Scheduling Overlap',
    desc: 'Both teams have booked Equipment A4 for the final synthesis phase.',
    btnStyle: 'bg-[#3525cd] hover:bg-[#4f46e5] text-white',
  },
  {
    id: 2, severity: 'Minor Delay', severityColor: 'bg-[#ffdbcc] text-[#7b2f00]', severityIcon: 'warning',
    barColor: 'bg-[#a44100]', tag: 'Deliverables', time: 'Yesterday, 4:15 PM',
    person1: 'Elena K.', person2: 'Group 4',
    icon: 'arrow_forward', iconStyle: 'dashed',
    title: 'Literature Review Submission Late',
    desc: 'Awaiting Section 3 from Elena to compile the final document.',
    btnStyle: 'bg-transparent border border-[#777587] hover:border-[#3525cd] text-[#3525cd]',
  },
]

export default function ConflictFeed() {
  const navigate = useNavigate()

  return (
    <DashboardLayout title="Conflict Feed">
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h2 className="text-4xl font-bold text-[#131b2e] mb-1">Priority Stream</h2>
              <p className="text-lg text-[#464555]">Active coordination blocks and team conflicts.</p>
            </div>
            <button className="hidden sm:flex px-4 py-2 border border-[#c7c4d8] rounded-lg text-sm font-medium text-[#131b2e] hover:bg-[#f2f3ff] items-center gap-2">
              <span className="material-symbols-outlined text-lg">filter_list</span>Filter
            </button>
          </div>

          <div className="flex flex-col gap-6">
            {conflicts.map(c => (
              <article key={c.id} className="bg-white border border-[#c7c4d8] rounded-xl shadow-sm overflow-hidden relative group hover:shadow-md transition-shadow">
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${c.barColor}`} />
                <div className="p-6 pl-8 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${c.severityColor}`}>
                        <span className="material-symbols-outlined text-sm mr-1">{c.severityIcon}</span>
                        {c.severity}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dae2fd] text-[#131b2e]">{c.tag}</span>
                    </div>
                    <span className="text-sm text-[#464555]">{c.time}</span>
                  </div>

                  <div className="flex items-center gap-4 py-2">
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 rounded-full border-2 border-white bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        {c.person1.split(' ').map(w => w[0]).join('')}
                      </div>
                      <span className="text-xs font-medium text-[#131b2e]">{c.person1}</span>
                    </div>
                    <div className="flex-1 flex items-center justify-center relative">
                      <div className={`w-full absolute top-1/2 left-0 ${c.iconStyle === 'dashed' ? 'border-t-2 border-dashed border-[#c7c4d8]' : 'h-px bg-[#c7c4d8]'}`} />
                      <div className="bg-white px-2 z-10 text-[#777587]">
                        <span className="material-symbols-outlined">{c.icon}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 rounded-full border-2 border-white bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm shadow-sm">
                        {c.person2.split(' ').map(w => w[0]).join('')}
                      </div>
                      <span className="text-xs font-medium text-[#131b2e]">{c.person2}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#c7c4d8]">
                    <div>
                      <h3 className="text-xl font-semibold text-[#131b2e]">{c.title}</h3>
                      <p className="text-base text-[#464555] mt-1 line-clamp-1">{c.desc}</p>
                    </div>
                    <button onClick={() => navigate(`/conflicts/${c.id}`)} className={`shrink-0 font-semibold py-2 px-6 rounded-lg transition-colors text-sm ${c.btnStyle}`}>
                      View Details
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {/* Empty State */}
            <div className="mt-6 py-12 flex flex-col items-center justify-center text-center border-2 border-dashed border-[#c7c4d8] rounded-xl bg-white">
              <div className="w-16 h-16 bg-[#eaedff] text-[#3525cd] rounded-full flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-3xl">task_alt</span>
              </div>
              <h3 className="text-2xl font-semibold text-[#131b2e] mb-2">Clean Slate</h3>
              <p className="text-lg text-[#464555] max-w-sm">No active conflicts. Your team is in sync and workflows are nominal.</p>
            </div>
          </div>
        </div>
      </main>
    </DashboardLayout>
  )
}
