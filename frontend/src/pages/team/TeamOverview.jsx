import { useNavigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

export default function TeamOverview() {
  const { user, assignedTasksList, teamPerformance, githubSnapshot } = useApp()
  const navigate = useNavigate()

  const done = assignedTasksList.filter(task => task.status === 'Done' || task.done).length
  const total = assignedTasksList.length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const myPerformance = teamPerformance.find(member => member.isMe)
  const githubUsername = (user.github_username || '').toLowerCase()
  const userName = (user.name || '').toLowerCase()
  const myCommits = (githubSnapshot?.commits || []).filter(commit => {
    const authorLogin = (commit.author?.login || '').toLowerCase()
    const authorName = (commit.author?.name || '').toLowerCase()
    return (githubUsername && authorLogin === githubUsername) ||
      (userName && authorName.includes(userName))
  }).length

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h2 className="text-3xl font-semibold text-[#131b2e]">{user.name}</h2>
        <p className="text-base text-[#464555]">Personal Progress & Activity Overview</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 flex flex-col md:flex-row items-center justify-center gap-6 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#dae2fd] rounded-full opacity-50 blur-3xl" />
          <div className="relative w-64 h-64 flex items-center justify-center z-10">
            <svg className="w-full h-full" viewBox="0 0 120 120">
              <circle className="text-[#e2e7ff]" cx="60" cy="60" fill="none" r="54" stroke="currentColor" strokeWidth="8" />
              <circle className="text-[#3525cd] progress-ring__circle" cx="60" cy="60" fill="none" r="54" stroke="currentColor" strokeDasharray="339.292" strokeDashoffset={339.292 * (1 - pct / 100)} strokeLinecap="round" strokeWidth="8" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-[#131b2e]">{pct}%</span>
              <span className="text-sm font-medium text-[#464555]">Overall Progress</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 z-10 w-full md:w-auto">
            {[
              { icon: 'checklist', bg: 'bg-[#d5e3fc]', value: done, label: 'Tasks Completed' },
              { icon: 'commit', bg: 'bg-[#dae2fd]', value: myCommits, label: 'Code Commits' },
              { icon: 'military_tech', bg: 'bg-[#a44100]', value: myPerformance?.score || 0, label: 'Overall Score' }
            ].map((s, i) => (
              <div key={i} className="bg-[#faf8ff] border border-[#c7c4d8] rounded-lg p-4 flex items-center gap-4 min-w-[200px]">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-[#3525cd] ${s.bg}`}>
                  <span className="material-symbols-outlined">{s.icon}</span>
                </div>
                <div>
                  <div className="text-xl font-semibold text-[#131b2e]">{s.value}</div>
                  <div className="text-xs font-bold text-[#464555] uppercase">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-[#131b2e]">Active Tasks</h3>
            <button onClick={() => navigate('../tasks')} className="text-[#3525cd] text-xs font-bold">View All</button>
          </div>
          <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
            {assignedTasksList.length > 0 ? assignedTasksList.map((t, i) => (
              <div key={i} onClick={() => navigate('../tasks')} className="p-3 border border-[#c7c4d8] rounded-lg hover:shadow-sm transition-shadow bg-[#faf8ff] cursor-pointer">
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${t.priorityColor}`}>{t.priority}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#dae2fd] text-[#464555] flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${t.statusDot}`} />{t.status}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-[#131b2e] mb-1">{t.title}</h4>
                <p className="text-xs text-[#464555] truncate">{t.desc}</p>
              </div>
            )) : (
              <div className="p-4 rounded-lg border border-dashed border-[#c7c4d8] text-sm text-[#464555] bg-[#faf8ff]">
                No tasks assigned to you yet.
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-12 bg-white border border-[#c7c4d8] rounded-xl shadow-sm p-6">
          <div className="mb-4">
            <h3 className="text-xl font-semibold text-[#131b2e]">Team Performance</h3>
            <p className="text-sm text-[#464555]">Comparative scores across members.</p>
          </div>
          <div className="space-y-4">
            {teamPerformance.length > 0 ? teamPerformance.map((p, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className={`w-24 text-right text-sm font-medium truncate ${p.isMe ? 'text-[#3525cd] font-bold' : 'text-[#464555]'}`}>{p.name}</div>
                <div className="flex-1 h-6 bg-[#dae2fd] rounded-r-sm overflow-hidden">
                  <div className={`h-full rounded-r-sm transition-all duration-1000 ${p.isMe ? 'bg-[#3525cd]' : 'bg-[#c7c4d8]'}`} style={{ width: `${p.score}%` }} />
                </div>
                <div className={`w-8 text-sm font-medium ${p.isMe ? 'text-[#3525cd] font-bold' : 'text-[#464555]'}`}>{p.score}</div>
              </div>
            )) : (
              <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#faf8ff] p-4 text-sm text-[#464555]">
                Team performance appears here once members have tasks or GitHub activity.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

