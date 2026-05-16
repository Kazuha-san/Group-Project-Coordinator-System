import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import CreateProjectWizard from '../components/CreateProjectWizard'

export default function CoordinatorDashboard() {
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [showGithubConnect, setShowGithubConnect] = useState(false)

  useEffect(() => {
    if (searchParams.get('new_user') === 'true') {
      setShowGithubConnect(true)
    }
  }, [searchParams])

  const handleGithubConnect = () => {
    setShowGithubConnect(false)
    searchParams.delete('new_user')
    setSearchParams(searchParams)
  }

  const handleGithubSkip = () => {
    setShowGithubConnect(false)
    searchParams.delete('new_user')
    setSearchParams(searchParams)
  }

  return (
    <DashboardLayout title="Senior Design Capstone">
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-4xl font-bold text-[#131b2e]">Overview</h2>
            <p className="text-base text-[#464555] mt-1">Track milestone progress and team velocity.</p>
          </div>
          <button
            onClick={() => setShowCreateProject(true)}
            className="bg-[#3525cd] hover:bg-[#3525cd]/90 text-white font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-all duration-200 flex items-center justify-center gap-2 w-full sm:w-auto self-start text-sm"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Milestone
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-[#f2f3ff] rounded-lg text-[#3525cd]">
                <span className="material-symbols-outlined fill">task_alt</span>
              </div>
              <span className="text-xs font-bold text-[#515f74] bg-[#d5e3fc]/50 px-2 py-1 rounded-full">+12%</span>
            </div>
            <div>
              <p className="text-4xl font-bold text-[#131b2e]">42</p>
              <p className="text-sm font-medium text-[#464555]">Tasks Completed</p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-[#ffdad6] rounded-lg text-[#93000a]">
                <span className="material-symbols-outlined fill">warning</span>
              </div>
              <span className="text-xs font-bold text-[#ba1a1a] bg-[#ffdad6]/50 px-2 py-1 rounded-full">Action Req</span>
            </div>
            <div>
              <p className="text-4xl font-bold text-[#131b2e]">3</p>
              <p className="text-sm font-medium text-[#464555]">Active Blockers</p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-[#a44100] rounded-lg text-[#ffd2be]">
                <span className="material-symbols-outlined fill">commit</span>
              </div>
            </div>
            <div>
              <p className="text-4xl font-bold text-[#131b2e]">128</p>
              <p className="text-sm font-medium text-[#464555]">Commits this week</p>
            </div>
          </div>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Alpha Release Progression */}
          <div className="bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-6 md:col-span-2 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-[#131b2e]">Alpha Release Progression</h3>
              <button className="text-[#3525cd] hover:bg-[#f2f3ff] p-2 rounded-full transition-colors">
                <span className="material-symbols-outlined">more_vert</span>
              </button>
            </div>
            <div className="flex-1 flex flex-col justify-center">
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-[#464555]">Overall Completion</span>
                <span className="text-sm font-semibold text-[#3525cd]">68%</span>
              </div>
              <div className="w-full bg-[#e2e7ff] rounded-full h-3 mb-8 overflow-hidden">
                <div className="bg-[#3525cd] h-3 rounded-full" style={{ width: '68%' }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                  <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Frontend</p>
                  <p className="text-xl font-semibold text-[#131b2e]">85%</p>
                </div>
                <div className="p-4 bg-[#faf8ff] rounded-lg border border-[#eaedff]">
                  <p className="text-xs font-bold text-[#464555] mb-1 uppercase">Backend API</p>
                  <p className="text-xl font-semibold text-[#131b2e]">42%</p>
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
              {[
                { month: 'Oct', day: '12', title: 'Database Schema Final', team: 'Backend Team', urgent: true },
                { month: 'Oct', day: '15', title: 'UI Mockups v2', team: 'Design Team', urgent: false },
                { month: 'Oct', day: '20', title: 'Mid-term Review', team: 'All Teams', urgent: false },
              ].map((d, i) => (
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
              ))}
            </ul>
          </div>
        </div>
      </div>

      {showCreateProject && <CreateProjectWizard onClose={() => setShowCreateProject(false)} />}

      {/* GitHub Connect Modal for New Users */}
      {showGithubConnect && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8 relative flex flex-col gap-4 animate-fade-in">
            <div className="flex justify-center mb-2">
              <div className="w-16 h-16 bg-[#f8fafc] border border-[#c7c4d8] rounded-2xl flex items-center justify-center shadow-sm">
                <img src="https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png" alt="GitHub" className="w-10 h-10 opacity-80" />
              </div>
            </div>
            
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-[#131b2e] mb-2">Connect GitHub</h2>
              <p className="text-sm text-[#464555] mb-6">
                Link your GitHub account to enable automatic commit tracking, pull request monitoring, and repository insights within ProjectSync.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={handleGithubConnect}
                className="w-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm shadow-sm"
              >
                Connect with GitHub
              </button>
              <button 
                onClick={handleGithubSkip}
                className="w-full bg-white border border-[#c7c4d8] text-[#464555] hover:bg-[#f2f3ff] hover:text-[#131b2e] font-semibold py-3 px-4 rounded-lg transition-colors text-sm"
              >
                Skip for now
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
