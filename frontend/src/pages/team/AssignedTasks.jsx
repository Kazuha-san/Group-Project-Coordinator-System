import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { aiApi, taskApi } from '@/services/api'
import { getDailyRemaining } from '@/lib/dailyLimit'
import TaskCompletionReportModal from '@/components/common/TaskCompletionReportModal'

const TASK_TODOS_KEY = 'nexus_task_todos_v1'
const TASK_NOTES_KEY = 'nexus_task_notes_v1'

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

function parseStepSuggestions(rawText) {
  if (!rawText) return []

  const todoSectionMatch = rawText.match(/todo list\s*([\s\S]*?)(?:\n\s*reasoning\b|\n\s*advice\b|\n\s*summary\b|$)/i)
  const sourceText = todoSectionMatch ? todoSectionMatch[1] : rawText
  const normalizedText = sourceText.replace(/\r\n/g, '\n').trim()
  let lines = normalizedText.split(/\n+/).map(line => line.trim()).filter(Boolean)

  if (lines.length === 1) {
    const inlineSplit = normalizedText.split(/(?=\d+[.)]\s+)/g)
    if (inlineSplit.length > 1) {
      lines = inlineSplit.map(line => line.trim()).filter(Boolean)
    }
  }

  const parsedSteps = lines
    .map(line => line.replace(/^[-*]\s*/, ''))
    .map(line => {
      const numberedMatch = line.match(/^\d+[.)]\s*(.*)$/)
      if (!numberedMatch) return null
      const content = numberedMatch[1].trim()
      const splitIndex = content.search(/\s*[:–—]\s*/)
      if (splitIndex > 0) {
        return {
          title: content.slice(0, splitIndex).replace(/\*\*/g, '').trim(),
          description: content.slice(splitIndex + 1).replace(/\*\*/g, '').trim(),
        }
      }
      return { title: content.replace(/\*\*/g, '').trim(), description: '' }
    })
    .filter(step => step && step.title)

  if (parsedSteps.length > 0) {
    return parsedSteps
  }

  const inlineItems = normalizedText.split(/(?=\d+[.)]\s+)/g)
  return inlineItems
    .map(item => item.trim())
    .filter(Boolean)
    .map(line => {
      const numberedMatch = line.match(/^\d+[.)]\s*(.*)$/)
      if (!numberedMatch) return null
      const content = numberedMatch[1].trim()
      const splitIndex = content.search(/[:–—-]/)
      if (splitIndex > 0) {
        return {
          title: content.slice(0, splitIndex).replace(/\*\*/g, '').trim(),
          description: content.slice(splitIndex + 1).replace(/\*\*/g, '').trim(),
        }
      }
      return { title: content.replace(/\*\*/g, '').trim(), description: '' }
    })
    .filter(step => step && step.title)
}

