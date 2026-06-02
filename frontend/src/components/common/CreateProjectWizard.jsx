import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'

export default function CreateProjectWizard({ onClose }) {
  const { addProject } = useApp()
  const { showToast } = useToast()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({ 
    name: '', 
    description: '', 
    projectType: '', 
    githubUrl: '', 
    driveFolderUrl: '',
    deadline: '' 
  })

  const update = (field, value) => setFormData(prev => ({ ...prev, [field]: value }))

  const isSoftwareDevelopment = formData.projectType === 'software'

  const validateStep1 = () => {
    if (!formData.name.trim()) {
      showToast('Project name is required', 'error')
      return false
    }
    if (!formData.projectType) {
      showToast('Project type is required', 'error')
      return false
    }
    return true
  }

  const validateStep2 = () => {
    if (isSoftwareDevelopment) {
      if (!formData.githubUrl.trim()) {
        showToast('GitHub repository URL is required', 'error')
        return false
      }
      if (!formData.githubUrl.includes('github.com')) {
        showToast('Please enter a valid GitHub URL', 'error')
        return false
      }
    } else {
      if (!formData.driveFolderUrl.trim()) {
        showToast('Google Drive folder URL is required', 'error')
        return false
      }
      if (!formData.driveFolderUrl.includes('drive.google.com')) {
        showToast('Please enter a valid Google Drive URL', 'error')
        return false
      }
    }
    if (!formData.deadline) {
      showToast('Project deadline is required', 'error')
      return false
    }
    return true
  }

  const handleCreate = async () => {
    if (!validateStep2()) return

    setLoading(true)
    try {
      await addProject({
        name: formData.name,
        description: formData.description,
        projectType: formData.projectType,
        githubUrl: formData.githubUrl,
        driveFolderUrl: formData.driveFolderUrl,
        deadline: formData.deadline,
        tasksCompleted: 0,
        totalTasks: 0,
        progress: 0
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

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl relative flex flex-col overflow-hidden animate-slide-up">
        <button onClick={onClose} className="absolute top-4 right-4 text-[#777587] hover:text-[#464555] z-10 p-2 rounded-full hover:bg-[#f2f3ff]">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>

        {/* Header & Progress */}
        <div className="px-8 pt-8 pb-6 border-b border-[#c7c4d8]">
          <h2 className="text-2xl font-semibold text-[#131b2e] mb-4">Create New Project</h2>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#515f74]">Step {step} of 2: {step === 1 ? 'Project Details' : formData.projectType === 'software' ? 'Repository & Deadline' : 'Drive Folder & Deadline'}</span>
            <span className="text-sm font-medium text-[#515f74]">{step === 1 ? '50%' : '100%'}</span>
          </div>
          <div className="w-full h-2 bg-[#e2e7ff] rounded-full overflow-hidden">
            <div className="h-full bg-[#3525cd] transition-all duration-500 ease-out rounded-full" style={{ width: step === 1 ? '50%' : '100%' }} />
          </div>
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="p-8 flex flex-col gap-6 flex-1 overflow-y-auto">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#515f74]" htmlFor="projectName">Project Name</label>
              <input className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all shadow-sm" id="projectName" placeholder="e.g. Fall Semester Thesis Platform" type="text" value={formData.name} onChange={e => update('name', e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#515f74]" htmlFor="projectDescription">Description</label>
              <textarea className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all shadow-sm resize-none" id="projectDescription" placeholder="Briefly describe the goals and scope of this project..." rows={4} value={formData.description} onChange={e => update('description', e.target.value)} />
              <p className="text-sm text-[#777587]">Provide enough context for your team members.</p>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#515f74]" htmlFor="projectType">Project Type <span className="text-red-500">*</span></label>
              <select className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg px-4 py-3 text-base text-[#131b2e] placeholder:text-[#777587] focus:border-[#3525cd] focus:ring-2 focus:ring-[#e2dfff] focus:outline-none transition-all shadow-sm" id="projectType" value={formData.projectType} onChange={e => update('projectType', e.target.value)}>
                <option value="">Select project type</option>
                <option value="software">Software Development</option>
                <option value="research">Research</option>
                <option value="business">Business</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="px-8 py-6 flex flex-col gap-6 flex-grow">
            {isSoftwareDevelopment ? (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[#515f74]" htmlFor="github-url">GitHub Repository URL <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-[#777587]">code</span>
                  </div>
                  <input className="w-full pl-10 pr-4 py-2.5 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-[#131b2e] placeholder:text-[#777587] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#e2dfff] transition-all" id="github-url" placeholder="https://github.com/organization/repo" type="url" value={formData.githubUrl} onChange={e => update('githubUrl', e.target.value)} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[#515f74]" htmlFor="drive-folder-url">Google Drive Folder URL <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-[#777587]">folder</span>
                  </div>
                  <input className="w-full pl-10 pr-4 py-2.5 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-[#131b2e] placeholder:text-[#777587] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#e2dfff] transition-all" id="drive-folder-url" placeholder="https://drive.google.com/drive/folders/..." type="url" value={formData.driveFolderUrl} onChange={e => update('driveFolderUrl', e.target.value)} />
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#515f74]" htmlFor="deadline">Project Deadline <span className="text-red-500">*</span></label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-[#777587]">calendar_today</span>
                </div>
                <input className="w-full pl-10 pr-4 py-2.5 bg-[#faf8ff] border border-[#c7c4d8] rounded-lg text-[#131b2e] placeholder:text-[#777587] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#e2dfff] transition-all" id="deadline" type="date" value={formData.deadline} onChange={e => update('deadline', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-8 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-between gap-3">
          {step === 1 ? (
            <button 
              onClick={onClose} 
              disabled={loading}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#464555] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          ) : (
            <button 
              onClick={() => setStep(1)} 
              disabled={loading}
              className="text-sm font-medium text-[#515f74] hover:text-[#131b2e] px-4 py-2 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>
          )}
          {step === 1 ? (
            <button 
              onClick={() => validateStep1() && setStep(2)} 
              className="px-6 py-2 rounded-lg text-sm font-medium bg-[#3525cd] text-white hover:bg-[#4f46e5] shadow-sm flex items-center gap-2 transition-colors"
            >
              Next <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          ) : (
            <button 
              onClick={handleCreate} 
              disabled={loading}
              className="px-6 py-2 rounded-lg text-sm font-medium bg-[#3525cd] text-white hover:bg-[#4f46e5] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[130px] gap-2"
            >
              {loading ? (
                <>
                  Creating... <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </>
              ) : (
                'Create Project'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
