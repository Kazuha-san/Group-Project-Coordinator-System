import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

const PROJECT_TYPES = [
  { value: 'software', label: 'Software Development', icon: 'code', enabled: true },
  { value: 'research', label: 'Research', icon: 'science', enabled: true },
  { value: 'marketing', label: 'Marketing', icon: 'campaign', enabled: true },
  { value: 'sales', label: 'Sales / Business', icon: 'handshake', enabled: true },
  { value: 'other', label: 'Other', icon: 'category', enabled: false },
]

function getProjectTypeLabel(value, customValue) {
  if (value === 'other') return (customValue || 'Other').trim()
  return PROJECT_TYPES.find(type => type.value === value)?.label || value
}

// Pure string formatting; this component makes no AI calls.
// Returns the display paragraph shown to humans
function formatProjectForDisplay({ name, description, whatNeedsBuilt, projectType, deadline }) {
  const parts = []
  if (name) parts.push(`**${name}**`)
  if (description) parts.push(description.trim())
  if (whatNeedsBuilt) parts.push(`**What needs to be built:** ${whatNeedsBuilt.trim()}`)
  if (projectType) parts.push(`**Type:** ${projectType}`)
  if (deadline) parts.push(`**Deadline:** ${deadline}`)
  return parts.join('\n\n')
}

// Returns the structured JSON object passed to AI agents as context
function formatProjectForAI({ name, description, whatNeedsBuilt, projectType, deadline }) {
  const builtList = whatNeedsBuilt
    ? whatNeedsBuilt.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : []

  return {
    projectName: name || '',
    description: description || '',
    whatNeedsToBeBuilt: builtList,
    projectType: projectType || '',
    deadline: deadline || '',
  }
}

