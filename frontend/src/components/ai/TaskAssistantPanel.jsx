/**
 * TaskAssistantPanel.jsx
 *
 * Two-mode task assistant:
 *   Mode A — "Generate Steps"   → streams AI suggestions from project context + current task
 *   Mode B — "Context to Steps" → user pastes raw text, AI converts it to executable steps
 *
 * Drop-in replacement for ContextToChecklist in AssignedTasks.jsx.
 * Same props interface: { projectId, userId, selectedTask, onTodosGenerated }
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import { useApp } from '@/contexts/AppContext'
import { aiApi, getToken, API_BASE_URL, parseApiError } from '@/services/api'

// ─── helpers ────────────────────────────────────────────────────────────────

function getApiBase() {
  return typeof API_BASE_URL === 'function' ? API_BASE_URL() : (API_BASE_URL || import.meta.env.VITE_API_URL || '')
}

function parseNumberedList(text) {
  if (!text) return []
  return text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(line => {
      const m = line.match(/^\d+[.)]\s*(.+)$/)
      return m ? m[1].trim() : line.replace(/^[-•*]\s*/, '').trim()
    })
    .filter(s => s.split(/\s+/).length >= 3) // skip very short lines
}

function parsePastedLines(text) {
  if (!text) return []
  return text
    .split('\n')
    .map(l => l.trim().replace(/^[-*•\d.)\s]+/, '').trim())
    .filter(s => s.split(/\s+/).length >= 4)
}

// ─── sub-components ──────────────────────────────────────────────────────────

function ModeTab({ active, onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all
        ${active
          ? 'bg-[#3525cd] text-white shadow-sm'
          : 'text-[#515f74] hover:text-[#3525cd] hover:bg-[#f2f3ff]'}
      `}
    >
      <span className="material-symbols-outlined text-[15px]">{icon}</span>
      {label}
    </button>
  )
}

function StepItem({ index, text, onAdd }) {
  return (
    <div className="flex items-start gap-2.5 group">
      <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-[#eaedff] text-[#3525cd] text-[10px] font-bold flex items-center justify-center">
        {index + 1}
      </span>
      <span className="flex-1 text-sm text-[#131b2e] leading-relaxed">{text}</span>
      {onAdd && (
        <button
          type="button"
          onClick={() => onAdd(text)}
          title="Add to checklist"
          className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-[#eaedff]"
        >
          <span className="material-symbols-outlined text-[15px] text-[#3525cd]">add_circle</span>
        </button>
      )}
    </div>
  )
}

function StreamingText({ text }) {
  // Render streaming prose (buddy mode output before it's parsed into a list)
  return (
    <p className="text-sm text-[#131b2e] leading-relaxed whitespace-pre-wrap">{text}</p>
  )
}

function NoTaskBanner() {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <span className="material-symbols-outlined text-3xl text-[#c7c4d8]">task_alt</span>
      <p className="text-sm font-medium text-[#464555]">Open a task first</p>
      <p className="text-xs text-[#777587]">Select a task from your list to get personalised suggestions.</p>
    </div>
  )
}

// ─── MODE A — Generate Steps ─────────────────────────────────────────────────

function GenerateStepsMode({ projectId, userId, selectedTask, onTodosGenerated, dailyRemaining, fetchTokenUsage }) {
  const [focus, setFocus] = useState('')
  const [streamText, setStreamText] = useState('')
  const [parsedSteps, setParsedSteps] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const abortRef = useRef(null)

  // Reset when task changes
  useEffect(() => {
    setStreamText('')
    setParsedSteps([])
    setDone(false)
    setError('')
  }, [selectedTask?.id])

  const handleGenerate = useCallback(async () => {
    if (!selectedTask) return
    if (dailyRemaining === 0) { setError('Daily AI limit reached. Resets tomorrow.'); return }

    // Cancel any in-flight stream
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError('')
    setStreamText('')
    setParsedSteps([])
    setDone(false)

    try {
      const token = await getToken()
      const params = new URLSearchParams()
      params.set('mode', 'member_steps')
      if (selectedTask.id) params.set('task_id', selectedTask.id)
      if (selectedTask.title) params.set('task_title', selectedTask.title)
      if (selectedTask.description || selectedTask.desc)
        params.set('task_description', selectedTask.description || selectedTask.desc || '')
      if (selectedTask.status) params.set('task_status', selectedTask.status)
      if (selectedTask.due_date) params.set('task_due_date', selectedTask.due_date)
      if (focus.trim()) params.set('focus', focus.trim())

      const res = await fetch(
        `${getApiBase()}/api/agents/steps/${projectId}/${userId}?${params.toString()}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: controller.signal,
        }
      )

      if (!res.ok) {
        const errorText = await parseApiError(res)
        throw new Error(errorText)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''

      while (true) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break
        const chunk = decoder.decode(value, { stream: true })
        if (chunk.startsWith('[ERROR]')) { setError(chunk.replace('[ERROR]', '').trim()); break }
        full += chunk
        setStreamText(full)
      }

      // After streaming, try to parse into a list
      const steps = parseNumberedList(full)
      if (steps.length >= 2) {
        setParsedSteps(steps)
      }
      setDone(true)
      
      // Refresh token usage after AI call
      fetchTokenUsage(projectId).catch(() => {})
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to generate suggestions.')
      }
    } finally {
      setLoading(false)
    }
  }, [projectId, userId, selectedTask, focus, dailyRemaining])

  const handleAddStep = useCallback((text) => {
    if (!selectedTask?.id) return
    onTodosGenerated([{ id: `ai-${Date.now()}`, text, done: false }])
  }, [selectedTask?.id, onTodosGenerated])

  const handleAddAll = useCallback(() => {
    if (!selectedTask?.id || parsedSteps.length === 0) return
    const items = parsedSteps.map((text, i) => ({ id: `ai-${Date.now()}-${i}`, text, done: false }))
    onTodosGenerated(items)
  }, [selectedTask?.id, parsedSteps, onTodosGenerated])

  if (!selectedTask) return <NoTaskBanner />

  return (
    <div className="space-y-4">
      {/* Optional focus note */}
      <div>
        <label className="block text-xs font-semibold text-[#515f74] mb-1.5">
          Anything specific? <span className="font-normal">(optional)</span>
        </label>
        <textarea
          value={focus}
          onChange={e => setFocus(e.target.value)}
          placeholder={`e.g. "I'm stuck on the API auth flow" or "Need to handle edge cases for payment"`}
          rows={2}
          className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] placeholder-[#9ca3af] focus:outline-none focus:border-[#3525cd] resize-none"
        />
      </div>

      {/* Generate button */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading || dailyRemaining === 0}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#3525cd] text-white text-sm font-semibold hover:bg-[#2d1eb5] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <>
            <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
            Generating…
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
            Generate suggestions
          </>
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-[#ffdad6] bg-[#fff1f0] px-4 py-3 text-sm text-[#93000a]">
          {error}
        </div>
      )}

      {/* Streaming / result output */}
      {(streamText || done) && (
        <div className="rounded-xl border border-[#e2e3f0] bg-[#fafbff] p-4 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-[#3525cd]">tips_and_updates</span>
              <span className="text-xs font-semibold text-[#3525cd] uppercase tracking-wide">
                {loading ? 'Thinking…' : `Suggestions for "${selectedTask.title}"`}
              </span>
            </div>
            {done && parsedSteps.length >= 2 && (
              <button
                type="button"
                onClick={handleAddAll}
                className="text-xs font-semibold text-[#0f7a4b] hover:text-[#0b5a35] flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[13px]">playlist_add</span>
                Add all to checklist
              </button>
            )}
          </div>

          {/* Content */}
          {parsedSteps.length >= 2 ? (
            <div className="space-y-2.5">
              {parsedSteps.map((step, i) => (
                <StepItem key={i} index={i} text={step} onAdd={handleAddStep} />
              ))}
            </div>
          ) : (
            <StreamingText text={streamText} />
          )}

          {/* Cursor blink while streaming */}
          {loading && (
            <span className="inline-block w-1.5 h-3.5 bg-[#3525cd] opacity-70 animate-pulse rounded-sm" />
          )}
        </div>
      )}

      {dailyRemaining === 0 && (
        <p className="text-xs text-center text-[#777587]">Daily AI limit reached. Resets tomorrow.</p>
      )}
    </div>
  )
}

