import { useEffect, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { workspaceApi, projectApi } from '@/services/api'
import { invalidateCache } from '@/lib/cache'

const PROJECT_TYPES = {
  software: { label: 'Software Development', icon: 'code' },
  research: { label: 'Research', icon: 'science' },
  marketing: { label: 'Marketing', icon: 'campaign' },
  sales: { label: 'Sales / Business', icon: 'handshake' },
  other: { label: 'Other', icon: 'category' },
}

const CONNECTORS_DEF = [
  {
    id: 'github',
    label: 'GitHub',
    icon: 'code',
    placeholder: 'https://github.com/owner/repo',
    description: 'Connect a GitHub repository to surface code activity',
  },
  {
    id: 'drive',
    label: 'Google Drive',
    icon: 'drive_folder_upload',
    placeholder: 'https://drive.google.com/drive/folders/xxx',
    description: 'Connect a Drive folder to surface docs and deliverables',
  },
]

function ChipList({ items, onAdd, onRemove, placeholder }) {
  const [input, setInput] = useState('')
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {items.map(item => (
          <div key={item} className="flex items-center gap-2 rounded-full border border-[#c7c4d8] bg-white px-3 py-1">
            <span className="text-sm text-[#131b2e]">{item}</span>
            <button type="button" onClick={() => onRemove(item)} className="text-[#777587] hover:text-[#131b2e]">×</button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (input.trim()) {
                onAdd(input.trim())
                setInput('')
              }
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => {
            if (!input.trim()) return
            onAdd(input.trim())
            setInput('')
          }}
          className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white"
        >
          Add
        </button>
      </div>
    </div>
  )
}

function DisplayChips({ items }) {
  if (!items?.length) return <p className="text-sm text-[#777587]">Not defined yet.</p>
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(item => (
        <span key={item} className="rounded-full border border-[#c7c4d8] bg-white px-3 py-1 text-sm text-[#131b2e]">{item}</span>
      ))}
    </div>
  )
}

function WorkspaceSection({
  title,
  description,
  values,
  placeholder,
  isEditing,
  onEdit,
  onSave,
  onCancel,
  onAdd,
  onRemove,
  saving,
}) {
  return (
    <div className="bg-white border border-[#c7c4d8] rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#131b2e]">{title}</h3>
          <p className="text-sm text-[#515f74] mt-1">{description}</p>
        </div>
        {isEditing ? (
          <button type="button" onClick={onCancel} className="text-sm text-[#464555] hover:text-[#131b2e]">Cancel</button>
        ) : (
          <button type="button" onClick={onEdit} className="text-sm font-medium text-[#3525cd] hover:text-[#1d1e9d]">Edit</button>
        )}
      </div>

      <div className="mt-4">
        {isEditing ? (
          <ChipList items={values} onAdd={onAdd} onRemove={onRemove} placeholder={placeholder} />
        ) : (
          <DisplayChips items={values} />
        )}
      </div>

      {isEditing && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}
    </div>
  )
}

function ConnectorForm({ conn, onConnect, loading }) {
  const [value, setValue] = useState('')
  const validate = (v) => {
    if (!v || !v.trim()) return false
    if (conn.id === 'github') return v.includes('/')
    if (conn.id === 'drive') return v.startsWith('http')
    return true
  }
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <input
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder={conn.placeholder}
        className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm"
      />
      <button
        type="button"
        onClick={() => {
          if (!validate(value)) return alert('Invalid connector URL')
          onConnect(value)
        }}
        className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white"
      >
        {loading ? 'Connecting…' : 'Connect'}
      </button>
    </div>
  )
}