export default function CreateProjectWizard({ onClose }) {
  const { addProject } = useApp()
  const { showToast } = useToast()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    projectType: '',
    deadline: '',
  })
  const [whatNeedsBuilt, setWhatNeedsBuilt] = useState('')

  const update = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }


  const validateDetails = () => {
    if (!formData.name.trim()) {
      showToast('Project name is required', 'error')
      return false
    }
    if (!formData.projectType) {
      showToast('Project type is required', 'error')
      return false
    }
    if (!formData.deadline) {
      showToast('Project deadline is required', 'error')
      return false
    }
    return true
  }

  const handleCreate = async () => {
    setLoading(true)
    try {
      const typeLabel = getProjectTypeLabel(formData.projectType)

      // Format fields into display paragraph (no AI — pure string concat)
      const displayDescription = formatProjectForDisplay({
        name: formData.name.trim(),
        description: formData.description.trim(),
        whatNeedsBuilt,
        projectType: typeLabel,
        deadline: formData.deadline,
      })

      // Format fields into structured JSON for AI agents
      const aiContext = formatProjectForAI({
        name: formData.name.trim(),
        description: formData.description.trim(),
        whatNeedsBuilt,
        projectType: typeLabel,
        deadline: formData.deadline,
      })

      await addProject({
        name: formData.name.trim(),
        description: displayDescription,
        ai_context: aiContext,
        projectType: formData.projectType,
        deadline: formData.deadline,
        tasksCompleted: 0,
        totalTasks: 0,
        progress: 0,
      })
      showToast('Project created successfully!', 'success')
      onClose()
    } catch (err) {
      console.error('Project creation failed:', err)
      showToast(err.message || 'Failed to create project. Please verify inputs.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const progress = Math.round((step / 2) * 100)
  const stepTitles = ['Project Details', 'Review']

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-2xl relative flex flex-col overflow-hidden animate-slide-up max-h-[92vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-[#777587] hover:text-[#464555] z-10 p-2 rounded-full hover:bg-[#f2f3ff]">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>

        <div className="px-8 pt-8 pb-6 border-b border-[#c7c4d8]">
          <h2 className="text-2xl font-semibold text-[#131b2e] mb-4">Create New Project</h2>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#515f74]">Step {step} of 2: {stepTitles[step - 1]}</span>
            <span className="text-sm font-medium text-[#515f74]">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-[#e2e7ff] rounded-full overflow-hidden">
            <div className="h-full bg-[#3525cd] transition-all duration-300 rounded-full" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="p-8 flex-1 overflow-y-auto">
          {step === 1 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[#515f74]" htmlFor="projectName">Project Name</label>
                <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" id="projectName" placeholder="Enter project name" type="text" value={formData.name} onChange={e => update('name', e.target.value)} />
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]" htmlFor="projectDescription">Description</label>
                  <textarea
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                    id="projectDescription"
                    placeholder="What is the scope of this project?"
                    rows={3}
                    value={formData.description}
                    onChange={e => update('description', e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]">What needs to be built?</label>
                  <textarea
                    value={whatNeedsBuilt}
                    onChange={(e) => setWhatNeedsBuilt(e.target.value)}
                    placeholder="main features and deliverables"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                    rows={2}
                  />
                </div>

                <p className="text-xs text-[#777587] flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  These details are auto-formatted for AI context when you create the project.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[#515f74]">Project Type</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROJECT_TYPES.map(type => {
                    const selected = formData.projectType === type.value
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => type.enabled && update('projectType', type.value)}
                        className={`text-left rounded-2xl border p-4 transition-all ${selected ? 'border-[#3525cd] bg-[#f2f3ff]' : 'border-[#c7c4d8] bg-white'} ${!type.enabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'hover:border-[#3525cd]'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-[#3525cd]">{type.icon}</span>
                          <div>
                            <p className="font-semibold text-[#131b2e]">{type.label}</p>
                            {!type.enabled && <span className="text-xs text-[#777587] mt-1 inline-block">Coming soon</span>}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[#515f74]" htmlFor="deadline">Deadline</label>
                <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" id="deadline" type="date" value={formData.deadline} onChange={e => update('deadline', e.target.value)} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-[#131b2e]">Review Project</h3>
                <p className="text-sm text-[#515f74] mt-1">Confirm the setup before creating the workspace.</p>
              </div>
              <div className="border border-[#c7c4d8] rounded-lg overflow-hidden">
                <div className="p-4 border-b border-[#c7c4d8] bg-[#faf8ff]">
                  <p className="text-sm text-[#515f74]">Project</p>
                  <p className="font-semibold text-[#131b2e]">{formData.name || 'Untitled project'}</p>
                  <p className="text-sm text-[#515f74] mt-1">{getProjectTypeLabel(formData.projectType) || 'No type selected'} · Due {formData.deadline || 'not set'}</p>
                </div>
                {(formData.description || whatNeedsBuilt) && (
                  <div className="p-4 border-b border-[#c7c4d8]">
                    <p className="text-sm font-medium text-[#515f74] mb-2">Project details</p>
                    {formData.description && <p className="text-sm text-[#131b2e] mb-1">{formData.description}</p>}
                    {whatNeedsBuilt && <p className="text-xs text-[#515f74] mt-1"><span className="font-medium">Build:</span> {whatNeedsBuilt}</p>}
                  </div>
                )}
                <div className="p-4">
                  <p className="text-sm font-medium text-[#515f74] mb-2">Project type</p>
                  <p className="text-sm text-[#131b2e]">{getProjectTypeLabel(formData.projectType) || 'No type selected'}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-8 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-between gap-3">
          <button onClick={step === 1 ? onClose : () => setStep(prev => prev - 1)} disabled={loading} className="px-4 py-2 rounded-lg text-sm font-medium text-[#464555] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50">
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 2 ? (
            <button onClick={() => {
              if (!validateDetails()) return
              setStep(prev => prev + 1)
            }} className="px-6 py-2 rounded-lg text-sm font-medium bg-[#3525cd] text-white hover:bg-[#4f46e5] shadow-sm flex items-center gap-2 transition-colors">
              Next <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          ) : (
            <button onClick={handleCreate} disabled={loading} className="px-6 py-2 rounded-lg text-sm font-medium bg-[#3525cd] text-white hover:bg-[#4f46e5] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[130px] gap-2">
              {loading ? <>Creating... <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /></> : 'Create Project'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}