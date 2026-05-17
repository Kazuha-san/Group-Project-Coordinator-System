import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useToast } from '../ui/ToastProvider.jsx'

/**
 * InviteMemberModal — search users by email or GitHub username and add them.
 *
 * Props:
 *   projectId   — UUID of the project
 *   onClose()   — close the modal
 *   onSuccess() — called after successful add (triggers team refetch)
 */
export default function InviteMemberModal({ projectId, onClose, onSuccess }) {
  const { addToast } = useToast()
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)   // found user | null
  const [notFound, setNotFound] = useState(false)
  const [searching, setSearching] = useState(false)
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState(null)
  const debounceRef = useRef(null)

  // Close on Escape
  useEffect(() => {
    const handle = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [onClose])

  // Debounced search — 400ms after last keystroke
  function handleQueryChange(e) {
    const val = e.target.value
    setQuery(val)
    setResult(null)
    setNotFound(false)
    setAddError(null)

    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!val.trim()) { setSearching(false); return }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const { data } = await supabase
          .from('users')
          .select('id, name, email, avatar_url, github_username')
          .or(`email.eq.${val.trim()},github_username.eq.${val.trim()}`)
          .limit(1)
          .maybeSingle()

        setResult(data || null)
        setNotFound(!data)
      } catch {
        setNotFound(true)
      } finally {
        setSearching(false)
      }
    }, 400)
  }

  async function handleAdd() {
    if (!result) return
    setAdding(true)
    setAddError(null)
    try {
      if (projectId?.startsWith('demo')) {
        addToast(`Added ${result.name || 'team member'}`, 'success')
        onSuccess()
        onClose()
        return
      }
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/projects/${projectId}/members/add`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: result.id }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`)
      addToast(`Added ${result.name || 'team member'}`, 'success')
      onSuccess()
      onClose()
    } catch (err) {
      setAddError(err.message || 'Failed to add member. Please try again.')
      addToast(err.message || 'Failed to add member', 'error')
    } finally {
      setAdding(false)
    }
  }

  const avatarLetter = result?.name?.charAt(0)?.toUpperCase() || '?'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-surface-container rounded-xl shadow-2xl animate-[fadeInScale_0.2s_ease]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Invite Team Member</h2>
            <p className="text-xs text-outline mt-0.5 font-medium">Search by email or GitHub username</p>
          </div>
          <button
            type="button"
            id="close-invite-modal-btn"
            onClick={onClose}
            className="text-outline hover:text-on-surface hover:bg-surface-container-low rounded-lg p-1.5 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Search input */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
              </svg>
            </span>
            <input
              id="invite-search-input"
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="someone@email.com or github-username"
              autoFocus
              className="w-full bg-surface-container-low border border-surface-container rounded-lg pl-9 pr-4 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-150"
            />
            {searching && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg className="w-4 h-4 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </span>
            )}
          </div>

          {/* Search result */}
          {result && (
            <div className="bg-surface-container-low border border-surface-container rounded-lg p-4 flex items-center gap-4 soft-shadow">
              {result.avatar_url ? (
                <img src={result.avatar_url} alt={result.name} className="w-10 h-10 rounded-lg border border-outline-variant flex-shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                  {avatarLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-on-surface truncate">{result.name}</p>
                <p className="text-xs text-outline font-medium truncate">{result.email}</p>
                {result.github_username && (
                  <p className="text-xs text-primary font-medium truncate">@{result.github_username}</p>
                )}
              </div>
              <button
                id="add-member-btn"
                type="button"
                onClick={handleAdd}
                disabled={adding}
                className="flex-shrink-0 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-fixed-dim disabled:opacity-60 rounded-lg px-3 py-2 transition-all flex items-center gap-1.5 shadow-sm"
              >
                {adding ? 'Adding…' : 'Add'}
              </button>
            </div>
          )}

          {/* Add error */}
          {addError && (
            <div className="bg-error-container border border-error/30 rounded-lg px-4 py-3 text-xs text-error font-medium">
              {addError}
            </div>
          )}

          {/* Not found */}
          {notFound && !searching && query.trim() && (
            <div className="text-center py-4">
              <p className="text-sm text-on-surface-variant font-semibold mb-1">No user found</p>
              <p className="text-xs text-outline font-medium">
                They need to sign up first before they can be added to a project.
              </p>
            </div>
          )}

          {/* Hint when empty */}
          {!query && (
            <p className="text-xs text-outline font-semibold text-center py-2">
              Type an email address or GitHub username to search
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