export default function WorkspacePage() {
  const { activeProjectId, getProjectById, workspaceData, fetchWorkspace } = useApp()
  const [loading, setLoading] = useState(true)
  const [project, setProject] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [techStack, setTechStack] = useState([])
  const [deliverables, setDeliverables] = useState([])
  const [dependencies, setDependencies] = useState([])
  const [constraints, setConstraints] = useState([])
  const [notes, setNotes] = useState('')
  const [editing, setEditing] = useState({ tech_stack: false, dependencies: false, constraints: false })
  const [savingSection, setSavingSection] = useState({})
  const [notesSaving, setNotesSaving] = useState(false)
  const [connectorsSaving, setConnectorsSaving] = useState({})
  const [connectors, setConnectors] = useState({})

  useEffect(() => {
    let mounted = true
    async function load() {
      if (!activeProjectId) return
      setLoading(true)
      try {
        const [proj, ws, note] = await Promise.all([
          projectApi.get(activeProjectId),
          fetchWorkspace(activeProjectId),
          workspaceApi.getNotes(activeProjectId),
        ])
        if (!mounted) return
        setProject(proj)
        setTechStack(ws?.tech_stack || [])
        setDeliverables(ws?.deliverables || [])
        setDependencies(ws?.dependencies || [])
        setConstraints(ws?.constraints || [])
        setNotes(note?.personal_notes || '')
        setConnectors(proj?.connectors || { github: proj?.github_repo_url || '', drive: proj?.drive_folder_url || '' })
      } catch (err) {
        console.error('Failed to load workspace page:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [activeProjectId, fetchWorkspace])

  const sectionValue = (field) => {
    if (field === 'tech_stack') return techStack
    if (field === 'deliverables') return deliverables
    if (field === 'dependencies') return dependencies
    if (field === 'constraints') return constraints
    return []
  }

  const setSectionValue = (field, value) => {
    if (field === 'tech_stack') setTechStack(value)
    if (field === 'deliverables') setDeliverables(value)
    if (field === 'dependencies') setDependencies(value)
    if (field === 'constraints') setConstraints(value)
  }

  const saveSection = async (field) => {
    if (!activeProjectId) return
    setSavingSection(prev => ({ ...prev, [field]: true }))
    try {
      const payload = { [field]: sectionValue(field) }
      await workspaceApi.update(activeProjectId, payload)
      invalidateCache(`nexus_workspace_${activeProjectId}`)
      const ws = await fetchWorkspace(activeProjectId)
      setSectionValue(field, ws?.[field] || [])
      setEditing(prev => ({ ...prev, [field]: false }))
    } catch (err) {
      console.error(`Failed to save ${field}:`, err)
      throw err
    } finally {
      setSavingSection(prev => ({ ...prev, [field]: false }))
    }
  }

  const saveNotes = async () => {
    if (!activeProjectId) return
    setNotesSaving(true)
    try {
      await workspaceApi.updateNotes(activeProjectId, notes)
      invalidateCache(`nexus_workspace_${activeProjectId}`)
      await fetchWorkspace(activeProjectId)
    } catch (err) {
      console.error('Failed to save personal notes:', err)
      throw err
    } finally {
      setNotesSaving(false)
    }
  }

  const updateConnector = async (id, value) => {
    if (!activeProjectId) return
    setConnectorsSaving(prev => ({ ...prev, [id]: true }))
    try {
      const newConnectors = { ...(project?.connectors || {}), [id]: value }
      await projectApi.updateConnectors(activeProjectId, newConnectors)
      invalidateCache(`nexus_dashboard_${activeProjectId}`)
      invalidateCache(`nexus_workspace_${activeProjectId}`)
      const proj = await projectApi.get(activeProjectId)
      setProject(proj)
      setConnectors(proj?.connectors || { github: proj?.github_repo_url || '', drive: proj?.drive_folder_url || '' })
      await fetchWorkspace(activeProjectId)
    } catch (err) {
      console.error('Failed to update connector:', err)
      throw err
    } finally {
      setConnectorsSaving(prev => ({ ...prev, [id]: false }))
    }
  }

  if (loading || workspaceData === null) return <div className="p-6">Loading workspace…</div>

  const projectName = project?.name || 'Workspace'
  const typeKey = project?.project_type || project?.projectType || 'other'
  const projectType = PROJECT_TYPES[typeKey] || { label: typeKey || 'Project', icon: 'folder' }
  const deadlineLabel = project?.deadline || 'No deadline set'

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-[#131b2e]">Workspace</h2>
        <p className="text-sm text-[#515f74] mt-2">Manage your project brief, workspace settings, personal notes, and connectors.</p>
      </div>

      <div className="rounded-full bg-[#f2f3ff] p-1 inline-flex gap-1 shadow-inner">
        {['overview', 'connectors'].map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`relative min-w-[140px] rounded-full px-4 py-2 text-sm font-medium transition ${activeTab === tab ? 'bg-white text-[#131b2e] shadow-sm' : 'text-[#515f74]'}`}
          >
            {tab === 'overview' ? 'Overview' : 'Connectors'}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#c7c4d8] bg-white p-6 shadow-sm">
        {activeTab === 'overview' ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#e2e7ff] bg-[#f9fbff] p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#3525cd]">Structured Project Brief</p>
                  <h3 className="mt-3 text-2xl font-semibold text-[#131b2e]">{projectName}</h3>
                </div>
                <div className="flex flex-col gap-2 text-sm text-[#515f74]">
                  <span className="inline-flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#3525cd]">{projectType.icon}</span>
                    {projectType.label}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#3525cd]">event</span>
                    {deadlineLabel}
                  </span>
                </div>
              </div>
              <div className="border-t border-[#dfe0eb] mt-6 mb-6" />
              <div className="grid gap-5 lg:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-[#131b2e]">Scope</p>
                  <p className="mt-2 text-sm text-[#515f74] whitespace-pre-line">{project.description || 'No project description provided.'}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#131b2e]">What We're Building</p>
                  {deliverables.length ? (
                    <ul className="mt-2 space-y-2 text-sm text-[#515f74] list-disc list-inside">
                      {deliverables.map(item => <li key={item}>{item}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-[#777587]">No deliverables defined yet.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <WorkspaceSection
                title="Tech Stack"
                description="Maintain the technologies that define this project."
                values={techStack}
                placeholder="Add a technology"
                isEditing={editing.tech_stack}
                onEdit={() => setEditing(prev => ({ ...prev, tech_stack: true }))}
                onCancel={() => setEditing(prev => ({ ...prev, tech_stack: false }))}
                onSave={() => saveSection('tech_stack')}
                onAdd={value => setTechStack(prev => [...prev, value])}
                onRemove={value => setTechStack(prev => prev.filter(item => item !== value))}
                saving={savingSection.tech_stack}
              />
              <WorkspaceSection
                title="Dependencies"
                description="Track external dependencies, services, or resources this project relies on."
                values={dependencies}
                placeholder="Add a dependency"
                isEditing={editing.dependencies}
                onEdit={() => setEditing(prev => ({ ...prev, dependencies: true }))}
                onCancel={() => setEditing(prev => ({ ...prev, dependencies: false }))}
                onSave={() => saveSection('dependencies')}
                onAdd={value => setDependencies(prev => [...prev, value])}
                onRemove={value => setDependencies(prev => prev.filter(item => item !== value))}
                saving={savingSection.dependencies}
              />
              <WorkspaceSection
                title="Constraints"
                description="Track the constraints that may affect delivery."
                values={constraints}
                placeholder="Add a constraint"
                isEditing={editing.constraints}
                onEdit={() => setEditing(prev => ({ ...prev, constraints: true }))}
                onCancel={() => setEditing(prev => ({ ...prev, constraints: false }))}
                onSave={() => saveSection('constraints')}
                onAdd={value => setConstraints(prev => [...prev, value])}
                onRemove={value => setConstraints(prev => prev.filter(item => item !== value))}
                saving={savingSection.constraints}
              />
            </div>

            <div className="rounded-2xl border border-[#c7c4d8] bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-[#131b2e]">Personal Notes</h3>
                  <p className="text-sm text-[#515f74] mt-1">Only visible to you.</p>
                </div>
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={notesSaving}
                  className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {notesSaving ? 'Saving…' : 'Save Notes'}
                </button>
              </div>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="mt-4 w-full min-h-[140px] rounded-2xl border border-[#c7c4d8] bg-[#fbfbff] p-4 text-sm text-[#131b2e] outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-1">
              <div className="rounded-2xl border border-[#c7c4d8] bg-white p-5">
                <h3 className="text-lg font-semibold text-[#131b2e]">Connectors</h3>
                <p className="text-sm text-[#515f74] mt-1">Manage external integrations for this project.</p>
                <div className="mt-5 space-y-4">
                  {CONNECTORS_DEF.map(conn => {
                    const val = project?.connectors?.[conn.id] || (conn.id === 'github' ? project?.github_repo_url : project?.drive_folder_url) || ''
                    return (
                      <div key={conn.id} className="rounded-2xl border border-[#c7c4d8] p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-base font-semibold text-[#131b2e]">{conn.label}</p>
                            <p className="text-sm text-[#515f74] mt-1">{conn.description}</p>
                          </div>
                          {val && <span className="text-sm text-[#3525cd]">Connected</span>}
                        </div>
                        <div className="mt-4">
                          {!val ? (
                            <ConnectorForm conn={conn} onConnect={(v) => updateConnector(conn.id, v)} loading={!!connectorsSaving[conn.id]} />
                          ) : (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                              <div className="break-words rounded-2xl bg-[#f9fafb] p-3 text-sm text-[#515f74]">{val}</div>
                              <button
                                type="button"
                                onClick={() => updateConnector(conn.id, '')}
                                className="rounded-lg border border-[#c7c4d8] bg-white px-4 py-2 text-sm font-semibold text-[#464555]"
                              >
                                Disconnect
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
