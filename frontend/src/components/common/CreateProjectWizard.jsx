import { useMemo, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

const PROJECT_TYPES = [
  { value: 'software', label: 'software' },
  { value: 'research', label: 'research' },
  { value: 'business', label: 'business' },
  { value: 'other', label: 'other' },
]

const CONNECTORS = [
  {
    id: 'github',
    label: 'GitHub',
    icon: 'terminal',
    description: 'Repository activity, commits, pull requests, issues, and contributors.',
    placeholder: 'https://github.com/organization/repository',
    validate: value => /^https:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+\/?$/i.test(value.trim()),
    error: 'Enter a valid GitHub repository URL.',
  },
  {
    id: 'drive',
    label: 'Google Drive',
    icon: 'folder_shared',
    description: 'Shared folder files, recent changes, contributors, and document signals.',
    placeholder: 'https://drive.google.com/drive/folders/...',
    validate: value => value.trim().includes('drive.google.com'),
    error: 'Enter a valid Google Drive folder URL.',
  },
]

function getProjectTypeLabel(value, customValue) {
  if (value === 'other') return customValue.trim()
  return PROJECT_TYPES.find(type => type.value === value)?.label || value
}

// Pure string formatting — zero AI, zero Gemini calls
// Returns the display paragraph shown to humans
function formatProjectForDisplay({ name, description, technologies, whatNeedsBuilt, knownConstraints, projectType, deadline }) {
  const parts = []
  if (name) parts.push(`**${name}**`)
  if (description) parts.push(description.trim())
  if (technologies) parts.push(`**Tech stack:** ${technologies.trim()}`)
  if (whatNeedsBuilt) parts.push(`**What needs to be built:** ${whatNeedsBuilt.trim()}`)
  if (knownConstraints) parts.push(`**Constraints:** ${knownConstraints.trim()}`)
  if (projectType) parts.push(`**Type:** ${projectType}`)
  if (deadline) parts.push(`**Deadline:** ${deadline}`)
  return parts.join('\n\n')
}

// Returns the structured JSON object passed to AI agents as context
function formatProjectForAI({ name, description, technologies, whatNeedsBuilt, knownConstraints, projectType, deadline }) {
  const techList = technologies
    ? technologies.split(/[,;]+/).map(s => s.trim()).filter(Boolean)
    : []
  const builtList = whatNeedsBuilt
    ? whatNeedsBuilt.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : []
  const constraintList = knownConstraints
    ? knownConstraints.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : []

  return {
    projectName: name || '',
    description: description || '',
    techStack: techList,
    whatNeedsToBeBuilt: builtList,
    anyKnownConstraints: constraintList,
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
    customProjectType: '',
    deadline: '',
    connectorSelections: {},
    connectorLinks: {},
  })
  const [technologies, setTechnologies] = useState('')
  const [whatNeedsBuilt, setWhatNeedsBuilt] = useState('')
  const [knownConstraints, setKnownConstraints] = useState('')

  const selectedConnectors = useMemo(
    () => CONNECTORS.filter(connector => formData.connectorSelections[connector.id]),
    [formData.connectorSelections],
  )

  const update = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const updateConnector = (connectorId, checked) => {
    setFormData(prev => ({
      ...prev,
      connectorSelections: { ...prev.connectorSelections, [connectorId]: checked },
      connectorLinks: checked
        ? prev.connectorLinks
        : { ...prev.connectorLinks, [connectorId]: '' },
    }))
  }

  const updateConnectorLink = (connectorId, value) => {
    setFormData(prev => ({
      ...prev,
      connectorLinks: { ...prev.connectorLinks, [connectorId]: value },
    }))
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
    if (formData.projectType === 'other' && !formData.customProjectType.trim()) {
      showToast('Please write the project type.', 'error')
      return false
    }
    if (!formData.deadline) {
      showToast('Project deadline is required', 'error')
      return false
    }
    return true
  }

  const validateConnectors = () => {
    for (const connector of selectedConnectors) {
      const value = formData.connectorLinks[connector.id] || ''
      if (!value.trim()) {
        showToast(`${connector.label} link is required when selected.`, 'error')
        return false
      }
      if (!connector.validate(value)) {
        showToast(connector.error, 'error')
        return false
      }
    }
    return true
  }

  const handleCreate = async () => {
    if (!validateConnectors()) return

    setLoading(true)
    try {
      const connectors = Object.fromEntries(
        selectedConnectors.map(connector => [connector.id, formData.connectorLinks[connector.id].trim()]),
      )

      const typeLabel = getProjectTypeLabel(formData.projectType, formData.customProjectType)

      // Format fields into display paragraph (no AI — pure string concat)
      const displayDescription = formatProjectForDisplay({
        name: formData.name.trim(),
        description: formData.description.trim(),
        technologies,
        whatNeedsBuilt,
        knownConstraints,
        projectType: typeLabel,
        deadline: formData.deadline,
      })

      // Format fields into structured JSON for AI agents
      const aiContext = formatProjectForAI({
        name: formData.name.trim(),
        description: formData.description.trim(),
        technologies,
        whatNeedsBuilt,
        knownConstraints,
        projectType: typeLabel,
        deadline: formData.deadline,
      })

      await addProject({
        name: formData.name.trim(),
        description: displayDescription,
        ai_context: aiContext,
        projectType: formData.projectType,
        connectors,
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

  const progress = Math.round((step / 3) * 100)
  const stepTitles = ['Project Details', 'Connectors', 'Review']

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-2xl relative flex flex-col overflow-hidden animate-slide-up max-h-[92vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-[#777587] hover:text-[#464555] z-10 p-2 rounded-full hover:bg-[#f2f3ff]">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>

        <div className="px-8 pt-8 pb-6 border-b border-[#c7c4d8]">
          <h2 className="text-2xl font-semibold text-[#131b2e] mb-4">Create New Project</h2>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#515f74]">Step {step} of 3: {stepTitles[step - 1]}</span>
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
                <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" id="projectName" placeholder="e.g. Fall Semester Thesis Platform" type="text" value={formData.name} onChange={e => update('name', e.target.value)} />
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]" htmlFor="projectDescription">Description</label>
                  <textarea
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                    id="projectDescription"
                    placeholder="What is this project trying to do?"
                    rows={3}
                    value={formData.description}
                    onChange={e => update('description', e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]">Tech Stack</label>
                  <input
                    type="text"
                    value={technologies}
                    onChange={(e) => setTechnologies(e.target.value)}
                    placeholder="Languages, frameworks, tools…"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]">What needs to be built?</label>
                  <textarea
                    value={whatNeedsBuilt}
                    onChange={(e) => setWhatNeedsBuilt(e.target.value)}
                    placeholder="Main features and deliverables…"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                    rows={2}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]">Any known constraints? <span className="font-normal text-[#777587]">(optional)</span></label>
                  <textarea
                    value={knownConstraints}
                    onChange={(e) => setKnownConstraints(e.target.value)}
                    placeholder="Deadlines, budget, technical limitations…"
                    className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                    rows={2}
                  />
                </div>

                <p className="text-xs text-[#777587] flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  These details are auto-formatted for AI context when you create the project.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]" htmlFor="projectType">Project Type</label>
                  <div className="relative">
                    <select className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 pr-11 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all appearance-none" id="projectType" value={formData.projectType} onChange={e => update('projectType', e.target.value)}>
                      <option value="">Select type</option>
                      {PROJECT_TYPES.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777587]">expand_more</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]" htmlFor="deadline">Deadline</label>
                  <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" id="deadline" type="date" value={formData.deadline} onChange={e => update('deadline', e.target.value)} />
                </div>
              </div>

              {formData.projectType === 'other' && (
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#515f74]" htmlFor="customProjectType">Write Project Type</label>
                  <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" id="customProjectType" placeholder="e.g. Documentary Production" type="text" value={formData.customProjectType} onChange={e => update('customProjectType', e.target.value)} />
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-lg font-semibold text-[#131b2e]">Choose Connectors</h3>
                <p className="text-sm text-[#515f74] mt-1">Only selected connectors will appear as monitor pages for leaders and members.</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {CONNECTORS.map(connector => {
                  const checked = !!formData.connectorSelections[connector.id]
                  return (
                    <div key={connector.id} className={`border rounded-lg transition-colors ${checked ? 'border-[#3525cd] bg-[#f2f3ff]' : 'border-[#c7c4d8] bg-white'}`}>
                      <label className="flex items-start gap-3 p-4 cursor-pointer">
                        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#3525cd]" checked={checked} onChange={e => updateConnector(connector.id, e.target.checked)} />
                        <span className="material-symbols-outlined text-[#3525cd]">{connector.icon}</span>
                        <span className="flex-1">
                          <span className="block font-semibold text-[#131b2e]">{connector.label}</span>
                          <span className="block text-sm text-[#515f74] mt-0.5">{connector.description}</span>
                        </span>
                      </label>

                      {checked && (
                        <div className="px-4 pb-4 pl-14">
                          <input className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all" type="url" placeholder={connector.placeholder} value={formData.connectorLinks[connector.id] || ''} onChange={e => updateConnectorLink(connector.id, e.target.value)} />
                          {connector.id === 'drive' && (
                            <p className="mt-2 text-xs text-[#515f74]"><span className="font-semibold">Please make sure the Drive folder sharing is set to "Anyone with the link can open".</span></p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-[#131b2e]">Review Project</h3>
                <p className="text-sm text-[#515f74] mt-1">Confirm the setup before creating the workspace.</p>
              </div>
              <div className="border border-[#c7c4d8] rounded-lg overflow-hidden">
                <div className="p-4 border-b border-[#c7c4d8] bg-[#faf8ff]">
                  <p className="text-sm text-[#515f74]">Project</p>
                  <p className="font-semibold text-[#131b2e]">{formData.name || 'Untitled project'}</p>
                  <p className="text-sm text-[#515f74] mt-1">{getProjectTypeLabel(formData.projectType, formData.customProjectType) || 'No type selected'} · Due {formData.deadline || 'not set'}</p>
                </div>
                {(formData.description || technologies || whatNeedsBuilt || knownConstraints) && (
                  <div className="p-4 border-b border-[#c7c4d8]">
                    <p className="text-sm font-medium text-[#515f74] mb-2">Project details</p>
                    {formData.description && <p className="text-sm text-[#131b2e] mb-1">{formData.description}</p>}
                    {technologies && <p className="text-xs text-[#515f74]"><span className="font-medium">Tech:</span> {technologies}</p>}
                    {whatNeedsBuilt && <p className="text-xs text-[#515f74] mt-1"><span className="font-medium">Build:</span> {whatNeedsBuilt}</p>}
                    {knownConstraints && <p className="text-xs text-[#515f74] mt-1"><span className="font-medium">Constraints:</span> {knownConstraints}</p>}
                  </div>
                )}
                <div className="p-4">
                  <p className="text-sm font-medium text-[#515f74] mb-2">Selected monitors</p>
                  {selectedConnectors.length ? (
                    <div className="space-y-2">
                      {selectedConnectors.map(connector => (
                        <div key={connector.id} className="flex items-center gap-2 text-sm text-[#131b2e]">
                          <span className="material-symbols-outlined text-base text-[#3525cd]">{connector.icon}</span>
                          <span className="font-medium">{connector.label}</span>
                          <span className="text-[#777587] truncate">{formData.connectorLinks[connector.id]}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#777587]">No external monitors selected. You can still manage tasks, timeline, team, broadcasts, and conflicts.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-8 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-between gap-3">
          <button onClick={step === 1 ? onClose : () => setStep(prev => prev - 1)} disabled={loading} className="px-4 py-2 rounded-lg text-sm font-medium text-[#464555] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50">
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 3 ? (
            <button onClick={() => {
              if (step === 1 && !validateDetails()) return
              if (step === 2 && !validateConnectors()) return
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