import { useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'

const members = [
  { name: 'Dr. Sarah Jenkins', email: 's.jenkins@academic.edu', handle: '@sarahj-research', role: 'Project Leader', roleColor: 'bg-[#a44100] text-[#ffd2be]', initials: 'SJ', isLeader: true },
  { name: 'Michael Rodriguez', email: 'm.rodriguez@student.edu', handle: '@mrod-dev', role: 'Researcher', roleColor: 'bg-[#dae2fd] text-[#464555]', initials: 'MR' },
  { name: 'David Chen', email: 'd.chen@student.edu', handle: '@davidchen-data', role: 'Data Analyst', roleColor: 'bg-[#dae2fd] text-[#464555]', initials: 'DC' },
]

export default function TeamManagement() {
  const [showInvite, setShowInvite] = useState(false)
  const [search, setSearch] = useState('')

  return (
    <DashboardLayout title="Academic Portal">
      <div className="p-8 max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-bold text-[#131b2e]">Team Directory</h1>
            <p className="text-base text-[#464555] mt-1">Manage project access and roles for Academic Alpha.</p>
          </div>
          <button onClick={() => setShowInvite(true)} className="bg-[#3525cd] text-white rounded-full py-2 px-5 text-sm font-semibold flex items-center gap-2 hover:bg-[#4f46e5] transition-colors">
            <span className="material-symbols-outlined text-lg">add</span>
            Invite Member
          </button>
        </div>

        {/* Team Table */}
        <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[#c7c4d8] bg-[#f2f3ff]/50">
            <div className="col-span-5 text-xs font-bold text-[#515f74] uppercase tracking-wider">Member</div>
            <div className="col-span-3 text-xs font-bold text-[#515f74] uppercase tracking-wider">Role</div>
            <div className="col-span-4 text-xs font-bold text-[#515f74] uppercase tracking-wider text-right">Actions</div>
          </div>

          {members.map((m, i) => (
            <div key={i} className="grid grid-cols-12 gap-4 items-center px-6 py-5 border-b border-[#c7c4d8] last:border-0 hover:bg-[#f2f3ff] transition-colors">
              <div className="col-span-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm border border-[#c7c4d8]">
                  {m.initials}
                </div>
                <div>
                  <p className="text-base font-semibold text-[#131b2e]">{m.name}</p>
                  <p className="text-sm text-[#464555]">{m.email}</p>
                  <p className="text-xs text-[#777587] mt-0.5">{m.handle}</p>
                </div>
              </div>
              <div className="col-span-3 flex items-center">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${m.roleColor}`}>{m.role}</span>
              </div>
              <div className="col-span-4 flex justify-end gap-2">
                {m.isLeader ? (
                  <button className="px-3 py-1.5 text-xs font-bold text-[#3525cd] hover:bg-[#e2dfff]/10 rounded-md transition-colors">Transfer Role</button>
                ) : (
                  <>
                    <button className="px-3 py-1.5 text-xs font-bold text-[#515f74] hover:bg-[#dae2fd] rounded-md transition-colors">Edit</button>
                    <button className="px-3 py-1.5 text-xs font-bold text-[#ba1a1a] hover:bg-[#ffdad6]/50 rounded-md transition-colors">Remove</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-[#283044]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-[480px] overflow-hidden border border-[#c7c4d8] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#c7c4d8] bg-[#faf8ff]">
              <h3 className="text-xl font-semibold text-[#131b2e]">Invite to Project Alpha</h3>
              <button onClick={() => setShowInvite(false)} className="text-[#464555] hover:bg-[#f2f3ff] p-1.5 rounded-full transition-colors">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 bg-[#faf8ff]">
              <div>
                <label className="block text-xs font-bold text-[#515f74] mb-2">Search Users</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#777587]">search</span>
                  <input className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg pl-10 pr-4 py-2.5 text-base text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-shadow" placeholder="Name, email, or GitHub handle..." type="text" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
              </div>
              {search && (
                <div className="mt-2 bg-[#faf8ff] rounded-xl p-3 border border-[#e2dfff] flex items-center justify-between hover:bg-[#f2f3ff] cursor-pointer transition-colors shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm">EW</div>
                    <div>
                      <p className="text-sm font-semibold text-[#131b2e]">Emma Watson</p>
                      <p className="text-xs text-[#464555]">e.watson@academic.edu</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[#3525cd]">check_circle</span>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-end gap-3">
              <button onClick={() => setShowInvite(false)} className="px-4 py-2 text-sm font-medium text-[#515f74] hover:bg-[#f2f3ff] rounded-lg transition-colors">Cancel</button>
              <button onClick={() => setShowInvite(false)} className="px-5 py-2 text-sm font-semibold bg-[#3525cd] text-white rounded-lg hover:bg-[#4f46e5] shadow-sm transition-all">Send Invitation</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
