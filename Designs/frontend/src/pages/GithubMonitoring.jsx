import DashboardLayout from '../components/DashboardLayout'

const heatmap = [
  { name: 'Sarah',  days: [0,2,4,1,3,0,2], total: 29 },
  { name: 'David',  days: [1,1,0,2,2,1,0], total: 13 },
  { name: 'Marcus', days: [3,4,2,1,0,0,0], total: 30 },
  { name: 'Elena',  days: [0,0,1,2,4,3,1], total: 34 },
]

const prs = [
  { title: 'Implement JWT Authentication', author: 'Elena', status: 'Open', statusColor: 'bg-[#d5e3fc] text-[#0052cc]', dot: 'bg-[#0052cc]', updated: '2 hrs ago' },
  { title: 'Refactor Data Pipeline for ML Model', author: 'Marcus', status: 'Merged', statusColor: 'bg-[#f3e8ff] text-[#6b21a8] border border-[#e9d5ff]', icon: 'done_all', updated: 'Yesterday' },
  { title: 'Draft: Initial Setup for Webhooks', author: 'David', status: 'Closed', statusColor: 'bg-[#e2e7ff] text-[#464555] border border-[#c7c4d8]', icon: 'block', updated: '3 days ago', strikethrough: true },
]

export default function GithubMonitoring() {
  return (
    <DashboardLayout title="AcademicFlow">
      <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-[#131b2e]">GitHub Monitoring Panel</h2>
            <p className="text-base text-[#515f74] mt-1">Real-time academic project repository analytics.</p>
          </div>
          <div className="flex items-center gap-3 bg-[#f2f3ff] border border-[#c7c4d8] rounded-full px-4 py-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ba1a1a] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ba1a1a]" />
            </span>
            <span className="text-sm font-medium text-[#464555]">12 Open Issues</span>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Commit Heatmap */}
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-8 flex flex-col border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#515f74]">grid_on</span>
              7-Day Commit Activity
            </h3>
            <div className="space-y-5 flex-1">
              {heatmap.map((row, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-20 text-sm font-medium text-[#515f74] truncate">{row.name}</div>
                  <div className="flex gap-1 flex-1">
                    {row.days.map((heat, j) => (
                      <div key={j} className={`h-8 flex-1 rounded-sm heat-${heat}`} title={`${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][j]}: ${heat * 2} commits`} />
                    ))}
                  </div>
                  <div className="w-10 text-right text-sm font-semibold text-[#131b2e]">{row.total}</div>
                </div>
              ))}
              <div className="flex gap-1 ml-24 mt-2">
                {['M','T','W','T','F','S','S'].map((d, i) => (
                  <div key={i} className="flex-1 text-center text-[10px] text-[#777587]">{d}</div>
                ))}
              </div>
            </div>
          </div>

          {/* Doc Health */}
          <div className="col-span-1 md:col-span-4 flex flex-col gap-6">
            <div className="bg-white rounded-xl p-6 border border-[#c7c4d8] shadow-sm flex-1">
              <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#515f74]">description</span>
                Documentation Health
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-[#f2f3ff] rounded-lg border border-[#c7c4d8]">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#30a14e]">check_circle</span>
                    <span className="text-base font-medium text-[#131b2e]">README.md</span>
                  </div>
                  <span className="text-xs font-bold text-[#515f74] bg-white rounded px-2 py-1 border border-[#c7c4d8]">Up to date</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-[#ffdad6] rounded-lg border border-[#ffb4ab]">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#ba1a1a]">warning</span>
                    <span className="text-base font-medium text-[#93000a]">API_DOCS.md</span>
                  </div>
                  <span className="text-xs font-bold text-[#ba1a1a] bg-white rounded px-2 py-1 border border-[#ffb4ab]">Outdated</span>
                </div>
              </div>
            </div>
          </div>

          {/* Pull Requests */}
          <div className="bg-white rounded-xl p-6 col-span-1 md:col-span-12 border border-[#c7c4d8] shadow-sm">
            <h3 className="text-xl font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#515f74]">call_merge</span>
              Recent Pull Requests
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#c7c4d8]">
                    {['PR Title','Author','Status','Updated'].map((h, i) => (
                      <th key={i} className={`pb-3 text-xs font-bold text-[#515f74] uppercase tracking-wider ${i === 3 ? 'text-right' : ''}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c7c4d8]">
                  {prs.map((pr, i) => (
                    <tr key={i}>
                      <td className={`py-4 text-base font-medium ${pr.strikethrough ? 'line-through text-[#777587]' : 'text-[#131b2e]'}`}>{pr.title}</td>
                      <td className="py-4 text-sm text-[#515f74]">{pr.author}</td>
                      <td className="py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${pr.statusColor}`}>
                          {pr.dot && <span className={`w-1.5 h-1.5 rounded-full ${pr.dot}`} />}
                          {pr.icon && <span className="material-symbols-outlined text-sm">{pr.icon}</span>}
                          {pr.status}
                        </span>
                      </td>
                      <td className="py-4 text-sm text-[#515f74] text-right">{pr.updated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between pt-2 border-t border-[#c7c4d8]">
          <p className="text-sm text-[#515f74] flex items-center gap-2">
            <span className="material-symbols-outlined text-base">schedule</span>
            Last updated 5 minutes ago
          </p>
          <button className="flex items-center gap-2 px-3 py-1.5 rounded bg-white border border-[#c7c4d8] hover:bg-[#f2f3ff] transition-colors text-[#4f46e5] text-sm font-semibold">
            <span className="material-symbols-outlined text-lg">refresh</span>
            Refresh
          </button>
        </footer>
      </div>
    </DashboardLayout>
  )
}
