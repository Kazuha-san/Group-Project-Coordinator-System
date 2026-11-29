import { useEffect, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { workspaceApi, projectApi } from '@/services/api'
import { invalidateCache } from '@/lib/cache'
import { DisplayChips, WorkspaceSection } from '@/components/workspace/WorkspaceSections'

const PROJECT_TYPES = {
  software: { label: 'Software Development', icon: 'code' },
  research: { label: 'Research', icon: 'science' },
  marketing: { label: 'Marketing', icon: 'campaign' },
  sales: { label: 'Sales / Business', icon: 'handshake' },
  other: { label: 'Other', icon: 'category' },
}

function SectionCard({ title, description, items, canEdit, field, onSave }) {
  const [isEditing, setIsEditing] = useState(false)
  const [localItems, setLocalItems] = useState(items)
  const [saving, setSaving] = useState(false)

  const handleAdd = (value) => setLocalItems(prev => [...prev, value])
  const handleRemove = (value) => setLocalItems(prev => prev.filter(item => item !== value))

  const handleSave = async () => {
    if (!canEdit || !onSave) return
    setSaving(true)
    try {
      await onSave(localItems)
      setIsEditing(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white border border-[#c7c4d8] rounded-2xl p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-[#131b2e]">{title}</h3>
        <p className="text-sm text-[#515f74] mt-1">{description}</p>
      </div>
      {isEditing ? (
        <div className="space-y-3">
          <WorkspaceSection
            title=""
            description=""
            values={localItems}
            placeholder={`Add a ${title.toLowerCase()}`}
            isEditing={true}
            onEdit={() => {}}
            onSave={handleSave}
            onCancel={() => {
              setLocalItems(items)
              setIsEditing(false)
            }}
            onAdd={handleAdd}
            onRemove={handleRemove}
            saving={saving}
          />
        </div>
      ) : (
        <DisplayChips items={items} />
      )}
      {canEdit && (
        <div className="mt-4">
          {isEditing ? (
            <button
              type="button"
              onClick={() => {
                setLocalItems(items)
                setIsEditing(false)
              }}
              className="text-sm text-[#464555] hover:text-[#131b2e]"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="text-sm font-medium text-[#3525cd] hover:text-[#1d1e9d]"
            >
              Edit
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function ConnectorRow({ name, url }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#c7c4d8] bg-white p-4">
      <div>
        <p className="text-base font-semibold text-[#131b2e]">{name}</p>
        <p className="text-xs text-[#777587] break-all">{url}</p>
      </div>
      <button
        type="button"
        onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
        className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white"
      >
        Open
      </button>
    </div>
  )
}

export default function TeamWorkspacePage() {
  const { activeProjectId, getProjectById, fetchWorkspace } = useApp()
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingSection, setSavingSection] = useState({})

  const project = getProjectById(activeProjectId)
  const canAdmin = project?.isAdmin || false

  useEffect(() => {
    let mounted = true
    async function load() {
      if (!activeProjectId) return
      setLoading(true)

      try {
        const ws = await fetchWorkspace(activeProjectId)
        if (!mounted) return
        setWorkspace(ws)
      } catch (err) {
        console.error('Failed to load team workspace:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [activeProjectId, fetchWorkspace])

  if (loading || workspace === null || !project) {
    return <div className="p-6">Loading specifications…</div>
  }

  const projectName = project.name || 'Workspace'
  const typeKey = project.project_type || project.projectType || 'other'
  const projectType = PROJECT_TYPES[typeKey] || { label: typeKey || 'Project', icon: 'folder' }
  const deadlineLabel = project.deadline || 'No deadline set'
  const techStack = workspace.tech_stack || []
  const dependencies = workspace.dependencies || []
  const constraints = workspace.constraints || []
  const deliverables = workspace.deliverables || []

  const saveSection = async (field, values) => {
    if (!activeProjectId || !canAdmin) return
    setSavingSection(prev => ({ ...prev, [field]: true }))
    try {
      await workspaceApi.update(activeProjectId, { [field]: values })
      invalidateCache(`nexus_workspace_${activeProjectId}`)
      await fetchWorkspace(activeProjectId)
    } catch (err) {
      console.error(`Failed to save ${field}:`, err)
      throw err
    } finally {
      setSavingSection(prev => ({ ...prev, [field]: false }))
    }
  }

  const connectorEntries = Object.entries(project.connectors || {})
    .filter(([, value]) => !!value)
    .map(([key, value]) => ({ name: key.charAt(0).toUpperCase() + key.slice(1), url: value }))

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-[#131b2e]">Specifications</h2>
        <p className="text-sm text-[#515f74] mt-2">View the project brief, dependencies, and connectors.</p>
      </div>

      <div className="rounded-2xl border border-[#c7c4d8] bg-white p-6 shadow-sm">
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
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="Tech Stack"
          description="Maintain the technologies that define this project."
          items={techStack}
          canEdit={canAdmin}
          field="tech_stack"
          onSave={(values) => saveSection('tech_stack', values)}
        />
        <SectionCard
          title="Dependencies"
          description="Track external dependencies, services, or resources this project relies on."
          items={dependencies}
          canEdit={canAdmin}
          field="dependencies"
          onSave={(values) => saveSection('dependencies', values)}
        />
        <SectionCard
          title="Constraints"
          description="Track the constraints that may affect delivery."
          items={constraints}
          canEdit={canAdmin}
          field="constraints"
          onSave={(values) => saveSection('constraints', values)}
        />
      </div>

      <div className="rounded-2xl border border-[#c7c4d8] bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#131b2e]">Connectors</h3>
            <p className="text-sm text-[#515f74] mt-1">External integrations for this project.</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {connectorEntries.length ? (
            connectorEntries.map(conn => (
              <ConnectorRow key={conn.name} name={conn.name} url={conn.url} />
            ))
          ) : (
            <p className="text-sm text-[#777587]">No connectors added yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}
