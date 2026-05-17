import { useCallback, useEffect, useMemo, useState } from 'react'
import { github as githubApi } from '../lib/api.js'
import {
  calcDeadlineHealth,
  calcMemberCombinedScore,
  calcMemberGithubScore,
  calcMemberTaskProgress,
  calcProjectProgress,
} from '../lib/progress'
import { useProject } from './useProject.js'
import { useTasks } from './useTasks.js'

const DAY_MS = 24 * 60 * 60 * 1000

function getSnapshotCommitsByMember(githubSnapshot, githubUsername) {
  const commits = githubSnapshot?.commits || []
  return commits.filter((commit) => {
    const author = commit?.author || {}
    const candidate = `${author.login || ''} ${author.name || ''}`.toLowerCase()
    return candidate.includes(String(githubUsername || '').toLowerCase())
  })
}

function buildActivityTimeline(tasks, githubSnapshot) {
  const taskEvents = (tasks || [])
    .filter((task) => task.status === 'done' || task.status === 'completed')
    .map((task) => ({
      id: `task-${task.id}`,
      type: 'task',
      label: `Task completed: ${task.title}`,
      time: task.created_at || task.due_date || null,
      userId: task.assigned_to,
    }))

  const commitEvents = (githubSnapshot?.commits || []).map((commit) => ({
    id: `commit-${commit.sha}`,
    type: 'commit',
    label: commit.message || 'Commit pushed',
    time: commit.committed_at || null,
    userId: commit?.author?.login || null,
  }))

  return [...taskEvents, ...commitEvents]
    .filter((event) => event.time)
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 20)
}

function buildDailyActivity(tasks, githubSnapshot, members) {
  const taskCounts = new Map()
  const commitCounts = new Map()

  for (const task of tasks || []) {
    if (!(task.status === 'done' || task.status === 'completed')) continue
    const key = (task.created_at || task.due_date || '').slice(0, 10)
    if (!key) continue
    taskCounts.set(key, (taskCounts.get(key) || 0) + 1)
  }

  for (const commit of githubSnapshot?.commits || []) {
    const key = (commit.committed_at || '').slice(0, 10)
    if (!key) continue
    commitCounts.set(key, (commitCounts.get(key) || 0) + 1)
  }

  const days = []
  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date()
    date.setDate(date.getDate() - index)
    const key = date.toISOString().slice(0, 10)
    days.push({
      day: key.slice(5),
      commits: commitCounts.get(key) || 0,
      tasks: taskCounts.get(key) || 0,
      total: (commitCounts.get(key) || 0) + (taskCounts.get(key) || 0),
    })
  }

  return days
}

function buildHeatmap(githubSnapshot, members) {
  const commits = githubSnapshot?.commits || []
  const totalsByDay = new Map()

  for (const commit of commits) {
    const key = (commit.committed_at || '').slice(0, 10)
    if (!key) continue
    totalsByDay.set(key, (totalsByDay.get(key) || 0) + 1)
  }

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const key = date.toISOString().slice(0, 10)
    return {
      day: key.slice(5),
      count: totalsByDay.get(key) || 0,
    }
  })
}

function hasRecentCommit(githubSnapshot, githubUsername) {
  const commits = getSnapshotCommitsByMember(githubSnapshot, githubUsername)
  if (!commits.length) return false

  const newestCommit = commits.reduce((latest, commit) => {
    if (!latest) return commit
    return new Date(commit.committed_at) > new Date(latest.committed_at) ? commit : latest
  }, null)

  if (!newestCommit?.committed_at) return false
  return Date.now() - new Date(newestCommit.committed_at).getTime() <= 48 * DAY_MS
}

export function useProgress(projectId, currentUserId) {
  const { project, members, isLeader, loading: projectLoading, error: projectError, refetch: refetchProject } = useProject(projectId, currentUserId)
  const { tasks, loading: tasksLoading, error: tasksError, refetch: refetchTasks } = useTasks(projectId)
  const [githubSnapshot, setGithubSnapshot] = useState(null)
  const [githubLoading, setGithubLoading] = useState(true)
  const [githubError, setGithubError] = useState(null)

  const fetchGithubSnapshot = useCallback(async () => {
    if (!projectId) {
      setGithubSnapshot(null)
      setGithubLoading(false)
      return
    }

    setGithubLoading(true)
    setGithubError(null)

    if (projectId.startsWith('demo')) {
      const mockSnapshot = {
        commits: [
          {
            sha: 'sha-1',
            message: 'feat: launch primary Luminous UI theme layout',
            committed_at: '2026-05-17T12:00:00Z',
            author: { login: 'Kazuha-san', name: 'Alex Rivera' },
          },
          {
            sha: 'sha-2',
            message: 'docs: detail coordinator design tokens and widgets',
            committed_at: '2026-05-16T14:30:00Z',
            author: { login: 'Kazuha-san', name: 'Alex Rivera' },
          },
          {
            sha: 'sha-3',
            message: 'refactor: optimize dynamic layout query responsiveness',
            committed_at: '2026-05-15T09:15:00Z',
            author: { login: 'sarahchen', name: 'Sarah Chen' },
          },
        ],
      }
      setGithubSnapshot(mockSnapshot)
      setGithubLoading(false)
      return
    }

    try {
      const snapshot = await githubApi.getSnapshot(projectId)
      setGithubSnapshot(snapshot)
    } catch (error) {
      setGithubError(error.message || 'Failed to load GitHub data')
      setGithubSnapshot(null)
    } finally {
      setGithubLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    fetchGithubSnapshot()
  }, [fetchGithubSnapshot])

  const projectProgress = useMemo(() => calcProjectProgress(tasks), [tasks])
  const deadlineHealth = useMemo(() => calcDeadlineHealth(project?.deadline, projectProgress), [project?.deadline, projectProgress])

  const memberStats = useMemo(() => {
    return (members || []).map((member) => {
      const taskProgress = calcMemberTaskProgress(tasks, member.id)
      const githubScore = calcMemberGithubScore(githubSnapshot, member.github_username)
      const combinedScore = calcMemberCombinedScore(taskProgress, githubScore)

      return {
        user: member,
        taskProgress,
        githubScore,
        combinedScore,
        inactive: !hasRecentCommit(githubSnapshot, member.github_username),
      }
    })
  }, [members, tasks, githubSnapshot])

  const activityTimeline = useMemo(() => buildActivityTimeline(tasks, githubSnapshot), [tasks, githubSnapshot])
  const activitySeries = useMemo(() => buildDailyActivity(tasks, githubSnapshot, members), [tasks, githubSnapshot, members])
  const heatmap = useMemo(() => buildHeatmap(githubSnapshot, members), [githubSnapshot, members])

  const loading = projectLoading || tasksLoading || githubLoading
  const error = projectError || tasksError || githubError

  const refetch = useCallback(async () => {
    await Promise.all([refetchProject(), refetchTasks(), fetchGithubSnapshot()])
  }, [fetchGithubSnapshot, refetchProject, refetchTasks])

  return {
    project,
    members,
    isLeader,
    tasks,
    projectProgress,
    memberStats,
    deadlineHealth,
    githubSnapshot,
    activityTimeline,
    activitySeries,
    heatmap,
    loading,
    error,
    refetch,
  }
}