function extractAiSuggestionReasoning(rawText) {
  if (!rawText) return ''

  const normalizedText = rawText.replace(/\r\n/g, '\n').trim()
  const lines = normalizedText.split(/\n+/).map(line => line.trim()).filter(Boolean)

  const reasoningHeaderIndex = lines.findIndex(line => /^reasoning[:\-]?/i.test(line))
  if (reasoningHeaderIndex >= 0) {
    const headerLine = lines[reasoningHeaderIndex]
    const sameLineMatch = headerLine.match(/^reasoning[:\-]?\s*(.*)$/i)
    if (sameLineMatch && sameLineMatch[1]) {
      return sameLineMatch[1].trim()
    }

    const reasoningLines = lines.slice(reasoningHeaderIndex + 1)
      .filter(line => !/^\d+[.)]\s+/i.test(line))
    if (reasoningLines.length) {
      return reasoningLines.join(' ').trim()
    }
  }

  const stepEndIndex = lines.reduce((lastIndex, line, idx) => {
    if (/^\d+[.)]\s+/.test(line) || /^[-*]\s+/.test(line)) {
      return idx
    }
    return lastIndex
  }, -1)

  if (stepEndIndex >= 0 && stepEndIndex < lines.length - 1) {
    const afterSteps = lines.slice(stepEndIndex + 1)
      .filter(line => !/^(summary|todo list|advice|reasoning|explanation|here are|here's|below are|your personalized|suggested next steps|next steps)/i.test(line))
    if (afterSteps.length) {
      return afterSteps.join(' ').trim()
    }
  }

  return 'These steps are designed to clarify the task, break it into concrete actions, and keep progress aligned with the task requirements.'
}

function formatDueDate(value) {
  if (!value) return 'No due date'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AssignedTasks() {
  const { projectId } = useParams()
  const { kanbanColumns, updateTaskProgress, user, githubSnapshot } = useApp()
  const [selectedTask, setSelectedTask] = useState(null)
  const [progress, setProgress] = useState(0)
  const [stepText, setStepText] = useState('')
  const [stepSuggestions, setStepSuggestions] = useState([])
  const [stepPrompt, setStepPrompt] = useState('')
  const [stepMessages, setStepMessages] = useState([])
  const [stepLoading, setStepLoading] = useState(false)
  const [stepError, setStepError] = useState('')
  const [aiSuggestedReasoning, setAiSuggestedReasoning] = useState('')
  const dailyRemaining = projectId ? getDailyRemaining(projectId) : 0
  const [todoDraft, setTodoDraft] = useState('')
  const [taskTodoMap, setTaskTodoMap] = useState(() => readLocalJson(TASK_TODOS_KEY, {}))
  const [taskNotesMap, setTaskNotesMap] = useState(() => readLocalJson(TASK_NOTES_KEY, {}))
  const [showTodoOptions, setShowTodoOptions] = useState(false)
  const [deleteMode, setDeleteMode] = useState(false)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const todoListRef = useRef(null)
  const autoProgressSyncedRef = useRef({})

  const { showToast } = useToast()

  useEffect(() => {
    writeLocalJson(TASK_TODOS_KEY, taskTodoMap)
  }, [taskTodoMap])

  useEffect(() => {
    writeLocalJson(TASK_NOTES_KEY, taskNotesMap)
  }, [taskNotesMap])

  const assignedTasks = useMemo(() => {
    return kanbanColumns
      .flatMap(col => col.tasks.map(task => ({
        ...task,
        desc: task.description || task.desc || '',
        due: task.due || task.due_date,
        columnId: col.id,
        columnLabel: col.label,
      })))
      .filter(task => task.assigned_to === user?.id)
  }, [kanbanColumns, user?.id])

  const getTaskDescription = useCallback((task) => {
    return task?.description || task?.desc || ''
  }, [])

  const openTaskModal = useCallback((task) => {
    setSelectedTask(task)
    setShowTodoOptions(false)
    setDeleteMode(false)
    autoProgressSyncedRef.current[task.id] = Number(task.progress || 0)
    setStepText('')
    setStepSuggestions([])
    setStepError('')
    setStepPrompt('')
    setAiSuggestedReasoning('')
    setStepMessages([])
  }, [])

  const selectedTaskTodos = useMemo(() => {
    if (!selectedTask?.id) return []
    return taskTodoMap[selectedTask.id] || []
  }, [selectedTask?.id, taskTodoMap])

  const selectedTaskNotes = useMemo(() => {
    if (!selectedTask?.id) return ''
    return taskNotesMap[selectedTask.id] || ''
  }, [selectedTask?.id, taskNotesMap])

  const latestAssistantMessage = useMemo(() => {
    return [...stepMessages].reverse().find(message => message.role === 'assistant')?.content || ''
  }, [stepMessages])

  const canAddAiTodos = useMemo(() => {
    return stepSuggestions.length > 0
  }, [stepSuggestions])

  const todoStats = useMemo(() => {
    const total = selectedTaskTodos.length
    const done = selectedTaskTodos.filter(item => item.done).length
    return {
      total,
      done,
      completionRatio: total > 0 ? done / total : 0,
    }
  }, [selectedTaskTodos])

  const taskCommitHits = useMemo(() => {
    if (!selectedTask || !user || !githubSnapshot?.commits) return 0

    const title = (selectedTask.title || '').toLowerCase()
    const keywords = title.split(/\s+/).filter(word => word.length > 3)
    const githubUsername = (user.github_username || '').toLowerCase()
    const memberName = (user.name || '').toLowerCase()

    return githubSnapshot.commits.filter(commit => {
      const authorLogin = ((commit.author || {}).login || '').toLowerCase()
      const authorName = ((commit.author || {}).name || '').toLowerCase()
      const sameAuthor = (githubUsername && authorLogin === githubUsername) || (memberName && authorName.includes(memberName))
      if (!sameAuthor) return false

      const message = (commit.message || '').toLowerCase()
      if (title && message.includes(title)) return true
      return keywords.some(keyword => message.includes(keyword))
    }).length
  }, [githubSnapshot?.commits, selectedTask, user])

  const githubProgressScore = useMemo(() => Math.min(30, taskCommitHits * 10), [taskCommitHits])

  const computedProgress = useMemo(() => {
    const todoScore = todoStats.completionRatio * 70
    return Math.round(todoScore + githubProgressScore)
  }, [todoStats.completionRatio, githubProgressScore])

  useEffect(() => {
    if (selectedTask) {
      setProgress(computedProgress)
    }
  }, [selectedTask, computedProgress])

  useEffect(() => {
    if (!selectedTask?.id) return

    const syncedProgress = autoProgressSyncedRef.current[selectedTask.id]
    if (syncedProgress === computedProgress) return

    const timeoutId = window.setTimeout(() => {
      autoProgressSyncedRef.current[selectedTask.id] = computedProgress
      updateTaskProgress(selectedTask.id, computedProgress)
    }, 700)

    return () => window.clearTimeout(timeoutId)
  }, [computedProgress, selectedTask?.id, updateTaskProgress])

  useEffect(() => {
    if (!deleteMode && !showTodoOptions) return

    const handleOutsideClick = (event) => {
      if (todoListRef.current && !todoListRef.current.contains(event.target)) {
        setDeleteMode(false)
        setShowTodoOptions(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [deleteMode, showTodoOptions])

  const loadStepSuggestions = useCallback(async (focus = '') => {
    if (!projectId || !user?.id) return
    const question = focus.trim()
    if (!question) return

    setStepLoading(true)
    setStepError('')
    setStepText('')
    setStepSuggestions([])
    setStepMessages(prev => [...prev, { role: 'user', content: question }])
    setStepPrompt('')

    try {
      if (dailyRemaining === 0) {
        throw new Error('Daily AI call limit reached for today.')
      }
      const response = await aiApi.streamSteps(projectId, user.id, {
        mode: 'task_chat',
        focus: question,
        taskId: selectedTask?.id || '',
        taskTitle: selectedTask?.title || '',
        taskDescription: getTaskDescription(selectedTask),
        taskStatus: selectedTask?.done ? 'done' : 'active',
        taskDueDate: selectedTask?.due_date || '',
      })

      if (!response.ok) {
        throw new Error(await response.text())
      }

      const reader = response.body?.getReader()
      if (!reader) {
        const text = await response.text()
        setStepText(text)
        setStepSuggestions(parseStepSuggestions(text))
        setStepMessages(prev => [...prev, { role: 'assistant', content: text || 'I could not generate a response for this task.' }])
        return
      }

      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })
        setStepText(accumulated)
      }

      accumulated += decoder.decode()
      const finalText = accumulated.trim()
      setStepText(finalText)
      const parsed = parseStepSuggestions(finalText)
      setStepSuggestions(parsed)
      // keep stepMessages history for backward compatibility if needed
      setStepMessages(prev => [...prev, { role: 'assistant', content: finalText || 'I could not generate a response for this task.' }])
    } catch (err) {
      setStepError(err.message || 'Failed to generate step suggestions.')
      setStepText('')
      setStepSuggestions([])
      setStepMessages(prev => [...prev, { role: 'assistant', content: 'I could not generate a task response right now. Please try again.' }])
    } finally {
      setStepLoading(false)
    }
  }, [getTaskDescription, projectId, selectedTask, user?.id])

  const generateStepSuggestions = useCallback(async () => {
    if (!projectId || !user?.id || !selectedTask) return
    setStepLoading(true)
    setStepError('')

    try {
      if (dailyRemaining === 0) throw new Error('Daily AI call limit reached for today.')

      const res = await aiApi.generateSteps(projectId, user.id, {
        mode: 'todo_list',
        taskId: selectedTask?.id || '',
        taskTitle: selectedTask?.title || '',
        taskDescription: getTaskDescription(selectedTask),
        taskStatus: selectedTask?.done ? 'done' : 'active',
        taskDueDate: selectedTask?.due_date || '',
      })

      const text = (res && res.text) ? res.text : ''
      const finalText = (typeof text === 'string' ? text : JSON.stringify(text || ''))
      const parsed = parseStepSuggestions(finalText)
      if (!parsed.length) {
        throw new Error('Could not generate the todo list. Please try again later.')
      }
      const reasoning = extractAiSuggestionReasoning(finalText)

      setStepText(finalText)
      setStepSuggestions(parsed)
      setAiSuggestedReasoning(reasoning)
      setStepMessages(prev => [...prev, { role: 'assistant', content: finalText || 'I could not generate a response for this task.' }])
    } catch (err) {
      setStepError(err.message || 'Failed to generate step suggestions.')
      setStepText('')
      setStepSuggestions([])
      setAiSuggestedReasoning('')
      setStepMessages(prev => [...prev, { role: 'assistant', content: 'I could not generate a task response right now. Please try again.' }])
    } finally {
      setStepLoading(false)
    }
  }, [dailyRemaining, getTaskDescription, projectId, selectedTask, user?.id])

  const applyGeneratedTodos = useCallback(() => {
    if (!selectedTask?.id) return

    const sourceText = latestAssistantMessage || stepText
    const source = parseStepSuggestions(sourceText)
    const nextTodos = source
      .map((item, index) => {
        const combined = [item.title, item.description].filter(Boolean).join(': ').trim()
        if (!combined) return null
        return {
          id: `${Date.now()}-${index}`,
          text: combined,
          done: false,
        }
      })
      .filter(Boolean)

    if (!nextTodos.length) return

    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: [
        ...(prev[selectedTask.id] || []),
        ...nextTodos,
      ],
    }))
  }, [latestAssistantMessage, selectedTask?.id, stepText])

  const applyGeneratedTodosFromMessage = useCallback((messageContent) => {
    if (!selectedTask?.id) return

    const source = parseStepSuggestions(messageContent)
    const nextTodos = source
      .map((item, index) => {
        const combined = [item.title, item.description].filter(Boolean).join(': ').trim()
        if (!combined) return null
        return {
          id: `${Date.now()}-${index}`,
          text: combined,
          done: false,
        }
      })
      .filter(Boolean)

    if (!nextTodos.length) return

    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: [
        ...(prev[selectedTask.id] || []),
        ...nextTodos,
      ],
    }))
  }, [selectedTask?.id])

  const addManualTodo = useCallback(() => {
    const text = todoDraft.trim()
    if (!selectedTask?.id || !text) return

    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: [
        ...(prev[selectedTask.id] || []),
        { id: `${Date.now()}-manual`, text, done: false },
      ],
    }))
    setTodoDraft('')
  }, [selectedTask?.id, todoDraft])

  const toggleTodo = useCallback((todoId) => {
    if (!selectedTask?.id) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: (prev[selectedTask.id] || []).map(item => item.id === todoId ? { ...item, done: !item.done } : item),
    }))
  }, [selectedTask?.id])

  const removeTodo = useCallback((todoId) => {
    if (!selectedTask?.id) return
    setTaskTodoMap(prev => ({
      ...prev,
      [selectedTask.id]: (prev[selectedTask.id] || []).filter(item => item.id !== todoId),
    }))
  }, [selectedTask?.id])

  const updatePersonalNotes = useCallback((value) => {
    if (!selectedTask?.id) return
    setTaskNotesMap(prev => ({
      ...prev,
      [selectedTask.id]: value,
    }))
  }, [selectedTask?.id])

  const handleMarkComplete = useCallback(() => {
    if (selectedTask) {
      setShowCompletionModal(true)
    }
  }, [selectedTask])

  const handleCompletionReportSubmitted = useCallback(() => {
    // Refresh task data after successful submission
    setSelectedTask(null)
  }, [])

  const canGenerateSuggestions = Boolean(projectId && user?.id && selectedTask)

  return (
    <div className="p-4 md:p-8 min-h-screen">
      <div className="max-w-4xl mx-auto">
        {!selectedTask ? (
          <>
            <h2 className="text-3xl font-semibold text-[#131b2e] mb-2">Assigned Tasks</h2>
            <p className="text-base text-[#515f74] mb-6">Click on a task to update your progress.</p>
            <div className="flex flex-col gap-6 animate-fade-in">
              {assignedTasks.length > 0 ? assignedTasks.map(t => (
                <article key={t.id} onClick={() => openTaskModal(t)} className={`bg-white border border-[#c7c4d8] rounded-xl shadow-sm overflow-hidden relative group hover:shadow-md transition-shadow cursor-pointer ${t.done ? 'opacity-90' : ''}`}>
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${t.done ? 'bg-[#0f7a4b]' : 'bg-[#3525cd]'}`} />
                  <div className="pl-8 p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex gap-2 flex-wrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${t.priorityColor || 'bg-[#dae2fd] text-[#464555]'}`}>
                          {t.priority || 'Task'}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dae2fd] text-[#131b2e]">{t.tag || 'Task'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-[#464555]">
                        <span className="material-symbols-outlined text-[18px]">schedule</span>
                        <span>{t.due ? t.due : formatDueDate(t.due_date)}</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-4 mb-1">
                        <h3 className="text-lg md:text-xl font-semibold text-[#131b2e] truncate">{t.title}</h3>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f2f3ff] text-[#3525cd] shrink-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${t.done ? 'bg-[#0f7a4b]' : 'bg-[#a44100]'}`} />
                          {t.done ? 'Done' : 'Active'}
                        </span>
                      </div>
                      <p className="text-sm text-[#464555] leading-6 whitespace-pre-wrap">
                        {getTaskDescription(t) || 'No task description was provided by the leader.'}
                      </p>
                    </div>

                    {/* Info cards removed per request */}

                    <div>
                      <div className="flex justify-between text-xs text-[#777587] mb-1">
                        <span>Progress</span>
                        <span className="font-semibold">{t.progress || 0}%</span>
                      </div>
                      <div className="h-2.5 bg-[#eaedff] rounded-full overflow-hidden">
                        <div className="h-full bg-[#3525cd] rounded-full" style={{ width: `${t.progress || 0}%` }} />
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button type="button" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3525cd] text-white text-sm font-semibold hover:bg-[#4f46e5] transition-colors">
                        Open task
                      </button>
                    </div>
                  </div>
                </article>
              )) : (
                <div className="col-span-full rounded-xl border border-dashed border-[#c7c4d8] bg-white p-8 text-center text-[#515f74]">
                  No tasks are assigned to you yet.
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="animate-fade-in pb-8">
            <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#c7c4d8] pb-6">
              <div>
                <button onClick={() => setSelectedTask(null)} className="flex items-center gap-2 text-[#3525cd] font-semibold text-sm mb-4 hover:underline">
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>Back to Tasks
                </button>
                <h2 className="text-[36px] leading-[44px] tracking-[-0.02em] font-bold text-[#131b2e] mb-2">Task Detail</h2>
                <p className="text-base text-[#515f74]">Review the full task brief before updating progress.</p>
              </div>
            </header>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-lg p-6 md:p-8 mx-auto max-w-6xl overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7 space-y-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eaedff] text-[#464555] flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${selectedTask.done ? 'bg-[#3525cd]' : 'bg-[#e2dfff]'}`} />
                        {selectedTask.done ? 'Done' : 'Active'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${selectedTask.priorityColor || 'bg-[#dae2fd] text-[#464555]'}`}>
                        {selectedTask.priority || 'Task'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f2f3ff] text-[#3525cd]">
                        {selectedTask.columnLabel || 'Assigned'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[28px] md:text-[34px] leading-tight font-bold text-[#131b2e] mb-2">{selectedTask.title}</h3>
                      <p className="text-base text-[#515f74]">{getTaskDescription(selectedTask) || 'No task description was provided by the leader.'}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[#e2e7ff] bg-[#faf8ff] p-4">
                        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#777587] mb-1">Due Date</div>
                        <div className="text-sm font-semibold text-[#131b2e]">{formatDueDate(selectedTask.due_date)}</div>
                      </div>
                      <div className="rounded-xl border border-[#e2e7ff] bg-[#faf8ff] p-4">
                        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#777587] mb-1">Progress</div>
                        <div className="text-sm font-semibold text-[#131b2e]">{progress}% complete</div>
                      </div>
                      <div className="rounded-xl border border-[#e2e7ff] bg-[#faf8ff] p-4">
                        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#777587] mb-1">GitHub Hits</div>
                        <div className="text-sm font-semibold text-[#131b2e]">{taskCommitHits} matching commit{taskCommitHits === 1 ? '' : 's'}</div>
                      </div>
                    </div>

                    <section className="rounded-2xl border border-[#c7c4d8] bg-[#f2f3ff] p-5 md:p-6">
                      <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[#777587] mb-3">Leader Brief</h3>
                      <p className="text-[16px] md:text-[17px] leading-7 text-[#131b2e] whitespace-pre-wrap">
                        {getTaskDescription(selectedTask) || 'No description was provided for this task.'}
                      </p>
                    </section>
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <section className="rounded-2xl border border-[#c7c4d8] bg-[#faf8ff] p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-[#131b2e]">Progress</h3>
                          <p className="text-sm text-[#515f74]">Use the checklist and commits to track completion.</p>
                        </div>
                        <span className="text-2xl font-bold text-[#3525cd]">{progress}%</span>
                      </div>
                      <div className="space-y-3">
                        <div className="h-2.5 bg-[#dae2fd] rounded-full overflow-hidden">
                          <div className="h-full bg-[#3525cd] rounded-full transition-all" style={{ width: `${progress}%` }} />
                        </div>
                        <div className="text-xs text-[#777587]">
                          Checklist: {todoStats.done}/{todoStats.total} complete • GitHub task commits: {taskCommitHits}
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-[#c7c4d8] bg-white p-6 shadow-sm">
                      <h3 className="text-xl font-semibold text-[#131b2e] mb-4">Task Details</h3>
                      <div className="space-y-3 text-sm text-[#464555]">
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Title</span>
                          <span className="text-right">{selectedTask.title}</span>
                        </div>
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Status</span>
                          <span className="text-right">{selectedTask.done ? 'Done' : selectedTask.columnLabel || 'Assigned'}</span>
                        </div>
                        <div className="flex justify-between gap-3 border-b border-[#e2e7ff] pb-3">
                          <span className="font-semibold text-[#131b2e]">Due</span>
                          <span className="text-right">{formatDueDate(selectedTask.due_date)}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="font-semibold text-[#131b2e]">Priority</span>
                          <span className="text-right">{selectedTask.priority || 'Task'}</span>
                        </div>
                      </div>
                    </section>

                    <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                      <button onClick={handleMarkComplete} className="flex items-center justify-center gap-2 px-6 py-3 border border-[#3525cd] text-[#3525cd] rounded-lg text-sm font-semibold hover:bg-[#eaedff] transition-all">
                        <span className="material-symbols-outlined text-[20px]">check_circle</span>Mark as Complete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedTask && (
          <>
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
              <section ref={todoListRef} className="bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden">
                <div className="relative p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
                  <h3 className="text-2xl font-semibold text-[#131b2e]">Task Todo List</h3>
                  <p className="text-sm text-[#515f74] mt-1">Track done/not-done items for this task and use it to drive progress.</p>

                  <div className="absolute top-4 right-4">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowTodoOptions(s => !s)}
                        className="px-2 py-1 rounded text-[#777587] hover:text-[#3525cd]"
                        aria-label="Todo list options"
                      >
                        <span className="material-symbols-outlined text-[20px]">more_vert</span>
                      </button>

                      {showTodoOptions && (
                        <div className="absolute right-0 mt-2 w-40 bg-white border border-[#e2e7ff] rounded-md shadow-lg z-20">
                          {!deleteMode ? (
                            <button
                              type="button"
                              onClick={() => { setDeleteMode(true); setShowTodoOptions(false) }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-[#f2f3ff]"
                            >
                              Delete step
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => { setDeleteMode(false); setShowTodoOptions(false) }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-[#f2f3ff]"
                              >
                                Exit delete mode
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* deleteMode banner removed (deletion UI appears via trash icons) */}
                </div>
                <div className="p-6 space-y-4">
                  {selectedTaskTodos.length > 0 ? (
                    <div className="space-y-2">
                      {selectedTaskTodos.map(item => (
                        <label key={item.id} className="relative flex items-start gap-3 p-3 border border-[#e2e7ff] rounded-lg bg-[#fcfcff]">
                          {deleteMode && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removeTodo(item.id) }}
                              className="absolute top-2 right-2 text-[#a44100] hover:text-[#ff0000] p-1 rounded"
                              aria-label="Delete todo"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          )}

                          <div className="flex items-start gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!item.done}
                              onChange={() => toggleTodo(item.id)}
                              className="mt-1 h-4 w-4 accent-[#3525cd]"
                            />
                            <span className={`text-sm ${item.done ? 'text-[#777587] line-through' : 'text-[#131b2e]'}`}>{item.text}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-white p-4 text-sm text-[#515f74]">
                      No todo items yet. Generate a todo list from AI or add items manually.
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={todoDraft}
                      onChange={e => setTodoDraft(e.target.value)}
                      placeholder="Add a manual todo item..."
                      className="flex-1 bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd]"
                    />
                    <button
                      type="button"
                      onClick={addManualTodo}
                      className="px-4 py-2 rounded-lg border border-[#c7c4d8] text-sm font-semibold text-[#3525cd] hover:bg-[#f2f3ff]"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </section>

              <section className="bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
                  <h3 className="text-2xl font-semibold text-[#131b2e]">Personal Notes</h3>
                  <p className="text-sm text-[#515f74] mt-1">Keep your own implementation notes for this task.</p>
                </div>
                <div className="p-6">
                  <textarea
                    value={selectedTaskNotes}
                    onChange={e => updatePersonalNotes(e.target.value)}
                    placeholder="Write what you completed, blockers, and next actions..."
                    className="w-full min-h-[220px] bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd]"
                  />
                </div>
              </section>
            </div>

            <section className="mt-6 bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden animate-fade-in">
              <div className="flex flex-col gap-4 p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
                <div>
                  <h3 className="text-2xl font-semibold text-[#131b2e]">Task Assistant</h3>
                </div>
              </div>

              <div className="p-6">
                {stepError ? (
                  <div className="rounded-xl border border-[#ffdad6] bg-[#fff1f0] p-4 text-sm text-[#93000a]">
                    {stepError}
                  </div>
                ) : stepLoading && !stepText ? (
                  <div className="rounded-xl border border-[#dae2fd] bg-[#f2f3ff] p-4 text-sm text-[#515f74]">
                    Thinking about the task you have open...
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="max-h-[420px] overflow-y-auto flex flex-col space-y-3 pr-1">
                      {stepMessages.map((message, idx) => (
                        <div
                          key={`chat-${idx}`}
                          className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-6 ${message.role === 'assistant' ? 'bg-[#f2f3ff] text-[#131b2e] self-start border border-[#dae2fd]' : 'bg-[#eef4ff] text-[#131b2e] self-end border border-[#d6e4ff]'}`}
                        >
                          {message.content}
                        </div>
                      ))}

                      {stepLoading && (
                        <div className="rounded-xl border border-[#dae2fd] bg-[#f2f3ff] p-4 text-sm text-[#515f74]">
                          Thinking about the task you have open...
                        </div>
                      )}
                    </div>

                    {stepSuggestions.length > 0 && (
                      <div className="rounded-3xl border border-[#dae2fd] bg-[#fcfcff] p-4 space-y-3">
                        <div className="text-sm font-semibold text-[#131b2e]">AI suggested todo list</div>
                        <ul className="list-disc list-inside space-y-2 text-sm text-[#464555]">
                          {stepSuggestions.map((item, idx) => (
                            <li key={idx} className="space-y-1">
                              <span className="font-semibold text-[#131b2e]">{item.title}</span>
                              {item.description && <div className="text-sm text-[#515f74]">{item.description}</div>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {canAddAiTodos && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2e7ff] bg-[#fbfbff] p-3">
                        <div className="text-sm text-[#515f74]">AI returned a todo list for this task.</div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={applyGeneratedTodos}
                            className="px-3 py-2 rounded-xl bg-[#3525cd] text-white text-sm hover:bg-[#4f46e5]"
                          >
                            Add suggested todos
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStepText('')
                              setStepSuggestions([])
                              setAiSuggestedReasoning('')
                              setStepMessages([stepMessages[0]])
                            }}
                            className="px-3 py-2 rounded-xl border border-[#e2e7ff] text-[#464555] text-sm hover:bg-[#f7f7ff]"
                          >
                            Clear AI response
                          </button>
                        </div>
                      </div>
                    )}

                    {aiSuggestedReasoning && (
                      <div className="rounded-3xl border border-[#dae2fd] bg-[#f8f8ff] p-4 text-sm text-[#131b2e] shadow-sm">
                        <div className="text-xs uppercase tracking-[0.18em] text-[#656f8a] mb-2">AI reasoning</div>
                        <p>{aiSuggestedReasoning}</p>
                      </div>
                    )}

                    <div className="flex gap-2 border border-[#c7c4d8] rounded-2xl bg-white p-2">
                      <button
                        type="button"
                        disabled={stepLoading}
                        onClick={() => generateStepSuggestions()}
                        className="flex-1 h-10 rounded-xl bg-[#3525cd] text-white flex items-center justify-center gap-2 hover:bg-[#4f46e5] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]">playlist_add_check</span>
                        Generate Todo List
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {showCompletionModal && selectedTask && (
          <TaskCompletionReportModal
            isOpen={showCompletionModal}
            onClose={() => {
              setShowCompletionModal(false)
            }}
            projectId={projectId}
            taskId={selectedTask.id}
            onSubmitted={() => {
              // Update task progress to 100%
              updateTaskProgress(selectedTask.id, 100)
              handleCompletionReportSubmitted()
            }}
          />
        )}
      </div>
    </div>
  )
}
