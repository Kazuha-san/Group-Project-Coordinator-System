import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

function formatConflictDate(value) {
  if (!value) return 'Unknown'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ConflictFeedPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { conflictList } = useApp()

  const sortedConflicts = [...conflictList].sort((a, b) => {
    const aResolved = a.status === 'resolved' ? 1 : 0
    const bResolved = b.status === 'resolved' ? 1 : 0
    return aResolved - bResolved
  })

  return (
    <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in">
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
          {sortedConflicts.length > 0 ? (
            sortedConflicts.map(c => {
              const isResolved = c.status === 'resolved'
              const title = c.title || (c.ticketNumber ? `Conflict ${c.ticketNumber}` : 'Conflict')

              return (
                <article key={c.id} className={`bg-white border border-[#c7c4d8] rounded-xl shadow-sm overflow-hidden relative group hover:shadow-md transition-shadow ${isResolved ? 'opacity-80' : ''}`}>
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${c.barColor}`} />
                  <div className={`pl-8 ${isResolved ? 'p-4 flex items-center gap-4' : 'p-6 flex flex-col gap-4'}`}>
                    {isResolved ? (
                      <>
                        <div className="min-w-0 flex-1 flex items-center gap-3">
                          <p className="text-sm font-semibold text-[#131b2e] truncate">{title}</p>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#e6f8ee] text-[#0f7a4b] shrink-0">Resolved</span>
                          {c.ticketNumber ? <span className="text-xs text-[#777587] shrink-0">{c.ticketNumber}</span> : null}
                        </div>
                        <button onClick={() => navigate(`${location.pathname.replace(/\/$/, '')}/${c.id}`)} className="shrink-0 font-semibold py-2 px-4 rounded-lg transition-colors text-sm bg-[#f2f3ff] hover:bg-[#e7e9ff] text-[#3525cd]">
                          View
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-2">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${c.severityColor}`}>
                              <span className="material-symbols-outlined text-sm mr-1">{c.severityIcon}</span>
                              {c.severity}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dae2fd] text-[#131b2e]">{c.tag}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-[#464555]">{c.time}</span>
                          </div>
                        </div>

                        <div className="mt-2">
                          <p className="text-lg font-semibold text-[#131b2e] mb-1 truncate">{title}</p>
                          {c.ticketNumber ? <p className="text-sm text-[#777587]">{c.ticketNumber}</p> : null}
                        </div>

                        {c.type === 'task_conflict' ? (
                          <div className="bg-[#f8f9ff] rounded-xl border border-[#e2e7ff] p-4 flex flex-col gap-3 py-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-1">From</p>
                                <p className="text-sm font-semibold text-[#131b2e]">{c.person1?.name || 'Member request'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-1">Task</p>
                                <p className="text-sm font-semibold text-[#131b2e]">{c.task?.title || 'Task-related issue'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#777587] mb-1">Date</p>
                                <p className="text-sm font-semibold text-[#131b2e]">{formatConflictDate(c.created_at)}</p>
                              </div>
                            </div>
                            <p className="text-sm text-[#464555]">{c.desc}</p>
                          </div>
                        ) : (
                          <div className="flex items-center gap-4 py-2">
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-12 h-12 rounded-full border-2 border-white bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                                {c.person1.initials}
                              </div>
                              <span className="text-xs font-medium text-[#131b2e]">{c.person1.name}</span>
                            </div>
                            <div className="flex-1 flex items-center justify-center relative">
                              <div className={`w-full absolute top-1/2 left-0 ${c.iconStyle === 'dashed' ? 'border-t-2 border-dashed border-[#c7c4d8]' : 'h-px bg-[#c7c4d8]'}`} />
                              <div className="bg-white px-2 z-10 text-[#777587]">
                                <span className="material-symbols-outlined">{c.icon}</span>
                              </div>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-12 h-12 rounded-full border-2 border-white bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm shadow-sm">
                                {c.person2.initials}
                              </div>
                              <span className="text-xs font-medium text-[#131b2e]">{c.person2.name}</span>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#c7c4d8]">
                          <div className="min-w-0 flex-1" />
                          <button onClick={() => navigate(`${location.pathname.replace(/\/$/, '')}/${c.id}`)} className="shrink-0 font-semibold py-2 px-6 rounded-lg transition-colors text-sm bg-[#3525cd] hover:bg-[#4f46e5] text-white">
                            View Details
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              )
            })
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-center border-2 border-dashed border-[#c7c4d8] rounded-xl bg-white">
              <div className="w-16 h-16 bg-[#eaedff] text-[#3525cd] rounded-full flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-3xl">task_alt</span>
              </div>
              <h3 className="text-2xl font-semibold text-[#131b2e] mb-2">Clean Slate</h3>
              <p className="text-lg text-[#464555] max-w-sm">No additional conflicts. Your team is in sync.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

