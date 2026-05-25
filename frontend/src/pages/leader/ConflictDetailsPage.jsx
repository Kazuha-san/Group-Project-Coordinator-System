import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

export default function ConflictDetailsPage() {
  const navigate = useNavigate()
  const { conflictId } = useParams()
  const { getConflictById, resolveConflict, updateConflictStatus, dashboardStats, sendConflictMessage, user: currentUser } = useApp()
  const { showToast } = useToast()

  const conflict = getConflictById(conflictId)

  // Local state for interactive thread
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [resolution, setResolution] = useState('')
  const [notes, setNotes] = useState('')

  // Initialize messages based on conflict parties
  useEffect(() => {
    if (conflict) {
      setMessages([
        {
          id: 1,
          sender: conflict.person1.name,
          initials: conflict.person1.initials,
          text: `I've run the performance analysis. The current approach with the ${conflict.tag} is causing issues.`,
          time: '10:30 AM',
          isMe: false
        },
        {
          id: 2,
          sender: conflict.person2.name,
          initials: conflict.person2.initials,
          text: `But we agreed on this user flow and layout aesthetic! Striping it back affects overall visual balance.`,
          time: '10:45 AM',
          isMe: false
        }
      ])
    }
  }, [conflict])

  if (!conflict) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-12 text-center">
        <span className="material-symbols-outlined text-6xl text-[#ba1a1a] mb-4">error</span>
        <h3 className="text-2xl font-bold text-[#131b2e] mb-2">Conflict Ticket Not Found</h3>
        <p className="text-base text-[#464555] mb-6">The conflict ticket you are trying to view does not exist or has been deleted.</p>
        <button onClick={() => navigate(-1)} className="px-6 py-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white rounded-lg font-medium text-sm">
          Go Back
        </button>
      </div>
    )
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    const msg = {
      id: Date.now(),
      sender: currentUser?.name || 'Coordinator',
      initials: currentUser?.name
        ? currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
        : 'CO',
      text: newMessage,
      time: 'Just now',
      isMe: true
    }

    setMessages(prev => [...prev, msg])
    setNewMessage('')

    try {
      await sendConflictMessage(conflict.id, newMessage)
      showToast('Message sent to the thread!', 'success')
    } catch {
      showToast('Failed to send message. Shown locally only.', 'error')
    }
  }

  const handleSaveDraft = () => {
    showToast('Draft resolution saved!', 'info')
  }

  const handleSubmitResolution = async () => {
    if (!resolution || resolution === 'Select an action...') {
      showToast('Please select a resolution action first.', 'error')
      return
    }

    try {
      await resolveConflict(conflict.id, resolution, notes)
      showToast('Conflict resolved successfully!', 'success')
      navigate(-1)
    } catch (err) {
      showToast('Failed to resolve conflict.', 'error')
    }
  }

  return (
    <div className="flex-1 p-4 md:p-8 max-w-[1440px] mx-auto w-full animate-fade-in font-['Inter']">
      {/* Breadcrumbs & Header */}
      <div className="mb-6">
        <nav aria-label="Breadcrumb" className="flex text-[#464555] text-sm mb-2">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <button onClick={() => navigate(-1)} className="inline-flex items-center hover:text-[#3525cd] transition-colors">Conflict Feed</button>
            </li>
            <li>
              <div className="flex items-center">
                <span className="material-symbols-outlined text-sm mx-1">chevron_right</span>
                <span className="text-[#131b2e]">Ticket #{conflict.id}</span>
              </div>
            </li>
          </ol>
        </nav>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h2 className="text-[36px] leading-[44px] tracking-[-0.02em] font-bold text-[#131b2e] mb-2">{conflict.title}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[12px] leading-[16px] tracking-[0.05em] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${conflict.severityColor}`}>
                <span className="material-symbols-outlined text-[14px]">{conflict.severityIcon}</span> {conflict.severity}
              </span>
              <span className="bg-[#dae2fd] text-[#131b2e] text-[12px] leading-[16px] tracking-[0.05em] font-semibold px-2.5 py-0.5 rounded-full">{conflict.tag}</span>
              <span className="text-[#464555] text-[14px]">Reported {conflict.time}</span>
            </div>
          </div>
          <button className="bg-[#eaedff] text-[#3525cd] hover:bg-[#e2e7ff] text-[14px] font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors border border-[#c7c4d8]">
            <span className="material-symbols-outlined">edit</span>
            Edit Details
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Column */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* People Involved & Original Complaint */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4">Involved Parties</h3>
            <div className="flex flex-wrap gap-6 mb-6">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-2 border-[#faf8ff] bg-[#4f46e5] text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                    {conflict.person1.initials}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-[#dae2fd] rounded-full p-0.5 border border-[#faf8ff]">
                    <span className="material-symbols-outlined text-[12px] text-[#515f74]">record_voice_over</span>
                  </div>
                </div>
                <div>
                  <p className="text-[14px] font-medium text-[#131b2e]">{conflict.person1.name}</p>
                  <p className="text-[14px] text-[#464555]">Reporter • Developer</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full border-2 border-[#faf8ff] bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                  {conflict.person2.initials}
                </div>
                <div>
                  <p className="text-[14px] font-medium text-[#131b2e]">{conflict.person2.name}</p>
                  <p className="text-[14px] text-[#464555]">Collaborator</p>
                </div>
              </div>
            </div>
            
            <h3 className="text-[14px] font-medium text-[#131b2e] mb-2">Original Complaint</h3>
            <blockquote className="bg-[#f2f3ff] border-l-4 border-[#515f74] p-4 rounded-r-lg text-[16px] text-[#464555] italic">
              "{conflict.desc}"
            </blockquote>
          </div>

          {/* AI Resolution Hub */}
          <div className="bg-[#eaedff] rounded-xl border border-[#c3c0ff] p-6">
            <div className="flex items-center gap-2 mb-4 text-[#3525cd]">
              <span className="material-symbols-outlined fill" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
              <h3 className="text-[20px] font-semibold">AI Resolution Hub</h3>
            </div>
            <p className="text-[16px] text-[#464555] mb-6 italic">
              Based on project documentation and similar past conflicts, this appears to be a standard alignment issue on {conflict.tag}. Consider mediating a compromise or implementing technical guardrails.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#ffffff] p-4 rounded-lg border border-[#c7c4d8] shadow-sm hover:shadow transition-shadow">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-[14px] font-medium text-[#131b2e]">Mediation Compromise</h4>
                  <span className="material-symbols-outlined text-[#3525cd]">lightbulb</span>
                </div>
                <p className="text-[14px] text-[#464555] mb-3">Schedule a 30-min sync to agree on compromise specifications for this milestone block.</p>
                <button
                  onClick={() => {
                    setResolution('Schedule Mediation Meeting');
                    showToast('Applied recommendation!', 'info');
                  }}
                  className="text-[#3525cd] text-[12px] font-semibold flex items-center gap-1 hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">task_alt</span> Apply Suggestion
                </button>
              </div>
              <div className="bg-[#ffffff] p-4 rounded-lg border border-[#c7c4d8] shadow-sm hover:shadow transition-shadow">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-[14px] font-medium text-[#131b2e]">Define Constraints</h4>
                  <span className="material-symbols-outlined text-[#3525cd]">balance</span>
                </div>
                <p className="text-[14px] text-[#464555] mb-3">Formally establish explicit criteria and requirements to resolve ongoing disagreements.</p>
                <button
                  onClick={() => {
                    setResolution('Enforce Technical Constraints');
                    showToast('Applied recommendation!', 'info');
                  }}
                  className="text-[#3525cd] text-[12px] font-semibold flex items-center gap-1 hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">task_alt</span> Apply Suggestion
                </button>
              </div>
            </div>
          </div>

          {/* Coordinator Action Panel */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4">Coordinator Action</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold tracking-[0.05em] text-[#131b2e] mb-1" htmlFor="decision">Proposed Resolution</label>
                <select
                  id="decision"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full bg-[#ffffff] border border-[#c7c4d8] rounded-lg px-3 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] outline-none"
                >
                  <option value="">Select an action...</option>
                  <option value="Schedule Mediation Meeting">Schedule Mediation Meeting</option>
                  <option value="Enforce Technical Constraints">Enforce Technical Constraints</option>
                  <option value="Request Alternative Designs">Request Alternative Designs</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold tracking-[0.05em] text-[#131b2e] mb-1" htmlFor="notes">Internal Notes</label>
                <textarea
                  id="notes"
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add private notes for the audit trail..."
                  className="w-full bg-[#ffffff] border border-[#c7c4d8] rounded-lg px-3 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] placeholder:text-[#464555] outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={handleSaveDraft} className="px-4 py-2 text-[14px] font-medium text-[#464555] bg-[#faf8ff] hover:bg-[#f2f3ff] rounded-lg transition-colors border border-[#c7c4d8]">Save Draft</button>
                <button onClick={handleSubmitResolution} className="px-4 py-2 text-[14px] font-medium text-[#ffffff] bg-[#3525cd] hover:bg-[#3323cc] rounded-lg transition-colors">Submit Resolution</button>
              </div>
            </div>
          </div>

          {/* Communication Thread */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm flex flex-col h-[400px]">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4">Discussion</h3>
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-3 ${msg.isMe ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm ${msg.isMe ? 'bg-[#3525cd]' : 'bg-[#4f46e5]'}`}>
                    {msg.initials}
                  </div>
                  <div className={`p-3 rounded-lg rounded-tl-none max-w-[80%] ${msg.isMe ? 'bg-[#4f46e5] text-[#dad7ff]' : 'bg-[#f2f3ff]'}`}>
                    <div className={`flex justify-between items-baseline mb-1 ${msg.isMe ? 'flex-row-reverse' : ''}`}>
                      <span className={`text-[12px] font-semibold tracking-[0.05em] ${msg.isMe ? 'text-white' : 'text-[#131b2e]'}`}>{msg.sender}</span>
                      <span className={`text-[10px] text-xs ${msg.isMe ? 'text-white/80 mr-2' : 'text-[#464555] ml-2'}`}>{msg.time}</span>
                    </div>
                    <p className={`text-[14px] ${msg.isMe ? 'text-white' : 'text-[#464555]'}`}>{msg.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="relative mt-auto">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="w-full bg-[#eaedff] border border-[#c7c4d8] rounded-full pl-4 pr-12 py-2 text-[16px] text-[#131b2e] focus:ring-[#3525cd] focus:border-[#3525cd] outline-none"
              />
              <button type="submit" className="absolute right-2 top-1/2 transform -translate-y-1/2 text-[#3525cd] hover:text-[#3323cc] p-1 rounded-full">
                <span className="material-symbols-outlined">send</span>
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Audit Trail */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[20px] font-semibold text-[#131b2e] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">history</span>
              Audit Trail
            </h3>
            <div className="relative border-l border-[#c7c4d8] ml-3 space-y-6">
              <div className="relative pl-6">
                <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-[#3525cd] ring-4 ring-[#faf8ff]"></span>
                <div className="text-[14px] font-medium text-[#131b2e]">Ticket Created</div>
                <div className="text-[14px] text-[#464555]">by {conflict.person1.name} • Reported {conflict.time}</div>
              </div>
              
              <div className="relative pl-6">
                <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-[#515f74] ring-4 ring-[#faf8ff]"></span>
                <div className="text-[14px] font-medium text-[#131b2e]">{conflict.person2.name} added to discussion</div>
                <div className="text-[14px] text-[#464555]">System • Automated Action</div>
              </div>
              
              <div className="relative pl-6">
                <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-[#515f74] ring-4 ring-[#faf8ff]"></span>
                <div className="text-[14px] font-medium text-[#131b2e]">AI Summary Generated</div>
                <div className="text-[14px] text-[#464555]">System • Automated Action</div>
              </div>
              
              <div className="relative pl-6">
                <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-[#777587] ring-4 ring-[#faf8ff]"></span>
                <div className="text-[14px] font-medium text-[#464555]">Pending Coordinator Review</div>
                <div className="text-[14px] text-[#464555]">Current Status: {conflict.status}</div>
              </div>
            </div>
          </div>

          {/* Quick Stats Card */}
          <div className="bg-[#ffffff] rounded-xl border border-[#c7c4d8] p-6 shadow-sm">
            <h3 className="text-[14px] font-medium text-[#131b2e] mb-4 uppercase tracking-wider text-[#464555]">Project Health Context</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[14px] mb-1">
                  <span className="text-[#131b2e]">Milestone Progress</span>
                  <span className="text-[#3525cd] font-medium">{dashboardStats.overallProgress}%</span>
                </div>
                <div className="w-full bg-[#e2e7ff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#3525cd] h-2 rounded-full transition-all duration-1000" style={{width: `${dashboardStats.overallProgress}%`}}></div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-[#f2f3ff] rounded-lg">
                <span className="material-symbols-outlined text-[#515f74]">group</span>
                <div>
                  <div className="text-[12px] font-semibold tracking-[0.05em] text-[#131b2e]">Team Morale Score</div>
                  <div className="text-[14px] text-[#464555]">Average (3.8/5)</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

