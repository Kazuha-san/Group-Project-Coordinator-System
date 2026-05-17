import { useEffect, useMemo, useState } from 'react'
import backendApi from './lib/api.js'
import { uiTemplates } from './lib/uiTemplates.js'
import './design_index.css'

const tabKeys = ['projects', 'tasks', 'conflicts', 'github', 'agents', 'notifications', 'users']

function pretty(value) {
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}

function parseJson(jsonText) {
  if (!jsonText.trim()) return {}
  return JSON.parse(jsonText)
}

function Panel({ title, description, children }) {
  return (
    <section className="feature-panel fade-up">
      <header>
        <h3>{title}</h3>
        <p>{description}</p>
      </header>
      <div className="panel-content">{children}</div>
    </section>
  )
}

export default function DesignApp({ currentUserId = '', sessionToken = '', onLogout, onSwitchToLive }) {
  const [activeTab, setActiveTab] = useState('projects')

  // URL Routable templates
  const initialTemplate = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('template') || uiTemplates[0]?.id || ''
  }, [])

  const [selectedTemplateId, setSelectedTemplateId] = useState(initialTemplate)
  const [token, setToken] = useState(sessionToken || localStorage.getItem('api_bearer_token') || '')
  const [projectId, setProjectId] = useState('')
  const [userId, setUserId] = useState(currentUserId || '')
  const [taskId, setTaskId] = useState('')
  const [conflictId, setConflictId] = useState('')
  const [requesterId, setRequesterId] = useState('')

  useEffect(() => {
    if (sessionToken) {
      setToken(sessionToken)
    }
  }, [sessionToken])

  useEffect(() => {
    if (currentUserId) {
      setUserId(currentUserId)
    }
  }, [currentUserId])

  const handleTemplateChange = (id) => {
    setSelectedTemplateId(id)
    const url = new URL(window.location.href)
    url.searchParams.set('template', id)
    window.history.replaceState({}, '', url.toString())
  }
  const [responseText, setResponseText] = useState('Run any feature action to view the backend response.')
  const [loadingAction, setLoadingAction] = useState('')

  const [projectPayload, setProjectPayload] = useState(`{
  "name": "Nexus Alpha",
  "description": "Core team project",
  "github_repo_url": "https://github.com/octocat/Hello-World",
  "deadline": "2026-06-30",
  "leader_id": ""
}`)
  const [projectMemberPayload, setProjectMemberPayload] = useState(`{
  "user_id": ""
}`)
  const [projectTransferPayload, setProjectTransferPayload] = useState(`{
  "new_leader_id": "",
  "current_leader_id": ""
}`)
  const [taskCreatePayload, setTaskCreatePayload] = useState(`{
  "project_id": "",
  "assigned_to": "",
  "title": "Implement core feature",
  "description": "Build and validate the feature",
  "due_date": "2026-06-01"
}`)
  const [taskStatusPayload, setTaskStatusPayload] = useState(`{
  "status": "in_progress"
}`)
  const [conflictRaisePayload, setConflictRaisePayload] = useState(`{
  "project_id": "",
  "raised_by": "",
  "type": "member_conflict",
  "against": "",
  "task_id": null,
  "description": "Coordination is blocked due to conflicting ownership.",
  "severity": "minor"
}`)
  const [conflictActionPayload, setConflictActionPayload] = useState(`{
  "action_type": "resolve_conflict",
  "leader_id": "",
  "status": "resolved",
  "note": "Reviewed and agreed on a new assignment.",
  "ai_suggestion_used": true,
  "params": {}
}`)
  const [conflictMessagePayload, setConflictMessagePayload] = useState(`{
  "sender_id": "",
  "message": "Sharing update from frontend conflict workspace."
}`)
  const [deadlineWarningPayload, setDeadlineWarningPayload] = useState(`{
  "project_id": "",
  "triggered_by": ""
}`)
  const [milestoneWarningPayload, setMilestoneWarningPayload] = useState(`{
  "project_id": "",
  "milestone_title": "Demo Review",
  "milestone_due_date": "2026-05-20",
  "triggered_by": ""
}`)
  const [userUpdatePayload, setUserUpdatePayload] = useState(`{
  "name": "Updated Name",
  "avatar_url": "",
  "github_username": ""
}`)

  const selectedTemplate = useMemo(
    () => uiTemplates.find((item) => item.id === selectedTemplateId) || uiTemplates[0],
    [selectedTemplateId],
  )

  const saveToken = () => {
    localStorage.setItem('api_bearer_token', token)
    setResponseText('Saved bearer token to localStorage.')
  }

  // Preview-only global UI toggles (loading bar, modal, toast)
  const [showLoading, setShowLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [showToast, setShowToast] = useState(false)

  const run = async (name, fn) => {
    setLoadingAction(name)
    try {
      const result = await fn()
      setResponseText(pretty(result))
    } catch (error) {
      setResponseText(`ERROR\n${error.message}`)
    } finally {
      setLoadingAction('')
    }
  }

  return (
    <div className="app-shell">
      <aside className="left-panel slide-in-left">
        <h1>Feature-Bound Frontend</h1>
        <p className="subtle">Design source stays in ui_design templates while actions run real backend logic.</p>

        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          {onSwitchToLive && (
            <button
              type="button"
              onClick={onSwitchToLive}
              style={{
                background: 'linear-gradient(90deg, #10b981, #059669)',
                color: '#fff',
                fontSize: '12px',
                fontWeight: '600',
                padding: '8px 12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                flex: 1,
                marginTop: 0
              }}
            >
              📊 Live Monitor
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              style={{
                background: 'linear-gradient(90deg, #ef4444, #dc2626)',
                color: '#fff',
                fontSize: '12px',
                fontWeight: '600',
                padding: '8px 12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                flex: 1,
                marginTop: 0
              }}
            >
              🚪 Sign Out
            </button>
          )}
        </div>

        <label className="field-label" htmlFor="templateSelect">Design template preview</label>
        <select id="templateSelect" value={selectedTemplateId} onChange={(event) => handleTemplateChange(event.target.value)}>
          {uiTemplates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>

        <label className="field-label" htmlFor="tokenInput">Bearer token</label>
        <input id="tokenInput" value={token} onChange={(event) => setToken(event.target.value)} placeholder="JWT for protected endpoints" />
        <button type="button" onClick={saveToken}>Save token</button>

        <div className="grid-two">
          <div>
            <label className="field-label" htmlFor="projectId">project_id</label>
            <input id="projectId" value={projectId} onChange={(event) => setProjectId(event.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="userId">user_id</label>
            <input id="userId" value={userId} onChange={(event) => setUserId(event.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="taskId">task_id</label>
            <input id="taskId" value={taskId} onChange={(event) => setTaskId(event.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="conflictId">conflict_id</label>
            <input id="conflictId" value={conflictId} onChange={(event) => setConflictId(event.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="requesterId">requester_id</label>
            <input id="requesterId" value={requesterId} onChange={(event) => setRequesterId(event.target.value)} />
          </div>
        </div>
        <hr />
        <div style={{ marginTop: 12 }}>
          <label className="field-label">Preview Controls</label>
          <button type="button" onClick={() => setShowLoading((s) => !s)}>
            {showLoading ? 'Hide' : 'Show'} Loading Bar
          </button>
          <button type="button" onClick={() => setShowModal(true)} style={{ marginTop: 8 }}>
            Show Modal
          </button>
          <button type="button" onClick={() => setShowToast(true)} style={{ marginTop: 8 }}>
            Show Toast
          </button>
        </div>
      </aside>

      <main className="right-panel">
        <div className="preview-wrapper zoom-in">
          <div className="preview-header">
            <h2>{selectedTemplate?.title || 'Preview'}</h2>
            <span className="subtle">Rendered directly from JS template module</span>
          </div>
          <iframe title="Design Preview" className="preview-frame" srcDoc={selectedTemplate?.html || '<p>No template selected.</p>'} />
        </div>

        <div className="feature-tabs fade-up-delay">
          {tabKeys.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={tab === activeTab ? 'active' : ''}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="feature-grid">
          {activeTab === 'projects' && (
            <>
              <Panel title="Create Project" description="Binds to /api/projects/create">
                <textarea rows={8} value={projectPayload} onChange={(event) => setProjectPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('project.create', () => backendApi.projects.createProject(parseJson(projectPayload), token))}
                >
                  {loadingAction === 'project.create' ? 'Running...' : 'Create project'}
                </button>
              </Panel>
              <Panel title="Add Member" description="Binds to /api/projects/{project_id}/members/add">
                <textarea rows={5} value={projectMemberPayload} onChange={(event) => setProjectMemberPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('project.addMember', () => backendApi.projects.addMember(projectId, parseJson(projectMemberPayload), token))}
                >
                  {loadingAction === 'project.addMember' ? 'Running...' : 'Add member'}
                </button>
              </Panel>
              <Panel title="Transfer Leader" description="Binds to /api/projects/{project_id}/members/transfer-leader">
                <textarea rows={6} value={projectTransferPayload} onChange={(event) => setProjectTransferPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('project.transferLeader', () => backendApi.projects.transferLeader(projectId, parseJson(projectTransferPayload), token))}
                >
                  {loadingAction === 'project.transferLeader' ? 'Running...' : 'Transfer leader'}
                </button>
              </Panel>
              <Panel title="Remove Member" description="Binds to /api/projects/{project_id}/members/{user_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('project.removeMember', () => backendApi.projects.removeMember(projectId, userId, requesterId, token))}
                >
                  {loadingAction === 'project.removeMember' ? 'Running...' : 'Remove member'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'tasks' && (
            <>
              <Panel title="Create Task" description="Binds to /api/tasks/create">
                <textarea rows={8} value={taskCreatePayload} onChange={(event) => setTaskCreatePayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('tasks.create', () => backendApi.tasks.createTask(parseJson(taskCreatePayload), token))}
                >
                  {loadingAction === 'tasks.create' ? 'Running...' : 'Create task'}
                </button>
              </Panel>
              <Panel title="Update Task Status" description="Binds to /api/tasks/{task_id}/status">
                <textarea rows={4} value={taskStatusPayload} onChange={(event) => setTaskStatusPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('tasks.update', () => backendApi.tasks.updateTaskStatus(taskId, parseJson(taskStatusPayload), token))}
                >
                  {loadingAction === 'tasks.update' ? 'Running...' : 'Update status'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'conflicts' && (
            <>
              <Panel title="Raise Conflict" description="Binds to /api/conflicts/raise">
                <textarea rows={9} value={conflictRaisePayload} onChange={(event) => setConflictRaisePayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('conflicts.raise', () => backendApi.conflicts.raiseConflict(parseJson(conflictRaisePayload), token))}
                >
                  {loadingAction === 'conflicts.raise' ? 'Running...' : 'Raise conflict'}
                </button>
              </Panel>
              <Panel title="List Conflicts" description="Binds to /api/conflicts/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('conflicts.list', () => backendApi.conflicts.listConflicts(projectId, userId, token))}
                >
                  {loadingAction === 'conflicts.list' ? 'Running...' : 'Load conflicts'}
                </button>
              </Panel>
              <Panel title="Conflict Detail" description="Binds to /api/conflicts/detail/{conflict_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('conflicts.detail', () => backendApi.conflicts.getConflictDetail(conflictId, userId, token))}
                >
                  {loadingAction === 'conflicts.detail' ? 'Running...' : 'Load detail'}
                </button>
              </Panel>
              <Panel title="Conflict Action" description="Binds to /api/conflicts/{conflict_id}/action">
                <textarea rows={8} value={conflictActionPayload} onChange={(event) => setConflictActionPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('conflicts.action', () => backendApi.conflicts.submitAction(conflictId, parseJson(conflictActionPayload), token))}
                >
                  {loadingAction === 'conflicts.action' ? 'Running...' : 'Submit action'}
                </button>
              </Panel>
              <Panel title="Conflict Message" description="Binds to /api/conflicts/{conflict_id}/message">
                <textarea rows={5} value={conflictMessagePayload} onChange={(event) => setConflictMessagePayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('conflicts.message', () => backendApi.conflicts.postMessage(conflictId, parseJson(conflictMessagePayload), token))}
                >
                  {loadingAction === 'conflicts.message' ? 'Running...' : 'Post message'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'github' && (
            <>
              <Panel title="GitHub Snapshot" description="Binds to /api/github/snapshot/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('github.snapshot', () => backendApi.github.getSnapshot(projectId, token))}
                >
                  {loadingAction === 'github.snapshot' ? 'Running...' : 'Get snapshot'}
                </button>
              </Panel>
              <Panel title="GitHub Poll" description="Binds to /api/github/poll/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('github.poll', () => backendApi.github.pollSnapshot(projectId, token))}
                >
                  {loadingAction === 'github.poll' ? 'Running...' : 'Poll now'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'agents' && (
            <>
              <Panel title="Bottleneck Agent" description="Binds to /api/agents/bottleneck/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('agents.bottleneck', () => backendApi.agents.getBottlenecks(projectId, token))}
                >
                  {loadingAction === 'agents.bottleneck' ? 'Running...' : 'Run bottleneck'}
                </button>
              </Panel>
              <Panel title="Step Generator Agent" description="Binds to /api/agents/steps/{project_id}/{user_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('agents.steps', () => backendApi.agents.streamSteps(projectId, userId, token))}
                >
                  {loadingAction === 'agents.steps' ? 'Running...' : 'Stream steps'}
                </button>
              </Panel>
              <Panel title="Deadline Agent" description="Binds to /api/agents/deadline/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('agents.deadline', () => backendApi.agents.getDeadline(projectId, token))}
                >
                  {loadingAction === 'agents.deadline' ? 'Running...' : 'Get deadline insight'}
                </button>
              </Panel>
              <Panel title="Summary Agent" description="Binds to /api/agents/summary/{project_id}">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('agents.summary', () => backendApi.agents.getSummary(projectId, token))}
                >
                  {loadingAction === 'agents.summary' ? 'Running...' : 'Get summary'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              <Panel title="Deadline Warning" description="Binds to /api/notifications/deadline-warning">
                <textarea rows={5} value={deadlineWarningPayload} onChange={(event) => setDeadlineWarningPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('notifications.deadline', () => backendApi.notifications.sendDeadlineWarning(parseJson(deadlineWarningPayload), token))}
                >
                  {loadingAction === 'notifications.deadline' ? 'Running...' : 'Send deadline warning'}
                </button>
              </Panel>
              <Panel title="Milestone Warning" description="Binds to /api/notifications/milestone-warning">
                <textarea rows={7} value={milestoneWarningPayload} onChange={(event) => setMilestoneWarningPayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('notifications.milestone', () => backendApi.notifications.sendMilestoneWarning(parseJson(milestoneWarningPayload), token))}
                >
                  {loadingAction === 'notifications.milestone' ? 'Running...' : 'Send milestone warning'}
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'users' && (
            <>
              <Panel title="Sync User" description="Binds to /users/sync">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('users.sync', () => backendApi.users.syncUser(token))}
                >
                  {loadingAction === 'users.sync' ? 'Running...' : 'Sync user'}
                </button>
              </Panel>
              <Panel title="Get Profile" description="Binds to /users/me">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('users.me', () => backendApi.users.getMe(token))}
                >
                  {loadingAction === 'users.me' ? 'Running...' : 'Get profile'}
                </button>
              </Panel>
              <Panel title="Update Profile" description="Binds to PUT /users/me">
                <textarea rows={6} value={userUpdatePayload} onChange={(event) => setUserUpdatePayload(event.target.value)} />
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('users.update', () => backendApi.users.updateMe(parseJson(userUpdatePayload), token))}
                >
                  {loadingAction === 'users.update' ? 'Running...' : 'Update profile'}
                </button>
              </Panel>
              <Panel title="Delete Profile" description="Binds to DELETE /users/me">
                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => run('users.delete', () => backendApi.users.deleteMe(token))}
                >
                  {loadingAction === 'users.delete' ? 'Running...' : 'Delete profile'}
                </button>
              </Panel>
            </>
          )}
        </div>

        <div className="result-wrapper fade-up-delay">
          <h3>Backend response</h3>
          <pre>{responseText}</pre>
        </div>
      </main>

      {/* Preview overlays for global components (rendered outside iframe) */}
      <div aria-hidden className={"preview-overlays"}>
        <div className={"global-loading-bar " + (showLoading ? 'active' : '')} />

        {showModal && (
          <div className="global-modal-backdrop" onClick={() => setShowModal(false)}>
            <div className="global-modal" onClick={(e) => e.stopPropagation()}>
              <h3>Preview Modal</h3>
              <p>This modal simulates your app-level popup (close to dismiss).</p>
              <div style={{ marginTop: 12 }}>
                <button onClick={() => setShowModal(false)}>Close</button>
              </div>
            </div>
          </div>
        )}

        {showToast && (
          <div className="global-toast" role="status">
            <div>Sample toast notification — action completed.</div>
            <button onClick={() => setShowToast(false)}>Dismiss</button>
          </div>
        )}
      </div>
    </div>
  )
}
