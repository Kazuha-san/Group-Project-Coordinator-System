import { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import {
  API_BASE_URL,
  apiFetch,
  userApi,
  projectApi,
  taskApi,
  teamApi,
  conflictApi,
  githubApi,
  driveApi,
  aiApi,
  commsApi,
  workspaceApi
} from '../services/api'
import { getCache, setCache, invalidateCache, invalidateCachePrefix, invalidateProjectCache } from '../lib/cache'
import { normalizeTaskStatus, isTaskComplete, isTaskOverdue } from '../lib/taskStatus'

const AppContext = createContext(null)

const apiBase = API_BASE_URL
const DEV_PROJECTS_KEY = 'nexus_dev_projects'
const DEV_TASKS_KEY = 'nexus_dev_tasks'

// Session persistence keys
const SESSION_USER_KEY = 'nexus_session_user'
const SESSION_DATA_KEY = 'nexus_session_data'
const SESSION_LAST_ACTIVE_KEY = 'nexus_session_last_active'

function isDevBypassSession() {
  return false
}

// Session persistence helpers
function saveSessionToStorage(user, session) {
  try {
    if (user) {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
    }
    if (session) {
      localStorage.setItem(SESSION_DATA_KEY, JSON.stringify(session))
    }
    localStorage.setItem(SESSION_LAST_ACTIVE_KEY, Date.now().toString())
  } catch (e) {
    console.warn('Failed to save session to localStorage:', e)
  }
}

function loadSessionFromStorage() {
  try {
    const userStr = localStorage.getItem(SESSION_USER_KEY)
    const sessionStr = localStorage.getItem(SESSION_DATA_KEY)
    const lastActive = localStorage.getItem(SESSION_LAST_ACTIVE_KEY)
    
    const user = userStr ? JSON.parse(userStr) : null
    const session = sessionStr ? JSON.parse(sessionStr) : null
    
    return { user, session, lastActive: lastActive ? parseInt(lastActive) : null }
  } catch (e) {
    console.warn('Failed to load session from localStorage:', e)
    return { user: null, session: null, lastActive: null }
  }
}

function clearSessionFromStorage() {
  try {
    localStorage.removeItem(SESSION_USER_KEY)
    localStorage.removeItem(SESSION_DATA_KEY)
    localStorage.removeItem(SESSION_LAST_ACTIVE_KEY)
  } catch (e) {
    console.warn('Failed to clear session from localStorage:', e)
  }
}

function isSessionStale(lastActive, maxAgeMs = 30 * 60 * 1000) {
  // Session is stale if last active was more than 30 minutes ago
  return !lastActive || (Date.now() - lastActive > maxAgeMs)
}

function readLocalJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch (_) {
    return fallback
  }
}

function writeLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function getInitials(nameOrEmail = '') {
  return nameOrEmail
    .split(/[ @._-]+/)
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '??'
}

function normalizeProject(project, fallbackUser) {
  const projectMembers = Array.isArray(project.project_members) ? project.project_members : []
  const leaderMember = projectMembers.find(member => member.role === 'leader') || projectMembers[0]
  const ownerUser = leaderMember?.users || fallbackUser || {}
  const totalTasks = project.total_tasks ?? project.totalTasks ?? 0
  const doneTasks = project.done_tasks ?? project.tasksCompleted ?? 0
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : (project.progress ?? 0)
  const ownerName = ownerUser?.name || ownerUser?.email || 'Team'

  // Get current user's can_review from project_members
  const myMember = projectMembers.find(m => m.users?.id === fallbackUser?.id)
  const can_review = myMember?.can_review ?? false
  const isAdmin = myMember?.role === 'admin' || can_review

  const connectors = {
    ...(project.connectors || {}),
  }
  if (!connectors.github && project.github_repo_url) {
    connectors.github = project.github_repo_url
  }
  if (!connectors.drive && project.drive_folder_url) {
    connectors.drive = project.drive_folder_url
  }
  if (!connectors.github && project.githubUrl) {
    connectors.github = project.githubUrl
  }
  if (!connectors.drive && project.driveFolderUrl) {
    connectors.drive = project.driveFolderUrl
  }

  return {
    ...project,
    connectors,
    githubUrl: project.githubUrl || project.github_repo_url || connectors.github || '',
    driveFolderUrl: project.driveFolderUrl || project.drive_folder_url || connectors.drive || '',
    members: project.members ?? projectMembers.length,
    owner: project.owner ?? {
      name: ownerName,
      initials: getInitials(ownerName),
      color: '#4f46e5',
    },
    tasksCompleted: doneTasks,
    totalTasks,
    progress,
    can_review,
    isAdmin,
  }
}