// ─── MODE B — Context to Steps ───────────────────────────────────────────────

function ContextToStepsMode({ projectId, userId, selectedTask, onTodosGenerated, dailyRemaining, fetchTokenUsage }) {
  const [rawInput, setRawInput] = useState('')
  const [previewItems, setPreviewItems] = useState([])
  const [cleanedItems, setCleanedItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showCleaned, setShowCleaned] = useState(false)

  // Reset cleaned when input changes
  const handleInputChange = useCallback((e) => {
    const text = e.target.value
    setRawInput(text)
    setPreviewItems(parsePastedLines(text))
    setCleanedItems([])
    setShowCleaned(false)
    setError('')
  }, [])

  const handleCleanWithAI = useCallback(async () => {
    if (!projectId || !userId || !selectedTask || previewItems.length === 0) return
    if (dailyRemaining === 0) { setError('Daily AI limit reached for today.'); return }

    setLoading(true)
    setError('')
    setCleanedItems([])

    try {
      const token = await getToken()
      const params = new URLSearchParams()
      params.set('task_title', selectedTask.title || '')
      params.set('task_description', selectedTask.description || selectedTask.desc || '')

      const response = await fetch(
        `${getApiBase()}/api/agents/steps/generate/context-to-todos/${projectId}/${userId}?${params.toString()}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ raw_input: rawInput }),
        }
      )

      if (!response.ok) {
        const errorText = await parseApiError(response)
        throw new Error(errorText)
      }

      const data = await response.json()
      if (data.service_unavailable) throw new Error('Gemini is temporarily overloaded. Try again in a moment.')

      const steps = parseNumberedList(data.text || '')
      if (steps.length === 0) throw new Error('Could not extract steps from your input.')

      setCleanedItems(steps)
      setShowCleaned(true)
      
      // Refresh token usage after AI call
      fetchTokenUsage(projectId).catch(() => {})
    } catch (err) {
      setError(err.message || 'Could not clean the list with AI.')
    } finally {
      setLoading(false)
    }
  }, [projectId, userId, selectedTask, previewItems, rawInput, dailyRemaining, fetchTokenUsage])

  const handleAddItems = useCallback((items) => {
    if (!selectedTask?.id || items.length === 0) return
    const newItems = items.map((text, i) => ({ id: `ai-ctx-${Date.now()}-${i}`, text, done: false }))
    onTodosGenerated(newItems)
  }, [selectedTask?.id, onTodosGenerated])

  const displayItems = showCleaned ? cleanedItems : previewItems
  const hasContent = rawInput.trim().length > 0

  return (
    <div className="space-y-4">
      {/* Paste area */}
      <div>
        <label className="block text-xs font-semibold text-[#515f74] mb-1.5">
          Paste anything
        </label>
        <textarea
          value={rawInput}
          onChange={handleInputChange}
          placeholder="ChatGPT output, your notes, a PDF extract, a spec doc, a bullet list… anything."
          rows={5}
          className="w-full bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] placeholder-[#9ca3af] focus:outline-none focus:border-[#3525cd] resize-none"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-[#ffdad6] bg-[#fff1f0] px-4 py-3 text-sm text-[#93000a]">
          {error}
        </div>
      )}

      {/* Preview of parsed lines */}
      {hasContent && previewItems.length > 0 && (
        <div className="rounded-xl border border-[#e2e3f0] bg-[#fafbff] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#777587]">
              {previewItems.length} item{previewItems.length !== 1 && 's'} detected
            </span>
            {!showCleaned && (
              <button
                type="button"
                onClick={() => handleAddItems(previewItems)}
                className="text-xs font-semibold text-[#0f7a4b] hover:text-[#0b5a35] flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[13px]">playlist_add</span>
                Add as-is
              </button>
            )}
          </div>

          <div className="space-y-2">
            {displayItems.map((item, i) => (
              <StepItem
                key={`${showCleaned ? 'clean' : 'raw'}-${i}`}
                index={i}
                text={item}
                onAdd={null}
              />
            ))}
          </div>

          {/* AI clean-up strip */}
          {!showCleaned && selectedTask && (
            <div className="pt-3 border-t border-[#eaedff] flex items-center gap-3">
              <button
                type="button"
                onClick={handleCleanWithAI}
                disabled={loading || dailyRemaining === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#c7c4d8] text-xs font-semibold text-[#3525cd] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span>
                    Cleaning up…
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                    Clean up with AI
                  </>
                )}
              </button>
              <p className="text-[11px] text-[#777587]">
                Rewrites and refines steps for{' '}
                <span className="font-medium text-[#464555]">{selectedTask.title}</span>
              </p>
            </div>
          )}

          {showCleaned && (
            <div className="pt-3 border-t border-[#d3f4e4] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0f7a4b] flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Cleaned — {cleanedItems.length} steps
              </span>
              <button
                type="button"
                onClick={() => handleAddItems(cleanedItems)}
                className="text-xs font-semibold text-[#0f7a4b] hover:text-[#0b5a35] flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[13px]">playlist_add</span>
                Add all to checklist
              </button>
            </div>
          )}
        </div>
      )}

      {hasContent && previewItems.length === 0 && (
        <p className="text-xs text-[#777587]">
          No actionable lines detected yet. Try pasting a list or longer notes.
        </p>
      )}

      {dailyRemaining === 0 && (
        <p className="text-xs text-center text-[#777587]">Daily AI limit reached. Resets tomorrow.</p>
      )}
    </div>
  )
}

// ─── MAIN PANEL ──────────────────────────────────────────────────────────────

export default function TaskAssistantPanel({ projectId, userId, selectedTask, onTodosGenerated }) {
  const [mode, setMode] = useState('generate') // 'generate' | 'context'
  const { tokenUsage, fetchTokenUsage } = useApp()
  const stepRemaining = tokenUsage?.usage?.step_generator?.remaining ?? 0
  const contextRemaining = tokenUsage?.usage?.context_to_checklist?.remaining ?? 0
  const dailyRemaining = Math.min(stepRemaining, contextRemaining)

  const sharedProps = { projectId, userId, selectedTask, onTodosGenerated, dailyRemaining, fetchTokenUsage }

  return (
    <div className="space-y-0">
      {/* Mode switcher */}
      <div className="flex items-center gap-1 p-1 bg-[#f2f3ff] rounded-xl mb-4">
        <ModeTab
          active={mode === 'generate'}
          onClick={() => setMode('generate')}
          icon="auto_awesome"
          label="Generate steps"
        />
        <ModeTab
          active={mode === 'context'}
          onClick={() => setMode('context')}
          icon="content_paste"
          label="Context to steps"
        />
      </div>

      {/* Mode content */}
      {mode === 'generate' && <GenerateStepsMode {...sharedProps} />}
      {mode === 'context' && <ContextToStepsMode {...sharedProps} />}
    </div>
  )
}
