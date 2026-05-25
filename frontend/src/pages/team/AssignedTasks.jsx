import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'
import { aiApi } from '@/services/api'

function parseStepSuggestions(rawText) {
  return rawText
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => line.replace(/^[-*]\s*/, ''))
    .map(line => {
      const numberedMatch = line.match(/^\d+[.)]\s*(.*)$/)
      const content = numberedMatch ? numberedMatch[1].trim() : line

      if (!numberedMatch && /^(here are|here's|below are|your personalized|suggested next steps)/i.test(content)) {
        return null
      }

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

export default function AssignedTasks() {
  const { projectId } = useParams()
  const { kanbanColumns, updateTaskProgress, user } = useApp()
  const [selectedTask, setSelectedTask] = useState(null)
  const [progress, setProgress] = useState(0)
  const [stepText, setStepText] = useState('')
  const [stepSuggestions, setStepSuggestions] = useState([])
  const [stepPrompt, setStepPrompt] = useState('')
  const [stepLoading, setStepLoading] = useState(false)
  const [stepError, setStepError] = useState('')

  // We flatten all tasks for the team dashboard and show them here.
  // In a real app we'd filter for tasks assigned to the current user.
  const allTasks = useMemo(() => {
    return kanbanColumns.flatMap(col => col.tasks)
  }, [kanbanColumns])

  const openTaskModal = (task) => {
    setSelectedTask(task)
    setProgress(task.progress || 0)
  }

  const loadStepSuggestions = useCallback(async (focus = '') => {
    if (!projectId || !user?.id) return

    setStepLoading(true)
    setStepError('')

    try {
      const response = await aiApi.streamSteps(projectId, user.id, focus)

      if (!response.ok) {
        throw new Error(await response.text())
      }

      const reader = response.body?.getReader()
      if (!reader) {
        const text = await response.text()
        setStepText(text)
        setStepSuggestions(parseStepSuggestions(text))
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
      setStepSuggestions(parseStepSuggestions(finalText))
    } catch (err) {
      setStepError(err.message || 'Failed to generate step suggestions.')
      setStepText('')
      setStepSuggestions([])
    } finally {
      setStepLoading(false)
    }
  }, [projectId, user?.id])

  useEffect(() => {
    loadStepSuggestions()
  }, [loadStepSuggestions])

  const handleSaveProgress = () => {
    if (selectedTask) {
      updateTaskProgress(selectedTask.id, progress)
      setSelectedTask(null)
    }
  }

  const handleMarkComplete = () => {
    if (selectedTask) {
      updateTaskProgress(selectedTask.id, 100)
      setSelectedTask(null)
    }
  }

  const canAskForPlan = Boolean(projectId && user?.id)

  return (
    <div className="p-4 md:p-8 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {!selectedTask ? (
          <>
            <h2 className="text-3xl font-semibold text-[#131b2e] mb-2">Assigned Tasks</h2>
            <p className="text-base text-[#515f74] mb-6">Click on a task to update your progress.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
              {allTasks.map(t => (
                <div key={t.id} onClick={() => openTaskModal(t)} className="bg-white border border-[#c7c4d8] rounded-xl p-5 cursor-pointer transition-all hover:shadow-md">
                  <div className="flex justify-between items-start mb-3">
                    <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-[#ffdad6] text-[#93000a]">{t.tag || 'Task'}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eaedff] text-[#464555] flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${t.done ? 'bg-[#3525cd]' : 'bg-[#e2dfff]'}`}/>
                      {t.done ? 'Done' : 'Active'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#131b2e] mb-1 line-clamp-1">{t.title}</h3>
                  <p className="text-sm text-[#464555] mb-3 line-clamp-2">{t.desc}</p>
                  <div className="flex justify-between text-xs text-[#777587] mb-1">
                    <span>Progress</span>
                    <span className="font-semibold">{t.progress || 0}%</span>
                  </div>
                  <div className="h-1.5 bg-[#eaedff] rounded-full overflow-hidden">
                    <div className="h-full bg-[#3525cd] rounded-full" style={{width: `${t.progress || 0}%`}}/>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="animate-fade-in pb-24">
            <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#c7c4d8] pb-6">
              <div>
                <button onClick={() => setSelectedTask(null)} className="flex items-center gap-2 text-[#3525cd] font-semibold text-sm mb-4 hover:underline">
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>Back to Tasks
                </button>
                <h2 className="text-3xl font-semibold text-[#131b2e] mb-2">Update Progress</h2>
                <p className="text-base text-[#515f74]">Update your status for: <span className="font-bold text-[#131b2e]">{selectedTask.title}</span></p>
              </div>
            </header>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-lg p-8 mx-auto max-w-5xl">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-8">
                    <div>
                      <label className="text-sm font-semibold text-[#131b2e] block mb-4">Completion Percentage</label>
                      <div className="flex items-center gap-6">
                        <input type="range" min="0" max="100" value={progress} onChange={e => setProgress(Number(e.target.value))} className="w-full h-2 bg-[#dae2fd] rounded-lg appearance-none cursor-pointer accent-[#3525cd]" />
                        <span className="text-xl font-semibold text-[#3525cd] w-16 text-right">{progress}%</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="text-sm font-semibold text-[#131b2e] block mb-3">Log Time (Hours)</label>
                        <input type="number" step="0.5" placeholder="0.0" className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg p-3 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd]" />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-[#131b2e] block mb-3">Status Notes</label>
                        <textarea rows={4} placeholder="Share a brief update with your collaborators..." className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg p-3 text-sm focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] resize-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-8">
                    <section>
                      <h3 className="text-xl font-semibold text-[#131b2e] mb-3">Task Details</h3>
                      <p className="text-[#515f74] text-base bg-[#f2f3ff] p-4 rounded-xl border border-[#c7c4d8]/30 italic">
                        {selectedTask.desc}
                      </p>
                    </section>
                    <section>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold text-[#131b2e]">Attachments &amp; References</h3>
                        <button className="flex items-center gap-1 text-[#3525cd] font-semibold text-sm hover:underline">
                          <span className="material-symbols-outlined text-[18px]">add_circle</span> Attach Reference
                        </button>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 p-3 bg-white border border-[#c7c4d8] rounded-lg hover:border-[#3525cd] transition-colors cursor-pointer group">
                          <span className="material-symbols-outlined text-[#777587] group-hover:text-[#3525cd]">picture_as_pdf</span>
                          <span className="text-sm flex-grow">Project_Specs.pdf</span>
                          <span className="material-symbols-outlined text-[18px] text-[#777587]">download</span>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-6 mt-8 border-t border-[#c7c4d8]">
                  <button onClick={() => setSelectedTask(null)} className="text-sm font-semibold text-[#515f74] hover:text-[#131b2e] transition-colors">Cancel and return</button>
                  <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                    <button onClick={handleMarkComplete} className="flex items-center justify-center gap-2 px-6 py-3 border border-[#3525cd] text-[#3525cd] rounded-lg text-sm font-semibold hover:bg-[#eaedff] transition-all">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>Mark as Complete
                    </button>
                    <button onClick={handleSaveProgress} className="px-8 py-3 bg-[#3525cd] text-white rounded-lg text-sm font-semibold hover:bg-[#4f46e5] transition-all shadow-md">
                      Save Progress
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="mt-8 bg-white border border-[#c7c4d8] rounded-2xl shadow-sm overflow-hidden animate-fade-in">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between p-6 border-b border-[#e2e7ff] bg-[#faf8ff]">
            <div>
              <h3 className="text-2xl font-semibold text-[#131b2e]">Step Generator</h3>
              <p className="text-sm text-[#515f74] mt-1">Get suggested next steps, plus quick actions you can take on the work right now.</p>
            </div>
            <div className="flex flex-col gap-2 min-w-[280px] w-full md:w-[340px]">
              <input
                value={stepPrompt}
                onChange={e => setStepPrompt(e.target.value)}
                placeholder="Ask for a new todo plan, focus, or breakdown..."
                className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-3 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!canAskForPlan || stepLoading}
                  onClick={() => loadStepSuggestions(stepPrompt)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#3525cd] text-white text-sm font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                  {stepLoading ? 'Generating...' : 'Generate plan'}
                </button>
                <button
                  type="button"
                  disabled={!canAskForPlan || stepLoading}
                  onClick={() => {
                    setStepPrompt('')
                    loadStepSuggestions('')
                  }}
                  className="inline-flex items-center justify-center px-4 py-3 rounded-lg border border-[#c7c4d8] bg-white text-sm font-semibold text-[#515f74] hover:bg-[#f2f3ff] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="p-6">
            {stepError ? (
              <div className="rounded-xl border border-[#ffdad6] bg-[#fff1f0] p-4 text-sm text-[#93000a]">
                {stepError}
              </div>
            ) : stepLoading && !stepText ? (
              <div className="rounded-xl border border-[#dae2fd] bg-[#f2f3ff] p-4 text-sm text-[#515f74]">
                Generating suggestions for your current tasks...
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    { icon: 'check_circle', title: 'Update progress', desc: 'Log what you have finished so the team can see the latest status.' },
                    { icon: 'playlist_add', title: 'Break work into todos', desc: 'Turn a bigger task into smaller steps you can finish today.' },
                    { icon: 'chat', title: 'Ask for a new plan', desc: 'Request a fresh breakdown if priorities or blockers changed.' },
                  ].map(card => (
                    <div key={card.title} className="rounded-xl border border-[#c7c4d8] bg-white p-4 shadow-sm">
                      <div className="w-10 h-10 rounded-full bg-[#dae2fd] text-[#3525cd] flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#131b2e]">{card.title}</h4>
                      <p className="text-xs text-[#515f74] mt-1">{card.desc}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h4 className="text-lg font-semibold text-[#131b2e]">Suggested next steps</h4>
                    <span className="text-xs font-semibold text-[#777587] uppercase tracking-wider">AI generated</span>
                  </div>

                  {stepSuggestions.length > 0 ? (
                    <div className="grid gap-3 md:grid-cols-3">
                      {stepSuggestions.slice(0, 3).map((step, index) => (
                        <div key={`${step.title}-${index}`} className="rounded-xl border border-[#c7c4d8] bg-[#faf8ff] p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#3525cd] text-white flex items-center justify-center text-sm font-bold shrink-0">
                              {index + 1}
                            </div>
                            <div>
                              <h5 className="text-sm font-semibold text-[#131b2e]">{step.title}</h5>
                              {step.description && <p className="text-sm text-[#515f74] mt-1">{step.description}</p>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#c7c4d8] bg-white p-4 text-sm text-[#515f74]">
                      {stepText || 'No suggestions yet. Generate a plan to see suggested next steps here.'}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
