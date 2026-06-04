import React, { useState } from 'react'
import { taskApi } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'

export default function TaskCompletionReportModal({ isOpen, onClose, projectId, taskId, onSubmitted }) {
  const { showToast } = useToast()
  const [description, setDescription] = useState('')
  const [filePaths, setFilePaths] = useState([])
  const [bulkText, setBulkText] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const removePath = (idx) => setFilePaths(prev => prev.filter((_, i) => i !== idx))

  const addBulkPaths = (rawText) => {
    const lines = String(rawText || '').split(/[,\n]+/).map(s => s.trim()).filter(Boolean)
    if (!lines.length) return
    setFilePaths(prev => {
      const set = new Set(prev.map(p => p.path || p))
      lines.forEach(l => set.add(l))
      return Array.from(set).map(p => ({ path: p }))
    })
  }

  const handleAddBulk = () => {
    addBulkPaths(bulkText)
    setBulkText('')
  }

  const handleTxtUpload = (e) => {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    if (!/\.txt$/i.test(f.name)) {
      showToast('Only .txt files are supported for bulk import', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const text = reader.result || ''
      addBulkPaths(String(text))
    }
    reader.onerror = () => showToast('Failed to read .txt file', 'error')
    reader.readAsText(f)
    // clear input
    e.target.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const filePathsArray = filePaths
        .map(p => String(typeof p === 'string' ? p : (p.path || '')).trim())
        .filter(Boolean)
      await taskApi.submitCompletionReport(taskId, { 
        description, 
        file_paths: filePathsArray 
      })
      showToast('Report submitted. File paths will be verified within 6 hours.', 'success')
      onSubmitted && onSubmitted()
      onClose()
    } catch (err) {
      console.error('Submit report failed', err)
      showToast('Failed to submit report', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-lg font-semibold">Task Completion Report</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">What did you do?</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border rounded-lg h-28" placeholder="Describe the steps you took, decisions, and outcome" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Files added or modified (project-relative paths)</label>

            <div className="mb-2">
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Paste or type file paths (one per line) here, then click "Add paths"'}
                className="w-full px-3 py-2 border rounded-lg h-28"
              />
              <div className="flex items-center gap-3 mt-2">
                <button type="button" onClick={handleAddBulk} className="px-3 py-1 bg-[#3525cd] text-white rounded-lg text-sm">Add paths</button>
                <label className="text-sm text-[#3525cd] cursor-pointer">
                  <input type="file" accept=".txt" onChange={handleTxtUpload} className="hidden" />
                  Upload .txt
                </label>
                <div className="text-xs text-gray-500">Or upload a .txt containing one path per line</div>
              </div>
            </div>

            <div className="space-y-2">
              {filePaths.length === 0 ? (
                <div className="text-xs text-gray-500">No file paths added yet.</div>
              ) : (
                filePaths.map((p, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 border rounded-lg bg-[#faf8ff]">
                    <div className="truncate text-sm">{typeof p === 'string' ? p : (p.path || JSON.stringify(p))}</div>
                    <button type="button" onClick={() => removePath(i)} className="text-red-500 px-2">Remove</button>
                  </div>
                ))
              )}
            </div>

            <div className="text-xs text-gray-500 mt-1">Enter file paths relative to the project root. Click a path to remove it.</div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border">Cancel</button>
            <button type="submit" disabled={loading} className="px-6 py-2 bg-[#3525cd] text-white rounded-lg">
              {loading ? 'Submitting...' : 'Submit Report & Complete Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
