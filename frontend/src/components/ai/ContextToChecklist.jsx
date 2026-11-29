import { useState, useCallback } from 'react'
import { useApp } from '@/contexts/AppContext'
import { aiApi, API_BASE_URL, apiFetch, getToken, parseApiError } from '@/services/api'

// ─── Context-to-Checklist Component ─────────────────────────────────────────────

export default function ContextToChecklist({ projectId, userId, selectedTask, onTodosGenerated }) {
  const [rawInput, setRawInput] = useState('')
  const [previewItems, setPreviewItems] = useState([])
  const [cleanedItems, setCleanedItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [showCleaned, setShowCleaned] = useState(false)
  const { tokenUsage } = useApp()
  const dailyRemaining = tokenUsage?.usage?.context_to_checklist?.remaining ?? 0

  // Basic parser - no AI needed
  const parseItems = useCallback((text) => {
    if (!text) return []
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    
    return lines
      .map(line => {
        // Strip bullet/number prefixes
        let cleaned = line.replace(/^[-*•]\s*/, '')
        cleaned = cleaned.replace(/^\d+[.)]\s*/, '')
        
        // Ignore lines under 4 words
        const wordCount = cleaned.split(/\s+/).length
        if (wordCount < 4) return null
        
        return cleaned
      })
      .filter(Boolean)
  }, [])

  // Handle paste - show preview immediately
  const handleInputChange = useCallback((e) => {
    const text = e.target.value
    setRawInput(text)
    const items = parseItems(text)
    setPreviewItems(items)
    setShowPreview(items.length > 0)
    setCleanedItems([])
    setShowCleaned(false)
    setError('')
  }, [parseItems])

  // Clean up with AI
  const handleCleanWithAI = useCallback(async () => {
    if (!projectId || !userId || !selectedTask || previewItems.length === 0) return
    if (dailyRemaining === 0) {
      setError('Daily AI limit reached for today.')
      return
    }

    setLoading(true)
    setError('')
    setCleanedItems([])

    try {
      const token = await getToken()
      const response = await apiFetch(`${API_BASE_URL}/api/agents/steps/generate/context-to-todos/${projectId}/${userId}?task_title=${encodeURIComponent(selectedTask?.title || '')}&task_description=${encodeURIComponent(selectedTask?.description || selectedTask?.desc || '')}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ raw_input: rawInput }),
      })

      if (!response.ok) {
        const errorText = await parseApiError(response)
        throw new Error(errorText)
      }

      const data = await response.json()
      const text = data.text || ''
      
      // Parse the AI output - expect numbered list format
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
      
      // Extract items from numbered list
      const aiItems = lines
        .map(line => {
          const m = line.match(/^\d+[.)]\s*(.*)$/)
          if (!m) return null
          return m[1].trim()
        })
        .filter(Boolean)
      
      if (aiItems.length === 0) {
        throw new Error('Could not parse cleaned todo list from AI response.')
      }
      
      setCleanedItems(aiItems)
      setShowCleaned(true)
    } catch (err) {
      setError(err.message || 'Could not clean the list with AI.')
    } finally {
      setLoading(false)
    }
  }, [projectId, userId, selectedTask, previewItems, rawInput, dailyRemaining])

  // Add items to checklist
  const handleAddToChecklist = useCallback((items) => {
    if (!selectedTask?.id || items.length === 0) return
    const newItems = items.map((text, idx) => ({
      id: `ai-${Date.now()}-${idx}`,
      text,
      done: false,
    }))
    onTodosGenerated(newItems)
  }, [selectedTask?.id, onTodosGenerated])

  const itemsToAdd = showCleaned ? cleanedItems : previewItems

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#c7c4d8] bg-white p-4">
        <textarea
          value={rawInput}
          onChange={handleInputChange}
          placeholder="Paste anything — ChatGPT output, notes, a list, paragraph, file content…"
          className="w-full min-h-[120px] bg-white border border-[#c7c4d8] rounded-lg px-3 py-2 text-sm text-[#131b2e] focus:outline-none focus:border-[#3525cd]"
        />
        
        {error && (
          <div className="mt-3 rounded-xl border border-[#ffdad6] bg-[#fff1f0] p-3 text-sm text-[#93000a]">{error}</div>
        )}

        {/* Preview Section */}
        {showPreview && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-[0.08em] text-[#777587]">
                Detected {previewItems.length} item{previewItems.length !== 1 && 's'}
              </h4>
              {!showCleaned && (
                <button
                  type="button"
                  onClick={() => handleAddToChecklist(previewItems)}
                  className="text-xs font-semibold text-[#0f7a4b] hover:text-[#0b5a35]"
                >
                  Add to checklist
                </button>
              )}
            </div>
            
            <div className="space-y-2">
              {previewItems.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-[#464555]">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#eaedff] text-[#3525cd] text-[10px] font-bold flex items-center justify-center mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* AI Cleanup Section */}
            {previewItems.length > 0 && !showCleaned && (
              <div className="mt-4 pt-3 border-t border-[#eaedff]">
                <button
                  type="button"
                  onClick={handleCleanWithAI}
                  disabled={loading || dailyRemaining === 0}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#c7c4d8] text-xs font-semibold text-[#3525cd] hover:bg-[#f2f3ff] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span>
                      Cleaning up with AI…
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                      Clean up with AI
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Cleaned Section */}
            {showCleaned && cleanedItems.length > 0 && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0f7a4b]">
                    Cleaned list — {cleanedItems.length} item{cleanedItems.length !== 1 && 's'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleAddToChecklist(cleanedItems)}
                    className="text-xs font-semibold text-[#0f7a4b] hover:text-[#0b5a35]"
                  >
                    Add to checklist
                  </button>
                </div>
                
                <div className="space-y-2">
                  {cleanedItems.map((item, idx) => (
                    <div key={`clean-${idx}`} className="flex items-start gap-2 text-sm text-[#464555]">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#d3f4e4] text-[#0f7a4b] text-[10px] font-bold flex items-center justify-center mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!showPreview && rawInput.length > 0 && (
          <p className="mt-3 text-xs text-[#777587]">
            Paste content to detect checklist items. Lines with fewer than 4 words are ignored.
          </p>
        )}

        {dailyRemaining === 0 && (
          <p className="mt-3 text-xs text-[#777587] text-center">Daily AI call limit reached. Resets tomorrow.</p>
        )}
      </div>
    </div>
  )
}