function AppProvider({ children }) {
  // Try to restore session from localStorage first (for instant restore on page load)
  const restoredSession = loadSessionFromStorage()
  const initialSessionStale = isSessionStale(restoredSession.lastActive)
  const loadedFromStorage = !!restoredSession.user && !initialSessionStale
  
  // ─── Auth State ──────────────────────────────────────────
  // Initialize from localStorage if session is not stale
  const [user, setUser] = useState(initialSessionStale ? null : restoredSession.user)
  const [session, setSession] = useState(initialSessionStale ? null : restoredSession.session)
  const [isLoggedIn, setIsLoggedIn] = useState(!!restoredSession.user && !initialSessionStale)
  const [authLoading, setAuthLoading] = useState(false) // Start as not loading since we have cached session
  const [sessionResolved, setSessionResolved] = useState(!!restoredSession.user && !initialSessionStale)
  const [profileResolved, setProfileResolved] = useState(!!restoredSession.user && !initialSessionStale)
  const [readyToRoute, setReadyToRoute] = useState(!!restoredSession.user && !initialSessionStale)

  // Track if we loaded from storage for conditional restore
  const didLoadFromStorage = useRef(loadedFromStorage)
  
  // Ref to track current session for onAuthStateChange comparison
  const currentSessionRef = useRef(session)
  
  // Ref to prevent concurrent syncUserProfile calls
  const syncInProgress = useRef(false)

  useEffect(() => {
    setReadyToRoute(profileResolved)
  }, [profileResolved])
  const [needsAccountSetup, setNeedsAccountSetup] = useState(false)
  const [setupEmail, setSetupEmail] = useState('')
  const [oauthError, setOauthError] = useState(null)
  const clearOauthError = useCallback(() => setOauthError(null), [])
  const [activeProjectId, setActiveProjectId] = useState(null)
  const [isGithubLinked, setIsGithubLinked] = useState(false)

  // ─── Core Data States ────────────────────────────────────
  const [yourProjects, setYourProjects] = useState([])
  const [assignedProjects, setAssignedProjects] = useState([])
  const [kanbanColumns, setKanbanColumns] = useState([
    { id: 'todo', label: 'To do', tasks: [] },
    { id: 'in_progress', label: 'In Progress', tasks: [] },
    { id: 'in_review', label: 'In Review', tasks: [] },
    { id: 'done', label: 'Completed', tasks: [] },
  ])
  const [members, setMembers] = useState([])
  const [conflictList, setConflictList] = useState([])
  const [notificationList, setNotificationList] = useState([])
  const [serverUnreadCount, setServerUnreadCount] = useState(0)
  const [unreadWhisperCount, setUnreadWhisperCount] = useState(0)
  const [githubSnapshot, setGithubSnapshot] = useState(null)
  const [driveSnapshot, setDriveSnapshot] = useState(null)
  const [projectDashboard, setProjectDashboard] = useState(null)
  const [workspaceData, setWorkspaceData] = useState(null)
  const [memberProgress, setMemberProgress] = useState(null)
  const [isConnectorChatOpen, setIsConnectorChatOpen] = useState(false)

  // ─── Insights Bundle State ────────────────────────────────────
  const [insightsBundle, setInsightsBundle] = useState(null)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState(false)
  const [insightsLastFetched, setInsightsLastFetched] = useState(null)
  // Ref to hold latest insightsBundle without causing re-renders
  const insightsBundleRef = useRef(insightsBundle)
  // Keep ref in sync with state
  useEffect(() => {
    insightsBundleRef.current = insightsBundle
  }, [insightsBundle])

  // ─── Token Usage State ────────────────────────────────────
  const [tokenUsage, setTokenUsage] = useState(null)

  // ─── Track active network promises to prevent duplicate fetches ───
  const activeInsightsRequests = useRef({})

  // ─── Profile & GitHub Actions ────────────────────────────
  const linkGithub = useCallback(() => setIsGithubLinked(true), [])

  const updateProfile = useCallback(async (updates) => {
    try {
      const res = await userApi.updateProfile(user?.id, updates)
      setUser(prev => prev ? ({
        ...prev,
        ...updates,
        created_at: prev.created_at,
        bio: updates.skills || prev.bio,
      }) : prev)
      return res
    } catch (err) {
      console.error('Failed to update profile:', err)
      throw err
    }
  }, [user?.id])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    // Supabase auth handles updating user details/password directly
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
    return { success: true }
  }, [user])

  const markAccountSetupComplete = useCallback(async (profileUpdates = {}) => {
    const { error } = await supabase.auth.updateUser({
      data: {
        ...profileUpdates,
        account_setup_complete: true,
      },
    })
    if (error) throw error
    setNeedsAccountSetup(false)
    setSetupEmail('')
    setUser(prev => prev ? ({ ...prev, ...profileUpdates }) : prev)
    return { success: true }
  }, [])

  // ─── Projects Logic ─────────────────────────────────────
  const fetchProjects = useCallback(async () => {
    if (!user?.id) return
    const cacheKey = `nexus_projects_${user.id}`
    const cached = getCache(cacheKey)
    if (cached) {
      const leader = cached.filter(p => p.leader_id === user.id)
      const member = cached.filter(p => p.leader_id !== user.id)
      setYourProjects(leader)
      setAssignedProjects(member)
      return
    }
    if (isDevBypassSession()) {
      const projects = readLocalJson(DEV_PROJECTS_KEY, [])
      const normalizedProjects = projects.map(project => normalizeProject(project, user))
      setYourProjects(normalizedProjects.filter(project => project.leader_id === user.id))
      setAssignedProjects(normalizedProjects.filter(project => project.leader_id !== user.id))
      return
    }

    try {
      const projectsData = await projectApi.getAll()

      if (!projectsData?.length) {
        setYourProjects([])
        setAssignedProjects([])
        return
      }

      const normalizedProjects = projectsData.map(project => normalizeProject(project, user))
      const leader = normalizedProjects.filter(p => p.leader_id === user.id)
      const member = normalizedProjects.filter(p => p.leader_id !== user.id)
      setYourProjects(leader)
      setAssignedProjects(member)
      setCache(cacheKey, normalizedProjects, 5 * 60 * 1000)
    } catch (err) {
      console.error('Error fetching projects:', err)
    }
  }, [user?.id])

  const addProject = useCallback(async (project) => {
    try {
      if (isDevBypassSession()) {
        const projectId = `dev-project-${Date.now()}`
        const createdProject = normalizeProject({
          id: projectId,
          name: project.name,
          description: project.description || '',
          project_type: project.projectType || 'software',
          connectors: project.connectors || {},
          github_repo_url: project.githubUrl || '',
          drive_folder_url: project.driveFolderUrl || '',
          deadline: project.deadline,
          leader_id: user.id,
          created_at: new Date().toISOString(),
          project_members: [
            {
              role: 'leader',
              users: {
                id: user.id,
                name: user.name,
                email: user.email,
                avatar_url: user.avatar_url,
              },
            },
          ],
        }, user)

        const projects = readLocalJson(DEV_PROJECTS_KEY, [])
        writeLocalJson(DEV_PROJECTS_KEY, [createdProject, ...projects])
        invalidateCache(`nexus_projects_${user?.id}`)
        await fetchProjects()
        return createdProject
      }

      const res = await projectApi.create({
        name: project.name,
        description: project.description || '',
        project_type: project.projectType || 'other',
        connectors: project.connectors || {},
        deadline: project.deadline,
        leader_id: user.id,
        ai_context: project.ai_context || {},
      })
      // Refresh from backend to ensure consistency (no optimistic UI update)
      invalidateCache(`nexus_projects_${user?.id}`)
      await fetchProjects()
      return res
    } catch (err) {
      console.error('Failed to create project:', err)
      throw err
    }
  }, [user?.id, fetchProjects])

  const updateProject = useCallback(async (projectId, updates) => {
    try {
      if (isDevBypassSession()) {
        const projects = readLocalJson(DEV_PROJECTS_KEY, [])
        writeLocalJson(
          DEV_PROJECTS_KEY,
          projects.map(project => project.id === projectId ? { ...project, ...updates } : project)
        )
        invalidateCache(`nexus_projects_${user?.id}`)
        await fetchProjects()
        return
      }

      const { error } = await supabase
        .from('projects')
        .update(updates)
        .eq('id', projectId)
      if (error) throw error
      invalidateCache(`nexus_projects_${user?.id}`)
      await fetchProjects()
    } catch (err) {
      console.error('Failed to update project:', err)
    }
  }, [fetchProjects])

  const deleteProject = useCallback(async (projectId) => {
    try {
      if (isDevBypassSession()) {
        const projects = readLocalJson(DEV_PROJECTS_KEY, [])
        const tasks = readLocalJson(DEV_TASKS_KEY, {})
        delete tasks[projectId]
        writeLocalJson(DEV_PROJECTS_KEY, projects.filter(project => project.id !== projectId))
        writeLocalJson(DEV_TASKS_KEY, tasks)
        invalidateProjectCache(projectId, user?.id)
        await fetchProjects()
        return
      }

      // Delete any related rows that reference this project before removing the project itself.
      // This prevents foreign-key constraint failures in Supabase/Postgres.
      const cleanupTables = [
        'notifications',
        'tasks',
        'conflicts',
        'project_members',
        'ai_outputs',
      ]

      for (const table of cleanupTables) {
        const { error: cleanupError } = await supabase
          .from(table)
          .delete()
          .eq('project_id', projectId)
        if (cleanupError) {
          console.warn(`Failed cleaning ${table} for deleted project:`, cleanupError)
        }
      }

      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId)
      if (error) throw error
      invalidateCache(`nexus_projects_${user?.id}`)
      await fetchProjects()
    } catch (err) {
      console.error('Failed to delete project:', err)
      throw err
    }
  }, [fetchProjects])

  const getProjectById = useCallback((projectId) => {
    const allProjects = [...yourProjects, ...assignedProjects]
    return allProjects.find(p => p.id === projectId) || null
  }, [yourProjects, assignedProjects])

  const fetchWorkspace = useCallback(async (projectId) => {
    if (!projectId) return null
    const cacheKey = `nexus_workspace_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setWorkspaceData(cached)
      return cached
    }
    try {
      const data = await workspaceApi.get(projectId)
      setCache(cacheKey, data, 5 * 60 * 1000)
      setWorkspaceData(data)
      return data
    } catch (err) {
      console.error('Failed to fetch workspace:', err)
      return null
    }
  }, [])

  const fetchTasksForProject = useCallback(async (projectId) => {
    try {
      const cacheKey = `nexus_tasks_${projectId}`
      const cached = getCache(cacheKey)
      if (cached) {
        const normalized = cached.map(task => ({
          ...task,
          status: normalizeTaskStatus(task.status),
          done: isTaskComplete(task),
        }))
        setKanbanColumns([
          { id: 'todo', label: 'To Do', tasks: normalized.filter(t => t.status === 'todo') },
          { id: 'in_progress', label: 'In Progress', tasks: normalized.filter(t => t.status === 'in_progress') },
          { id: 'in_review', label: 'In Review', tasks: normalized.filter(t => t.status === 'in_review') },
          { id: 'done', label: 'Done', tasks: normalized.filter(isTaskComplete) },
        ])
        return
      }
      if (isDevBypassSession()) {
        const tasksByProject = readLocalJson(DEV_TASKS_KEY, {})
        const mapped = (tasksByProject[projectId] || []).map(task => ({
          ...task,
          status: normalizeTaskStatus(task.status),
          done: isTaskComplete(task),
        }))
        setKanbanColumns([
          { id: 'todo', label: 'To Do', tasks: mapped.filter(t => t.status === 'todo') },
          { id: 'in_progress', label: 'In Progress', tasks: mapped.filter(t => t.status === 'in_progress') },
          { id: 'in_review', label: 'In Review', tasks: mapped.filter(t => t.status === 'in_review') },
          { id: 'done', label: 'Done', tasks: mapped.filter(isTaskComplete) },
        ])
        setCache(cacheKey, mapped, 2 * 60 * 1000)
        return
      }

      const { data, error } = await supabase
        .from('tasks')
        .select('*, users(id, name, avatar_url)')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true })

      if (error) throw error
      if (!data) return

      const mapped = data.map(t => {
        const status = normalizeTaskStatus(t.status)
        return {
          ...t,
          status,
          due: t.due_date,
          assignee: t.users ? t.users.name.split(' ').map(n => n[0]).join('').toUpperCase() : '??',
          done: isTaskComplete({ ...t, status }),
          tag: 'Task',
          tagColor: 'bg-[#dae2fd] text-[#464555]'
        }
      })

      setKanbanColumns([
        { id: 'todo', label: 'To Do', tasks: mapped.filter(t => t.status === 'todo') },
        { id: 'in_progress', label: 'In Progress', tasks: mapped.filter(t => t.status === 'in_progress') },
        { id: 'in_review', label: 'In Review', tasks: mapped.filter(t => t.status === 'in_review') },
        { id: 'done', label: 'Done', tasks: mapped.filter(isTaskComplete) },
      ])
      setCache(cacheKey, mapped, 2 * 60 * 1000)
    } catch (err) {
      console.error('Error fetching tasks:', err)
    }
  }, [user])

  const addTask = useCallback(async (task) => {
    if (!activeProjectId) return
    try {
      if (isDevBypassSession()) {
        const tasksByProject = readLocalJson(DEV_TASKS_KEY, {})
        const projectTasks = tasksByProject[activeProjectId] || []
        const createdTask = {
          id: `dev-task-${Date.now()}`,
          project_id: activeProjectId,
          assigned_to: task.assignedTo || task.assigned_to || user?.id,
          title: task.title,
          description: task.description || '',
          status: 'todo',
          due_date: task.dueDate || task.due_date,
          due: task.dueDate || task.due_date,
          assignee: getInitials(user?.name || user?.email),
          done: false,
          tag: 'Task',
          tagColor: 'bg-[#dae2fd] text-[#464555]',
          tags: task.tags || [],
          ai_context: task.ai_context || {},
        }
        tasksByProject[activeProjectId] = [...projectTasks, createdTask]
        writeLocalJson(DEV_TASKS_KEY, tasksByProject)
        invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
        await fetchTasksForProject(activeProjectId)
        return createdTask
      }

      const res = await taskApi.create(activeProjectId, {
        assigned_to: task.assignedTo || task.assigned_to,
        title: task.title,
        description: task.description || '',
        due_date: task.dueDate || task.due_date,
        priority: task.priority || 'medium',
        tags: task.tags || [],
        ai_context: task.ai_context || {},
      })
      invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
      await fetchTasksForProject(activeProjectId)
      return res
    } catch (err) {
      console.error('Failed to add task:', err)
      throw err
    }
  }, [activeProjectId, fetchTasksForProject])

  const updateTask = useCallback(async (taskId, updates) => {
    if (!activeProjectId || !taskId) return
    const normalizedUpdatesWithEmptyValues = {
      ...updates,
      due_date: updates.dueDate || updates.due_date,
    }
    delete normalizedUpdatesWithEmptyValues.dueDate
    const normalizedUpdates = Object.fromEntries(
      Object.entries(normalizedUpdatesWithEmptyValues).filter(([, value]) => value !== undefined && value !== '')
    )
    const selectedMember = members.find(member => member.id === normalizedUpdates.assigned_to)
    const applyTaskUpdates = task => ({
      ...task,
      ...normalizedUpdates,
      due: normalizedUpdates.due_date || task.due,
      assignee: selectedMember ? getInitials(selectedMember.name || selectedMember.email) : task.assignee,
      users: selectedMember ? { ...(task.users || {}), ...selectedMember } : task.users,
    })

    try {
      setKanbanColumns(prev => prev.map(column => ({
        ...column,
        tasks: column.tasks.map(task => task.id === taskId ? applyTaskUpdates(task) : task),
      })))

      if (isDevBypassSession()) {
        const tasksByProject = readLocalJson(DEV_TASKS_KEY, {})
        tasksByProject[activeProjectId] = (tasksByProject[activeProjectId] || []).map(task =>
          task.id === taskId ? applyTaskUpdates(task) : task
        )
        writeLocalJson(DEV_TASKS_KEY, tasksByProject)
        invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
        await fetchTasksForProject(activeProjectId)
        return
      }

      let { data, error } = await supabase
        .from('tasks')
        .update(normalizedUpdates)
        .eq('id', taskId)
        .select()

      if (error && normalizedUpdates.priority && /schema cache|priority/i.test(error.message || '')) {
        const { priority, ...updatesWithoutPriority } = normalizedUpdates
        const retry = await supabase
          .from('tasks')
          .update(updatesWithoutPriority)
          .eq('id', taskId)
          .select()
        data = retry.data
        error = retry.error
      }

      if (error) throw error
      if (!data?.length) {
        console.warn('Task update returned no rows; keeping the local board update.')
        return applyTaskUpdates({ id: taskId })
      }

      invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
      await fetchTasksForProject(activeProjectId)
      return data[0]
    } catch (err) {
      console.error('Failed to update task:', err)
      if (activeProjectId) {
        invalidateCache(`nexus_tasks_${activeProjectId}`)
        await fetchTasksForProject(activeProjectId)
      }
      throw err
    }
  }, [activeProjectId, fetchTasksForProject, members])

  const moveTask = useCallback(async (taskId, fromColumnId, toColumnId) => {
    if (fromColumnId === toColumnId) return
    try {
      // Optimistic update
      setKanbanColumns(prev => {
        const newCols = prev.map(col => ({ ...col, tasks: [...col.tasks] }))
        const from = newCols.find(c => c.id === fromColumnId)
        const to = newCols.find(c => c.id === toColumnId)
        const idx = from.tasks.findIndex(t => t.id === taskId)
        if (idx === -1) return prev
        const [task] = from.tasks.splice(idx, 1)
        task.status = toColumnId
        task.done = toColumnId === 'done'
        if (task.done) task.progress = 100
        to.tasks.push(task)
        return newCols
      })

      if (isDevBypassSession()) {
        const tasksByProject = readLocalJson(DEV_TASKS_KEY, {})
        tasksByProject[activeProjectId] = (tasksByProject[activeProjectId] || []).map(task =>
          task.id === taskId
            ? { ...task, status: toColumnId, done: toColumnId === 'done', progress: toColumnId === 'done' ? 100 : task.progress }
            : task
        )
        writeLocalJson(DEV_TASKS_KEY, tasksByProject)
        invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
      } else {
        await taskApi.updateStatus(taskId, toColumnId)
        invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
      }
    } catch (err) {
      console.error('Failed to move task:', err)
      // Revert status
      if (activeProjectId) {
        invalidateCache(`nexus_tasks_${activeProjectId}`)
        await fetchTasksForProject(activeProjectId)
      }
    }
  }, [activeProjectId, fetchTasksForProject])

  const updateTaskProgress = useCallback(async (taskId, newProgress) => {
    // Progress mapped to status updates in backend
    const computedStatus = newProgress === 100 ? 'done' : newProgress > 0 ? 'in_progress' : 'todo'
    try {
      if (isDevBypassSession()) {
        const tasksByProject = readLocalJson(DEV_TASKS_KEY, {})
        tasksByProject[activeProjectId] = (tasksByProject[activeProjectId] || []).map(task =>
          task.id === taskId ? { ...task, status: computedStatus, done: computedStatus === 'done', progress: newProgress } : task
        )
        writeLocalJson(DEV_TASKS_KEY, tasksByProject)
        if (activeProjectId) {
          invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
          await fetchTasksForProject(activeProjectId)
        }
        return
      }

      await taskApi.updateStatus(taskId, computedStatus)
      if (activeProjectId) {
        invalidateCache(`nexus_tasks_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
        await fetchTasksForProject(activeProjectId)
      }
    } catch (err) {
      console.error('Failed to update task progress:', err)
    }
  }, [activeProjectId, fetchTasksForProject])

  // ─── Team Members ───────────────────────────────────────
  const fetchMembers = useCallback(async (projectId) => {
    const cacheKey = `nexus_members_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setMembers(cached)
      return cached
    }

    try {
      if (isDevBypassSession()) {
        setMembers(user ? [{ ...user, role: 'leader', joined_at: new Date().toISOString() }] : [])
        return
      }

      const project = await projectApi.get(projectId)
      const projectMembers = Array.isArray(project?.project_members) ? project.project_members : []
      const membersData = projectMembers.map(member => ({
        ...(member.users || {}),
        role: member.role,
        can_review: member.can_review ?? false,
        role_badge: member.role_badge || '',
        skill_description: member.skill_description || '',
        joined_at: member.joined_at,
      }))
      setMembers(membersData)
      setCache(cacheKey, membersData, 10 * 60 * 1000)
      console.log('Members fetched:', membersData.length, 'members')
      return membersData
    } catch (err) {
      console.error('Error fetching members:', err)
    }
  }, [user, activeProjectId])

  const addMember = useCallback(async (member) => {
    // Managed via TeamManagement.jsx lookup and call
    if (activeProjectId) {
      invalidateCache(`nexus_members_${activeProjectId}`)
      await fetchMembers(activeProjectId)
    }
  }, [activeProjectId, fetchMembers])

  const removeMember = useCallback(async (memberId) => {
    if (!activeProjectId || !user?.id) return
    try {
      await teamApi.remove(activeProjectId, memberId, user.id)
      invalidateCache(`nexus_members_${activeProjectId}`, `nexus_dashboard_${activeProjectId}`)
      await fetchMembers(activeProjectId)
    } catch (err) {
      console.error('Error removing member:', err)
    }
  }, [activeProjectId, user?.id, fetchMembers])

  const leaveProject = useCallback(async (projectId) => {
    if (!projectId || !user?.id) return
    try {
      await teamApi.leave(projectId)
      if (activeProjectId === projectId) {
        setActiveProjectId(null)
      }
      invalidateProjectCache(projectId, user?.id)
      await fetchProjects()
    } catch (err) {
      console.error('Error leaving project:', err)
      throw err
    }
  }, [activeProjectId, fetchProjects, user?.id])

  // ─── Conflicts Logic ────────────────────────────────────
  const fetchConflicts = useCallback(async (projectId) => {
    if (!user?.id) return
    const cacheKey = `nexus_conflicts_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setConflictList(cached)
      return cached
    }
    if (isDevBypassSession()) {
      setConflictList([])
      return
    }

    try {
      const data = await conflictApi.getByProject(projectId, user.id)
      // Transform backend conflict shape → UI-expected shape
      const transformed = (data || []).map(c => {
        const raisedUser = c.raised_by_user || {}
        const againstUser = c.against_user || {}
        const raisedName = raisedUser.name || 'Unknown'
        const isTaskConflict = c.type === 'task_conflict'
        const againstName = againstUser.name || (isTaskConflict ? 'Project Leader' : 'Unknown')
        const isCritical = c.severity === 'serious'
        const createdAt = c.created_at ? new Date(c.created_at) : null
        const now = new Date()
        let timeLabel = ''
        if (createdAt) {
          const diffMs = now - createdAt
          const diffMins = Math.floor(diffMs / 60000)
          const diffHours = Math.floor(diffMs / 3600000)
          const diffDays = Math.floor(diffMs / 86400000)
          if (diffMins < 60) timeLabel = `${diffMins} min ago`
          else if (diffHours < 24) timeLabel = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
          else timeLabel = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
        }
        return {
          ...c,
          // UI display fields
          severity: isCritical ? 'Critical Block' : 'Minor Delay',
          severityColor: isCritical ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#ffdbcc] text-[#7b2f00]',
          severityIcon: isCritical ? 'error' : 'warning',
          barColor: isCritical ? 'bg-[#ba1a1a]' : 'bg-[#a44100]',
          tag: c.type === 'task_conflict' ? 'Task Conflict' : 'Team Conflict',
          icon: c.type === 'task_conflict' ? 'sync_problem' : 'arrow_forward',
          iconStyle: c.type === 'task_conflict' ? 'solid' : 'dashed',
          title: c.title || c.display_title || c.task?.title || c.description?.slice(0, 60) || 'Conflict',
          ticketNumber: c.ticket_number || c.ticketNumber || `CF-${String(c.id).slice(0, 8).toUpperCase()}`,
          desc: c.description || '',
          time: timeLabel,
          person1: {
            name: raisedName.split(' ').length > 1
              ? `${raisedName.split(' ')[0]} ${raisedName.split(' ').pop()[0]}.`
              : raisedName,
            initials: raisedName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
          },
          person2: {
            name: againstName.split(' ').length > 1
              ? `${againstName.split(' ')[0]} ${againstName.split(' ').pop()[0]}.`
              : againstName,
            initials: againstUser.name
              ? againstName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              : isTaskConflict
                ? 'PL'
                : againstName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
          },
        }
      })
      setConflictList(transformed)
      setCache(cacheKey, transformed, 3 * 60 * 1000)
    } catch (err) {
      console.error('Failed to fetch conflicts:', err)
    }
  }, [user?.id])

  const resolveConflict = useCallback(async (conflictId, resolution, notes) => {
    if (!user?.id || !activeProjectId) return
    try {
      invalidateCache(`nexus_conflicts_${activeProjectId}`)
      await conflictApi.action(conflictId, {
        action_type: 'resolved',
        leader_id: user.id,
        note: notes,
        ai_suggestion_used: false,
        params: { resolution }
      })
      await fetchConflicts(activeProjectId)
    } catch (err) {
      console.error('Failed to resolve conflict:', err)
    }
  }, [user?.id, activeProjectId, fetchConflicts])

  const updateConflictStatus = useCallback((conflictId, newStatus) => {
    setConflictList(prev =>
      prev.map(c => c.id === conflictId ? { ...c, status: newStatus } : c)
    )
  }, [])

  const getConflictById = useCallback((conflictId) => {
    return conflictList.find(c => c.id === conflictId) || null
  }, [conflictList])

  const sendConflictMessage = useCallback(async (conflictId, message, kind = 'message', title = '') => {
    if (!user?.id) return null
    try {
      const res = await conflictApi.addMessage(conflictId, user.id, message, kind, title)
      return res
    } catch (err) {
      console.error('Failed to send conflict message:', err)
      throw err
    }
  }, [user?.id])

  // ─── GitHub Logic ───────────────────────────────────────
  const fetchGithubSnapshot = useCallback(async (projectId) => {
    if (isDevBypassSession()) {
      setGithubSnapshot(null)
      return
    }

    try {
      const cacheKey = `nexus_github_${projectId}`
      const cached = getCache(cacheKey)
      if (cached) {
        setGithubSnapshot(cached)
        return
      }
      const data = await githubApi.getSnapshot(projectId)
      setGithubSnapshot(data)
      setCache(cacheKey, data, 10 * 60 * 1000)
    } catch (err) {
      console.error('Failed to fetch GitHub snapshot:', err)
    }
  }, [])

  const refreshGithub = useCallback(async () => {
    if (!activeProjectId) return
    if (isDevBypassSession()) {
      setGithubSnapshot(null)
      return null
    }

    try {
      invalidateCache(`nexus_github_${activeProjectId}`)
      const data = await githubApi.refresh(activeProjectId)
      setGithubSnapshot(data)
      setCache(`nexus_github_${activeProjectId}`, data, 10 * 60 * 1000)
      return data
    } catch (err) {
      console.error('Failed to refresh GitHub snapshot:', err)
      throw err
    }
  }, [activeProjectId])

  // ─── Google Drive Logic ──────────────────────────────────
  const fetchDriveSnapshot = useCallback(async (projectId) => {
    if (isDevBypassSession()) {
      setDriveSnapshot(null)
      return
    }

    try {
      const cacheKey = `nexus_drive_${projectId}`
      const cached = getCache(cacheKey)
      if (cached) {
        setDriveSnapshot(cached)
        return
      }
      const data = await driveApi.getSnapshot(projectId)
      setDriveSnapshot(data)
      setCache(cacheKey, data, 10 * 60 * 1000)
    } catch (err) {
      console.error('Failed to fetch Drive snapshot:', err)
    }
  }, [])

  const refreshDrive = useCallback(async () => {
    if (!activeProjectId) return
    if (isDevBypassSession()) {
      setDriveSnapshot(null)
      return null
    }

    try {
      invalidateCache(`nexus_drive_${activeProjectId}`)
      const data = await driveApi.refresh(activeProjectId)
      setDriveSnapshot(data)
      setCache(`nexus_drive_${activeProjectId}`, data, 10 * 60 * 1000)
      return data
    } catch (err) {
      console.error('Failed to refresh Drive snapshot:', err)
      throw err
    }
  }, [activeProjectId])

  const fetchProjectDashboard = useCallback(async (projectId) => {
    if (!projectId || isDevBypassSession()) {
      setProjectDashboard(null)
      return null
    }

    const cacheKey = `nexus_dashboard_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setProjectDashboard(cached)
      return cached
    }

    try {
      const data = await projectApi.getDashboard(projectId)
      setProjectDashboard(data)
      setCache(cacheKey, data, 5 * 60 * 1000)
      return data
    } catch (err) {
      console.error('Failed to fetch project dashboard:', err)
      setProjectDashboard(null)
      return null
    }
  }, [])

  const fetchMemberProgress = useCallback(async (projectId) => {
    if (!projectId || isDevBypassSession()) {
      setMemberProgress(null)
      return null
    }

    const cacheKey = `nexus_member_progress_${projectId}`
    const cached = getCache(cacheKey)
    if (cached) {
      setMemberProgress(cached)
      return cached
    }

    try {
      const data = await aiApi.getMemberProgress(projectId)
      setMemberProgress(data)
      setCache(cacheKey, data, 10 * 60 * 1000)
      return data
    } catch (err) {
      console.error('Failed to fetch member progress:', err)
      setMemberProgress(null)
      return null
    }
  }, [])

  const fetchInsightsBundle = useCallback(async (projectId, force = false) => {
    if (!projectId || isDevBypassSession()) {
      setInsightsBundle(null)
      setInsightsLoading(false)
      setInsightsError(false)
      return null
    }

    // 1. If we already have the data cached in state and don't require a fresh pull
    if (!force && insightsBundleRef.current && insightsBundleRef.current.project_id === projectId) {
      return insightsBundleRef.current
    }

    // 1b. If not in memory, check localStorage before hitting the network
    if (!force) {
      const localCached = getCache(`nexus_insights_bundle_${projectId}`)
      if (localCached) {
        const bundleWithId = { ...localCached, project_id: projectId }
        setInsightsBundle(bundleWithId)
        setInsightsLastFetched(new Date())
        return bundleWithId
      }
    }

    // 2. DEDUPLICATION: If an identical network request is already flying, reuse it!
    if (activeInsightsRequests.current[projectId]) {
      return activeInsightsRequests.current[projectId]
    }

    setInsightsLoading(true)
    setInsightsError(false)

    // Create the fetching promise chain
    const fetchPromise = (async () => {
      try {
        const data = await aiApi.getInsightsBundle(projectId, force)

        // Append the target projectId so components can verify context matches
        const bundleWithId = { ...data, project_id: projectId }

        setInsightsBundle(bundleWithId)
        setInsightsLastFetched(new Date())
        setCache(`nexus_insights_bundle_${projectId}`, bundleWithId, 45 * 60 * 1000)
        return bundleWithId
      } catch (err) {
        console.error(`Failed to fetch insights bundle for project ${projectId}:`, err)
        setInsightsError(true)
        throw err
      } finally {
        // Clean up the running promise registry immediately when finished
        delete activeInsightsRequests.current[projectId]
        setInsightsLoading(false)
      }
    })()

    // Register the ongoing request
    activeInsightsRequests.current[projectId] = fetchPromise
    return fetchPromise
  }, [])

  const fetchTokenUsage = useCallback(async (projectId) => {
    if (!user?.id || !projectId || isDevBypassSession()) return
    try {
      const data = await aiApi.getTokenBalance(projectId)
      setTokenUsage(data)
    } catch (err) {
      console.error('Failed to fetch token usage:', err)
      setTokenUsage(null)
    }
  }, [user?.id])

  // ─── Inbox Logic ────────────────────────────────────────
  const [inboxInvites, setInboxInvites] = useState([])
  const [inboxLoading, setInboxLoading] = useState(false)
  const fetchInbox = useCallback(async () => {
    if (!user?.id || isDevBypassSession()) {
      setInboxInvites([])
      return
    }
    setInboxLoading(true)
    try {
      const res = await fetch(`${apiBase}/api/invites/inbox`, {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      if (!res.ok) {
        setInboxInvites([])
        return
      }
      const data = await res.json()
      setInboxInvites(data || [])
    } catch (err) {
      console.error('Failed to fetch inbox:', err)
      setInboxInvites([])
    } finally {
      setInboxLoading(false)
    }
  }, [user?.id, session?.access_token])

  const acceptInvite = useCallback(async (inviteId) => {
    if (!inviteId || !session?.access_token) return
    try {
      const res = await fetch(`${apiBase}/api/invites/${inviteId}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: 'accept' }),
      })
      if (!res.ok) throw new Error('Failed to accept invite')
      setInboxInvites(prev => prev.filter(i => i.id !== inviteId))
      // Refresh projects list to show the new project
      if (user?.id) {
        invalidateCache(`nexus_projects_${user.id}`)
        await fetchProjects()
      }
    } catch (err) {
      console.error('Failed to accept invite:', err)
      throw err
    }
  }, [session?.access_token, user?.id, fetchProjects])

  const ignoreInvite = useCallback(async (inviteId) => {
    if (!inviteId || !session?.access_token) return
    try {
      const res = await fetch(`${apiBase}/api/invites/${inviteId}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: 'ignore' }),
      })
      if (!res.ok) throw new Error('Failed to ignore invite')
      setInboxInvites(prev => prev.filter(i => i.id !== inviteId))
    } catch (err) {
      console.error('Failed to ignore invite:', err)
      throw err
    }
  }, [session?.access_token])

  const unreadInboxCount = inboxInvites.length
  const hasInboxItems = inboxInvites.length > 0

  // ─── Notifications Logic ────────────────────────────────
  const addNotification = useCallback((notification) => {
    const newNotif = {
      id: `n-${Date.now()}`,
      read: false,
      time: 'Just now',
      ...notification,
    }
    setNotificationList(prev => [newNotif, ...prev])
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    if (!session?.access_token) return
    const oldList = [...notificationList]
    const optimisticList = oldList.map(n => ({ ...n, read: true }))
    setNotificationList(optimisticList)
    invalidateCache(`nexus_notifications_${user?.id}`)
    
    try {
      await fetch(`${apiBase}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
    } catch (err) {
      console.error('Failed to mark all notifications read:', err)
      // Revert optimistic update on failure
      setNotificationList(oldList)
      setCache(`nexus_notifications_${user?.id}`, oldList, 2 * 60 * 1000)
    }
  }, [session?.access_token, user?.id, notificationList])

  const fetchNotifications = useCallback(async ({ limit = 20, projectId } = {}) => {
    if (!session?.access_token) return
    const cacheKey = `nexus_notifications_${user?.id}`
    const cached = getCache(cacheKey)
    if (cached) {
      setNotificationList(cached)
      return
    }

    try {
      const params = new URLSearchParams({ limit: String(limit) })
      if (projectId) params.set('project_id', projectId)
      const res = await fetch(`${apiBase}/api/notifications?${params.toString()}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (!res.ok) return
      const data = await res.json()
      setNotificationList(data || [])
      setCache(cacheKey, data || [], 2 * 60 * 1000)
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    }
  }, [session?.access_token, user?.id])

  const markNotificationRead = useCallback(async (notificationId) => {
    if (!session?.access_token) return
    invalidateCache(`nexus_notifications_${user?.id}`)
    setNotificationList(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    )
    try {
      await fetch(`${apiBase}/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
    } catch (err) {
      console.error('Failed to mark notification read:', err)
    }
  }, [session?.access_token, user?.id])

  const refreshUnreadWhispers = useCallback(async (projectId) => {
    if (!user?.id || isDevBypassSession() || !projectId) {
      setUnreadWhisperCount(0)
      return 0
    }
    try {
      const { count } = await commsApi.getUnreadCount(projectId)
      setUnreadWhisperCount(count || 0)
      return count || 0
    } catch (err) {
      console.error('Failed to fetch unread whispers:', err)
      return 0
    }
  }, [user?.id])

  const refreshUnreadNotifications = useCallback(async () => {
    if (!user?.id || isDevBypassSession() || !session?.access_token) {
      setServerUnreadCount(0)
      return 0
    }
    try {
      const res = await fetch(`${apiBase}/api/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (!res.ok) return 0
      const data = await res.json()
      setServerUnreadCount(data.count || 0)
      return data.count || 0
    } catch (err) {
      console.error('Failed to fetch unread notification count:', err)
      return 0
    }
  }, [user?.id, session?.access_token])

  // Lightweight polling for notification unread badge (every 60s)
  useEffect(() => {
    if (!user?.id || isDevBypassSession()) return
    const interval = setInterval(async () => {
      const newCount = await refreshUnreadNotifications();
      setServerUnreadCount(prev => (prev !== newCount ? newCount : prev));
    }, 60000);
    // Fire once immediately
    (async () => {
      const initCount = await refreshUnreadNotifications();
      setServerUnreadCount(prev => (prev !== initCount ? initCount : prev));
    })();
    return () => clearInterval(interval)
  }, [user?.id, refreshUnreadNotifications])

  // ─── Project Selection ──────────────────────────────────
  const selectProject = useCallback((projectId) => {
    setActiveProjectId(projectId)
    setGithubSnapshot(null)
    setDriveSnapshot(null)
    if (projectId) {
      fetchTasksForProject(projectId)
      fetchMembers(projectId)
      fetchConflicts(projectId)
      fetchProjectDashboard(projectId)
      fetchMemberProgress(projectId)
      fetchTokenUsage(projectId)
      refreshUnreadWhispers(projectId)
      // Fetch insights bundle once per project session
      // Note: deduplication in fetchInsightsBundle prevents duplicate calls
      fetchInsightsBundle(projectId, false)
    }
    // Always fetch inbox when navigating anywhere
    fetchInbox()
  }, [fetchTasksForProject, fetchMembers, fetchConflicts, fetchProjectDashboard, refreshUnreadWhispers, fetchInbox, fetchInsightsBundle, fetchTokenUsage])

  // ─── Auth Session Logic ─────────────────────────────────
  const refreshUserRole = useCallback(async (projectId) => {
    if (!projectId || !user?.id || !session?.access_token) return
    try {
      const { data } = await supabase
        .from('project_members')
        .select('role, role_badge')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (data) {
        setUser(prev => prev ? ({
          ...prev,
          role: data.role,
          role_badge: data.role_badge || prev.role_badge,
        }) : prev)
      }
    } catch (err) {
      console.error('Failed to refresh user role:', err)
    }
  }, [user?.id, session?.access_token])

  const syncUserProfile = async (sessionInstance) => {
    // Guard against concurrent calls
    if (syncInProgress.current) {
      return
    }
    syncInProgress.current = true
    
    setProfileResolved(false)
    
    // Hoist these for use in catch block
    const provider = sessionInstance?.user?.app_metadata?.provider || sessionInstance?.user?.identities?.[0]?.provider || ''
    const isOAuthProvider = provider && provider !== 'email'
    const setupComplete = sessionInstance?.user?.user_metadata?.account_setup_complete === true
    
    try {
      // Call sync endpoint to ensure user exists in database
      const syncRes = await apiFetch(`${apiBase}/api/users/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionInstance.access_token}`,
        },
      })

      const wasCreated = syncRes?.ok && syncRes?.headers?.get('x-user-created') === 'true'
      
      // Only OAuth users need setup if they're newly created or haven't completed setup
      // Email users signup directly with password, so no setup needed
      const requiresSetup = isOAuthProvider && (wasCreated || !setupComplete)
      
      if (requiresSetup) {
        setNeedsAccountSetup(true)
        setSetupEmail(sessionInstance?.user?.email || '')
        setUser({
          id: sessionInstance.user.id,
          email: sessionInstance.user.email,
          name: sessionInstance.user.email?.split('@')[0] || 'User',
          username: sessionInstance.user.email?.split('@')[0] || 'User',
          role: 'member',
        })
      } else {
        setNeedsAccountSetup(false)
        setSetupEmail('')

        // Fetch user profile
        const res = await apiFetch(`${apiBase}/api/users/me`, {
          headers: { 'Authorization': `Bearer ${sessionInstance.access_token}` },
        })
        if (res.ok) {
          const profile = await res.json()
          setUser({
            id: profile.id || sessionInstance.user.id,
            email: profile.email || sessionInstance.user.email,
            name: profile.name || sessionInstance.user.email.split('@')[0],
            username: profile.name || sessionInstance.user.email.split('@')[0],
            github_username: profile.github_username,
            avatar_url: profile.avatar_url,
            created_at: profile.created_at,
            role: profile.role || 'member',
          })
        } else {
          setUser({
            id: sessionInstance.user.id,
            email: sessionInstance.user.email,
            name: sessionInstance.user.email?.split('@')[0] || 'User',
            username: sessionInstance.user.email?.split('@')[0] || 'User',
            role: 'member',
          })
        }
      }
    } catch (err) {
      console.error('Profile sync failed:', err)
      // Restore needsAccountSetup based on OAuth status and setup state
      setNeedsAccountSetup(isOAuthProvider && !setupComplete)
      if (isOAuthProvider && !setupComplete) {
        setSetupEmail(sessionInstance?.user?.email || '')
      } else {
        setSetupEmail('')
      }
      setUser({
        id: sessionInstance.user.id,
        email: sessionInstance.user.email,
        name: sessionInstance.user.email?.split('@')[0] || 'User',
        username: sessionInstance.user.email?.split('@')[0] || 'User',
        role: 'member',
      })
    } finally {
      syncInProgress.current = false
      setProfileResolved(true)
    }
  }

  useEffect(() => {
    // Track if component is still mounted to prevent state updates after unmount
    let isMounted = true
    let hasRestored = false
    
    const restoreSession = async () => {
      // Prevent multiple restore attempts
      if (hasRestored) {
        console.debug('restoreSession: already ran, skipping')
        return
      }
      hasRestored = true

      // Always check for OAuth callback params in the URL FIRST, before
      // trusting any localStorage cache. If we have auth params, the user
      // just came back from Google — we must process the callback regardless
      // of any previously cached session.
      const hash = window.location.hash || ''
      const search = window.location.search || ''
      const hasAuthParams = hash.includes('access_token') || hash.includes('refresh_token') || hash.includes('type=') ||
        search.includes('access_token') || search.includes('refresh_token') || search.includes('type=')
      const hasAuthError = hash.includes('error=') || search.includes('error=')
      const hasOAuthCallback = hasAuthParams || hasAuthError

      // If we already loaded valid session from localStorage AND there is no
      // incoming OAuth callback, we can skip the full Supabase restore.
      if (didLoadFromStorage.current && !hasOAuthCallback) {
        console.debug('restoreSession: using cached session from localStorage')
        // Still verify session with Supabase in background
        try {
          const { data: { session }, error } = await supabase.auth.getSession()
          if (!isMounted) return
          
          if (error || !session) {
            // Session expired, clear cache and let user re-auth
            console.debug('restoreSession: cached session expired, clearing')
            clearSessionFromStorage()
            setUser(null)
            setSession(null)
            setIsLoggedIn(false)
            setReadyToRoute(false)
            setAuthLoading(false)
            setSessionResolved(true)
            setProfileResolved(true)
            return
          }
          // Session still valid, sync profile
          setSession(session)
          setIsLoggedIn(true)
          await syncUserProfile(session)
        } catch (err) {
          console.error('restoreSession: error verifying cached session', err)
          if (!isMounted) return
          clearSessionFromStorage()
          setUser(null)
          setSession(null)
          setIsLoggedIn(false)
        }
        if (!isMounted) return
        setAuthLoading(false)
        setSessionResolved(true)
        setProfileResolved(true)
        return
      }

      // No valid cached session, do full restore from Supabase
      console.debug('restoreSession: no cached session, restoring from Supabase')

      // Capture any OAuth error message from the URL (hash or search) but
      // don't mutate the URL yet — wait until the SDK has had a chance
      // to detect the session from the URL.
      let oauthErrorMessage = null
      if (hasAuthError) {
        try {
          const hashParams = new URLSearchParams((hash || '').replace(/^#/, ''))
          const searchParams = new URLSearchParams((search || '').replace(/^\?/, ''))
          const raw = hashParams.get('error_description') || hashParams.get('error') || searchParams.get('error_description') || searchParams.get('error')
          oauthErrorMessage = raw ? decodeURIComponent(String(raw)) : null
        } catch (e) {
          oauthErrorMessage = null
        }
      }

      // Always ask the SDK for the current session — this internally waits
      // for the client's URL-detection/initialization promise so we avoid
      // racing with the SDK (the prior code attempted to parse the hash
      // manually using removed APIs and then wiped the URL too early).
      let currentSession = null
      try {
        const { data: { session: sdkSession }, error } = await supabase.auth.getSession()
        if (error) {
          const message = String(error.message || '')
          if (message.includes('Refresh Token Not Found') || message.includes('Invalid Refresh Token')) {
            await supabase.auth.signOut({ scope: 'global' }).catch(() => {})
          }
        }
        currentSession = sdkSession
      } catch (err) {
        console.error('Error restoring Supabase session:', err)
        await supabase.auth.signOut({ scope: 'global' }).catch(() => {})
        currentSession = null
      }

      // Safe to clean URL now — SDK already had its chance to read any
      // OAuth callback params.
      if (hasOAuthCallback) {
        try {
          window.history.replaceState({}, document.title, window.location.pathname)
        } catch (e) {
          /* ignore replaceState failures */
        }
      }

      if (oauthErrorMessage) {
        setOauthError(oauthErrorMessage)
      }

      setSession(currentSession)
      setIsLoggedIn(!!currentSession)
      setProfileResolved(false)
      
      if (currentSession?.user) {
        await syncUserProfile(currentSession)
      } else {
        setProfileResolved(true)
      }
      
      setAuthLoading(false)
      setSessionResolved(true)
    }

    restoreSession()

    // Cleanup on unmount
    return () => {
      isMounted = false
    }
  }, [])

  // ─── Separate effect for onAuthStateChange ─────────────────────────────────
  // This runs once on mount and persists for the component lifetime
  useEffect(() => {
    // Track last synced session to prevent duplicate syncs
    let lastSyncedUserId = null
    let isSyncing = false

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Skip TOKEN_REFRESHED - it's just a token update, not a real auth change
      if (event === 'TOKEN_REFRESHED') {
        setSession(newSession)
        setIsLoggedIn(!!newSession)
        setAuthLoading(false)
        return
      }

      // If same session we already have, skip everything
      if (newSession?.user?.id === currentSessionRef.current?.user?.id && currentSessionRef.current?.user) {
        return
      }

      setSession(newSession)
      setIsLoggedIn(!!newSession)

      // Only trigger profile sync if user actually changed (different user ID)
      const currentUserId = newSession?.user?.id
      const shouldSync = currentUserId && currentUserId !== lastSyncedUserId

      if (currentUserId && shouldSync && !isSyncing) {
        lastSyncedUserId = currentUserId
        isSyncing = true
        setSessionResolved(false)
        setProfileResolved(false)
        
        syncUserProfile(newSession).then(() => {
          isSyncing = false
          setAuthLoading(false)
          setSessionResolved(true)
          setProfileResolved(true)
        }).catch(err => {
          isSyncing = false
          console.error('Profile sync error:', err)
          setAuthLoading(false)
          setSessionResolved(true)
          setProfileResolved(true)
        })
      } else if (!currentUserId) {
        // User logged out
        setUser(null)
        setNeedsAccountSetup(false)
        setSetupEmail('')
        clearSessionFromStorage()
        setAuthLoading(false)
        setSessionResolved(true)
        setProfileResolved(true)
      } else {
        // Same user, just refresh the states
        setSessionResolved(true)
        setProfileResolved(true)
        setAuthLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // ─── Session Persistence & Heartbeat ─────────────────────────────────
  
  // Keep session ref in sync for onAuthStateChange comparison
  useEffect(() => {
    currentSessionRef.current = session
  }, [session])
  
  // Save session to localStorage whenever it updates
  useEffect(() => {
    if (user && session) {
      saveSessionToStorage(user, session)
    }
  }, [user, session])

  // Keep session alive with visibility API heartbeat
  useEffect(() => {
    if (!session) return
    
    const updateLastActive = () => {
      localStorage.setItem(SESSION_LAST_ACTIVE_KEY, Date.now().toString())
    }
    
    // Update last active on visibility change (tab switch back)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateLastActive()
      }
    }
    
    // Also update periodically while tab is active
    const heartbeatInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        updateLastActive()
      }
    }, 60000) // Every minute
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearInterval(heartbeatInterval)
    }
  }, [session])

  useEffect(() => {
    if (!user?.id || !activeProjectId || isDevBypassSession()) return

    const channel = supabase
      .channel(`whispers:${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'whispers',
        filter: `receiver_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.new.project_id === activeProjectId) {
          setUnreadWhisperCount(prev => prev + 1)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, activeProjectId])

  // Sync projects list when user logs in
  useEffect(() => {
    if (user?.id) {
      fetchProjects()
    }
  }, [user?.id, fetchProjects])

  // Fetch notifications on login so badge count shows immediately
  useEffect(() => {
    if (user?.id && session?.access_token) {
      fetchNotifications({ limit: 50 })
      fetchInbox()
    }
  }, [user?.id, session?.access_token])

  // Realtime subscription for live tasks updates
  useEffect(() => {
    if (!activeProjectId) return

    const channel = supabase.channel(`tasks:${activeProjectId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'tasks',
        filter: `project_id=eq.${activeProjectId}`,
      }, () => {
        try {
          invalidateCache(`nexus_tasks_${activeProjectId}`)
        } catch (e) {
          /* ignore cache errors */
        }
        fetchTasksForProject(activeProjectId)
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [activeProjectId, fetchTasksForProject])


  // ─── Computed Values ────────────────────────────────────
  const isMember = tokenUsage?.role === 'member'
  const computedYourProjects = useMemo(() => {
    const getDerivedProjectStats = (project) => {
      if (!project || project.id !== activeProjectId) return project
      const tasksCompleted = kanbanColumns.find(c => c.id === 'done')?.tasks?.length || 0
      const totalTasks = kanbanColumns.reduce((sum, col) => sum + col.tasks.length, 0)
      const progress = totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 100) : 0
      return { ...project, tasksCompleted, totalTasks, progress }
    }
    return yourProjects.map(getDerivedProjectStats)
  }, [yourProjects, activeProjectId, kanbanColumns])

  const computedAssignedProjects = useMemo(() => {
    const getDerivedProjectStats = (project) => {
      if (!project || project.id !== activeProjectId) return project
      const tasksCompleted = kanbanColumns.find(c => c.id === 'done')?.tasks?.length || 0
      const totalTasks = kanbanColumns.reduce((sum, col) => sum + col.tasks.length, 0)
      const progress = totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 100) : 0
      return { ...project, tasksCompleted, totalTasks, progress }
    }
    return assignedProjects.map(getDerivedProjectStats)
  }, [assignedProjects, activeProjectId, kanbanColumns])

  const dashboardStats = useMemo(() => {
    const tasksCompleted = kanbanColumns.find(c => c.id === 'done')?.tasks?.length || 0
    const totalTasks = kanbanColumns.reduce((sum, col) => sum + col.tasks.length, 0)
    const activeBlockers = conflictList.filter(c => c.status !== 'resolved').length
    const fallbackStatusCounts = {
      todo: kanbanColumns.find(c => c.id === 'todo')?.tasks?.length || 0,
      in_progress: kanbanColumns.find(c => c.id === 'in_progress')?.tasks?.length || 0,
      done: tasksCompleted,
    }
    if (projectDashboard) {
      return {
        tasksCompleted: projectDashboard.tasksCompleted ?? 0,
        totalTasks: projectDashboard.totalTasks ?? 0,
        activeBlockers: projectDashboard.activeBlockers ?? 0,
        commitsThisWeek: projectDashboard.commitsThisWeek ?? 0,
        overallProgress: projectDashboard.overallProgress ?? 0,
        statusCounts: projectDashboard.statusCounts || fallbackStatusCounts,
      }
    }
    // Fallback to simple calculation if projectDashboard is not available
    const fallbackOverallProgress = totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 100) : 0
    return {
      tasksCompleted,
      totalTasks,
      activeBlockers,
      commitsThisWeek: githubSnapshot?.commits?.length || driveSnapshot?.recent_changes?.length || 0,
      overallProgress: fallbackOverallProgress,
      statusCounts: fallbackStatusCounts,
    }
  }, [kanbanColumns, conflictList, githubSnapshot, projectDashboard])

  const dashboardDeadlines = useMemo(() => {
    return projectDashboard?.upcomingDeadlines || []
  }, [projectDashboard])

  const assignedTasksList = useMemo(() => {
    if (!user?.id) return []

    return kanbanColumns
      .flatMap(col => col.tasks.map(task => ({ ...task, columnId: col.id, columnLabel: col.label })))
      .filter(task => task.assigned_to === user.id)
      .map(task => ({
        ...task,
        desc: task.description || task.desc || '',
        priority: task.due_date && isTaskOverdue(task) ? 'Overdue' : 'Task',
        priorityColor: task.due_date && isTaskOverdue(task)
          ? 'bg-[#ffdad6] text-[#93000a]'
          : 'bg-[#dae2fd] text-[#464555]',
        status: isTaskComplete(task) ? 'Done' : task.columnLabel,
        statusDot: isTaskComplete(task) ? 'bg-[#3525cd]' : 'bg-[#a44100]',
      }))
  }, [kanbanColumns, user?.id])

  const memberGithubTotals = useMemo(() => {
    const commits = githubSnapshot?.commits || []
    const totals = {}

    members.forEach(member => {
      const githubUsername = (member.github_username || '').toLowerCase()
      const memberName = (member.name || '').toLowerCase()
      totals[member.id] = commits.filter(commit => {
        const authorLogin = (commit.author?.login || '').toLowerCase()
        const authorName = (commit.author?.name || '').toLowerCase()
        return (githubUsername && authorLogin === githubUsername) ||
          (memberName && authorName.includes(memberName))
      }).length
    })

    return totals
  }, [githubSnapshot, members])

  const teamPerformance = useMemo(() => {
    // Use new member progress data if available from backend
    if (memberProgress?.members?.length > 0) {
      return members.map(member => {
        const memberProgressData = memberProgress.members.find(m => m.user_id === member.id)
        if (memberProgressData) {
          return {
            id: member.id,
            name: member.name || member.email || 'Unnamed member',
            role: member.role || 'member',
            score: memberProgressData.combined_score || 0,
            taskCompletionRate: memberProgressData.task_completion_rate || 0,
            verificationHealth: memberProgressData.verification_health || 0,
            githubActivityIndex: memberProgressData.github_activity_index || null,
            completedTasks: memberProgressData.completed || 0,
            totalTasks: memberProgressData.total || 0,
            isMe: member.id === user?.id,
          }
        }
        // Fallback to old calculation
        const memberTasks = kanbanColumns.flatMap(col => col.tasks).filter(task => task.assigned_to === member.id)
        const doneTasks = memberTasks.filter(task => task.status === 'done' || task.done).length
        const taskScore = memberTasks.length > 0 ? Math.round((doneTasks / memberTasks.length) * 100) : 0
        const commitScore = Math.min(100, (memberGithubTotals[member.id] || 0) * 10)
        const score = memberTasks.length > 0 || commitScore > 0
          ? Math.round((taskScore * 0.7) + (commitScore * 0.3))
          : 0

        return {
          id: member.id,
          name: member.name || member.email || 'Unnamed member',
          role: member.role || 'member',
          score,
          isMe: member.id === user?.id,
        }
      })
    }
    
    // Old calculation when no member progress data available
    return members.map(member => {
      const memberTasks = kanbanColumns.flatMap(col => col.tasks).filter(task => task.assigned_to === member.id)
      const doneTasks = memberTasks.filter(task => task.status === 'done' || task.done).length
      const taskScore = memberTasks.length > 0 ? Math.round((doneTasks / memberTasks.length) * 100) : 0
      const commitScore = Math.min(100, (memberGithubTotals[member.id] || 0) * 10)
      const score = memberTasks.length > 0 || commitScore > 0
        ? Math.round((taskScore * 0.7) + (commitScore * 0.3))
        : 0

      return {
        id: member.id,
        name: member.name || member.email || 'Unnamed member',
        role: member.role || 'member',
        score,
        isMe: member.id === user?.id,
      }
    })
  }, [kanbanColumns, memberGithubTotals, members, memberProgress, user?.id])

  const timelineMembers = useMemo(() => {
    return members.map(member => {
      const performance = teamPerformance.find(item => item.id === member.id)
      const score = performance?.score || 0
      const memberConflicts = conflictList.filter(conflict =>
        conflict.status !== 'resolved' &&
        (conflict.raised_by === member.id || conflict.against === member.id)
      )

      return {
        id: member.id,
        name: member.name || member.email || 'Unnamed member',
        role: member.role || 'member',
        initials: getInitials(member.name || member.email),
        stroke: memberConflicts.length ? '#ba1a1a' : '#3525cd',
        offset: 283 * (1 - score / 100),
        blocked: memberConflicts.length > 0,
        status: memberConflicts.length ? 'Blocked' : `${score}% complete`,
        statusColor: memberConflicts.length ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#e6f8ee] text-[#0f7a4b]',
      }
    })
  }, [conflictList, members, teamPerformance])

  const activityTimeline = useMemo(() => {
    const taskItems = kanbanColumns
      .flatMap(col => col.tasks)
      .slice(-6)
      .map(task => ({
        icon: isTaskComplete(task) ? 'task_alt' : 'assignment',
        iconBg: isTaskComplete(task) ? 'bg-[#e6f8ee] text-[#0f7a4b]' : 'bg-[#eaedff] text-[#3525cd]',
        title: task.title || 'Task update',
        desc: `${isTaskComplete(task) ? 'Completed' : 'Current status'}: ${task.status || 'todo'}`,
        time: task.due_date ? new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No due date',
        urgent: task.due_date && isTaskOverdue(task),
      }))

    const conflictItems = conflictList
      .filter(conflict => conflict.status !== 'resolved')
      .slice(0, 4)
      .map(conflict => ({
        icon: 'warning',
        iconBg: 'bg-[#ffdad6] text-[#93000a]',
        title: conflict.title || 'Open conflict',
        desc: conflict.description || conflict.desc || 'Conflict requires leader review.',
        time: conflict.created_at ? new Date(conflict.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Open',
        urgent: true,
      }))

    return [...conflictItems, ...taskItems].slice(0, 8)
  }, [conflictList, kanbanColumns])

  const unreadNotificationCount = useMemo(() => {
    // Use server value directly for badge count, fallback to client-side if server count is 0
    return serverUnreadCount > 0 ? serverUnreadCount : notificationList.filter(n => !n.read).length
  }, [notificationList, serverUnreadCount])

  const fetchNotificationsWithForce = useCallback(async ({ limit = 20, projectId, force = false } = {}) => {
    if (!session?.access_token) return
    const cacheKey = `nexus_notifications_${user?.id}`
    if (!force) {
      const cached = getCache(cacheKey)
      if (cached) {
        setNotificationList(cached)
        return
      }
    }

    try {
      const params = new URLSearchParams({ limit: String(limit) })
      if (projectId) params.set('project_id', projectId)
      const res = await fetch(`${apiBase}/api/notifications?${params.toString()}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (!res.ok) return
      const data = await res.json()
      setNotificationList(data || [])
      if (!force) {
        setCache(cacheKey, data || [], 2 * 60 * 1000)
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    }
  }, [session?.access_token, user?.id])

  const computedHeatmapData = useMemo(() => {
    const commits = githubSnapshot?.commits || []
    const teamMembersList = members || []

    if (!commits.length) return []

    return teamMembersList.map(member => {
      // Find commits by this member's github_username
      const memberCommits = commits.filter(c => {
        const authorLogin = c.author?.login || ''
        const authorName = c.author?.name || ''
        const mGithub = member.github_username || ''
        const mName = member.name || ''
        return (mGithub && authorLogin.toLowerCase() === mGithub.toLowerCase()) ||
          (mName && authorName.toLowerCase().includes(mName.toLowerCase()))
      })

      // Count commits per day for the last 7 days
      const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - index))
        const dateStr = date.toISOString().slice(0, 10)

        const count = memberCommits.filter(c => {
          const cDate = c.committed_at || ''
          return cDate.slice(0, 10) === dateStr
        }).length

        return Math.min(4, count)
      })

      const total = memberCommits.length

      return {
        name: member.name || member.github_username || 'Member',
        days,
        total
      }
    })
  }, [githubSnapshot, members])

  const computedPullRequests = useMemo(() => {
    const prs = githubSnapshot?.pull_requests || []
    if (!prs.length) return []

    return prs.map(pr => {
      const isMerged = !!pr.merged_at
      const isClosed = pr.state === 'closed' && !isMerged
      const status = isMerged ? 'Merged' : isClosed ? 'Closed' : 'Open'
      const statusColor = isMerged
        ? 'bg-[#f3e8ff] text-[#6b21a8] border border-[#e9d5ff]'
        : isClosed
          ? 'bg-[#e2e7ff] text-[#464555] border border-[#c7c4d8]'
          : 'bg-[#d5e3fc] text-[#0052cc]'

      return {
        title: pr.title,
        author: pr.user?.login || 'External',
        status,
        statusColor,
        updated: pr.merged_at
          ? new Date(pr.merged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : pr.state === 'closed'
            ? 'Closed'
            : 'Active',
        strikethrough: isClosed
      }
    })
  }, [githubSnapshot])

  // ─── Login/Auth Functions ──────────────────────────────
  const login = useCallback(async (email, password) => {
    setAuthLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setAuthLoading(false)
      throw error
    }
  }, [])

  const oauthLogin = useCallback(async (provider) => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
        queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined,
        skipBrowserRedirect: true,
      },
    })
    if (error) throw error

    if (!data?.url) {
      throw new Error('OAuth initialization failed: no redirect URL returned.')
    }

    window.location.assign(data.url)
  }, [])

  const logout = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'global' })
    setUser(null)
    setSession(null)
    setIsLoggedIn(false)
  }, [])

  

  const signup = useCallback(async (email, password, metadata = {}) => {
    setAuthLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: Object.keys(metadata).length ? { data: metadata } : undefined,
    })
    if (error) {
      setAuthLoading(false)
      throw error
    }
    setAuthLoading(false)
    return data
  }, [])

  // ─── Context Value ──────────────────────────────────────
  const value = useMemo(() => ({
  // Auth
  user,
  setUser,
  refreshUserRole,
  isLoggedIn,
  authLoading,
  sessionResolved,
  needsAccountSetup,
  setupEmail,
  oauthError,
  clearOauthError,
  login,
  oauthLogin,
  logout,
  signup,
  isGithubLinked,
  linkGithub,
  // Profile
  updateProfile,
  changePassword,
  markAccountSetupComplete,
  // Projects
  yourProjects: computedYourProjects,
  assignedProjects: computedAssignedProjects,
  addProject,
  updateProject,
  deleteProject,
  getProjectById,
  selectProject,
  activeProjectId,
  workspaceData,
  fetchWorkspace,
  // Tasks / Kanban
  kanbanColumns,
  fetchTasksForProject,
  addTask,
  updateTask,
  moveTask,
  updateTaskProgress,
  // Team
  members,
  addMember,
  removeMember,
  leaveProject,
  fetchMembers,
  // Conflicts
  conflictList,
  resolveConflict,
  updateConflictStatus,
  getConflictById,
  sendConflictMessage,
  fetchConflicts,
  // Notifications
  notificationList,
  addNotification,
  markAllNotificationsRead,
  unreadNotificationCount,
  fetchNotifications,
  markNotificationRead,
  fetchNotificationsWithForce,
  serverUnreadCount,
  // Inbox
  inboxInvites,
  fetchInbox,
  acceptInvite,
  ignoreInvite,
  unreadInboxCount,
  hasInboxItems,
  // Whispers
  unreadWhisperCount,
  refreshUnreadWhispers,
  setUnreadWhisperCount,
  // GitHub
  heatmapData: computedHeatmapData,
  pullRequests: computedPullRequests,
  githubSnapshot,
  fetchGithubSnapshot,
  refreshGithub,
  // Google Drive
  driveSnapshot,
  fetchDriveSnapshot,
  refreshDrive,
  // Connector chat state
  isConnectorChatOpen,
  setIsConnectorChatOpen,
  // Timeline
  timelineMembers,
  activityTimeline,
  upcomingDeadlines: dashboardDeadlines,
  // Personal Overview
  assignedTasksList,
  // Member Progress (new 4-score breakdown)
  memberProgress,
  // Token Usage
  tokenUsage,
  fetchTokenUsage,
  isMember,
  // Insights Bundle
  insightsBundle,
  insightsLoading,
  insightsError,
  insightsLastFetched,
  fetchInsightsBundle,
  // Computed
  dashboardStats,
  fetchProjectDashboard,
  fetchMemberProgress,
  profileResolved,
  oauthError,
  clearOauthError,
  readyToRoute,
}), [
  user,
  setUser,
  refreshUserRole,
  isLoggedIn,
  authLoading,
  sessionResolved,
  needsAccountSetup,
  setupEmail,
  oauthError,
  clearOauthError,
  login,
  oauthLogin,
  logout,
  signup,
  isGithubLinked,
  linkGithub,
  updateProfile,
  changePassword,
  markAccountSetupComplete,
  computedYourProjects,
  computedAssignedProjects,
  addProject,
  updateProject,
  deleteProject,
  getProjectById,
  selectProject,
  activeProjectId,
  workspaceData,
  fetchWorkspace,
  kanbanColumns,
  fetchTasksForProject,
  addTask,
  updateTask,
  moveTask,
  updateTaskProgress,
  members,
  addMember,
  removeMember,
  leaveProject,
  fetchMembers,
  conflictList,
  resolveConflict,
  updateConflictStatus,
  getConflictById,
  sendConflictMessage,
  fetchConflicts,
  notificationList,
  addNotification,
  markAllNotificationsRead,
  unreadNotificationCount,
  fetchNotifications,
  markNotificationRead,
  fetchNotificationsWithForce,
  serverUnreadCount,
  inboxInvites,
  fetchInbox,
  acceptInvite,
  ignoreInvite,
  unreadInboxCount,
  hasInboxItems,
  unreadWhisperCount,
  refreshUnreadWhispers,
  setUnreadWhisperCount,
  computedHeatmapData,
  computedPullRequests,
  githubSnapshot,
  fetchGithubSnapshot,
  refreshGithub,
  driveSnapshot,
  fetchDriveSnapshot,
  refreshDrive,
  isConnectorChatOpen,
  setIsConnectorChatOpen,
  timelineMembers,
  activityTimeline,
  dashboardDeadlines,
  assignedTasksList,
  memberProgress,
  tokenUsage,
  fetchTokenUsage,
  isMember,
  insightsBundle,
  insightsLoading,
  insightsError,
  insightsLastFetched,
  fetchInsightsBundle,
  dashboardStats,
  fetchProjectDashboard,
  fetchMemberProgress,
  profileResolved,
  readyToRoute,
])
    

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}

export { AppProvider, useApp };