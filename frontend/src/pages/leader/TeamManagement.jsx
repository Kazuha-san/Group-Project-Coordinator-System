import { useState, useCallback } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/contexts/ToastContext'
import { supabase } from '@/lib/supabase'
import { teamApi } from '@/services/api'

export default function TeamManagement() {
  const { members: teamMembers, removeMember, user: currentUser } = useApp()
  const { showToast } = useToast()
  const [showInvite, setShowInvite] = useState(false)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [searching, setSearching] = useState(false)
  const [inviting, setInviting] = useState(false)

  const projectId = window.location.pathname.match(/\/project\/([^/]+)/)?.[1]

  const handleSearch = useCallback(async (query) => {
    setSearch(query)
    setSelectedUser(null)
    if (!query || query.length < 2) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      // Search users by name or email in Supabase
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email, avatar_url, github_username')
        .or(`name.ilike.%${query}%,email.ilike.%${query}%,github_username.ilike.%${query}%`)
        .limit(5)

      if (error) throw error

      // Filter out users already in the team
      const existingIds = new Set(teamMembers.map(m => m.id))
      const filtered = (data || []).filter(u => !existingIds.has(u.id))
      setSearchResults(filtered)
    } catch (err) {
      console.error('Search failed:', err)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [teamMembers])

  const handleInvite = async () => {
    if (!selectedUser || !projectId) return
    setInviting(true)
    try {
      await teamApi.invite(projectId, selectedUser.id)
      showToast(`${selectedUser.name || selectedUser.email} has been invited!`, 'success')
      setShowInvite(false)
      setSearch('')
      setSearchResults([])
      setSelectedUser(null)
      // The AppContext will refetch members on next project selection
      // Force a refresh by calling window reload or re-fetch
      window.location.reload()
    } catch (err) {
      const msg = err.message?.includes('already') ? 'User is already a member.' : 'Failed to invite user.'
      showToast(msg, 'error')
    } finally {
      setInviting(false)
    }
  }

  const handleTransferRole = async (memberId) => {
    if (!projectId || !currentUser?.id) return
    try {
      await teamApi.transferLeader(projectId, memberId, currentUser.id)
      showToast('Leadership transferred!', 'success')
      window.location.reload()
    } catch {
      showToast('Failed to transfer leadership.', 'error')
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold text-[#131b2e]">Team Directory</h1>
          <p className="text-base text-[#464555] mt-1">Manage project access and roles.</p>
        </div>
        <button onClick={() => setShowInvite(true)} className="bg-[#3525cd] text-white rounded-full py-2 px-5 text-sm font-semibold flex items-center gap-2 hover:bg-[#4f46e5] transition-colors">
          <span className="material-symbols-outlined text-lg">add</span>
          Invite Member
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[#c7c4d8] bg-[#f2f3ff]/50">
          <div className="col-span-5 text-xs font-bold text-[#515f74] uppercase tracking-wider">Member</div>
          <div className="col-span-3 text-xs font-bold text-[#515f74] uppercase tracking-wider">Role</div>
          <div className="col-span-4 text-xs font-bold text-[#515f74] uppercase tracking-wider text-right">Actions</div>
        </div>

        {teamMembers.map((m, i) => {
          const initials = m.name
            ? m.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
            : (m.email || '??').slice(0, 2).toUpperCase()
          const isLeader = m.role === 'leader'
          return (
            <div key={m.id || i} className="grid grid-cols-12 gap-4 items-center px-6 py-5 border-b border-[#c7c4d8] last:border-0 hover:bg-[#f2f3ff] transition-colors">
              <div className="col-span-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm border border-[#c7c4d8]">
                  {initials}
                </div>
                <div>
                  <p className="text-base font-semibold text-[#131b2e]">{m.name || 'Unknown'}</p>
                  <p className="text-sm text-[#464555]">{m.email || ''}</p>
                  <p className="text-xs text-[#777587] mt-0.5">{m.github_username ? `@${m.github_username}` : ''}</p>
                </div>
              </div>
              <div className="col-span-3 flex items-center">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${isLeader ? 'bg-[#a44100] text-[#ffd2be]' : 'bg-[#dae2fd] text-[#464555]'}`}>
                  {isLeader ? 'Leader' : 'Member'}
                </span>
              </div>
              <div className="col-span-4 flex justify-end gap-2">
                {isLeader ? (
                  <button className="px-3 py-1.5 text-xs font-bold text-[#3525cd] hover:bg-[#e2dfff]/30 rounded-md transition-colors">Transfer Role</button>
                ) : (
                  <>
                    <button onClick={() => handleTransferRole(m.id)} className="px-3 py-1.5 text-xs font-bold text-[#515f74] hover:bg-[#dae2fd] rounded-md transition-colors">Make Leader</button>
                    <button onClick={() => removeMember(m.id)} className="px-3 py-1.5 text-xs font-bold text-[#ba1a1a] hover:bg-[#ffdad6]/50 rounded-md transition-colors">Remove</button>
                  </>
                )}
              </div>
            </div>
          )
        })}

        {teamMembers.length === 0 && (
          <div className="p-8 text-center text-[#777587]">No team members found for this project.</div>
        )}
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-[#283044]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-[480px] overflow-hidden border border-[#c7c4d8] flex flex-col animate-slide-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#c7c4d8] bg-[#faf8ff]">
              <h3 className="text-xl font-semibold text-[#131b2e]">Invite to Project</h3>
              <button onClick={() => { setShowInvite(false); setSearch(''); setSearchResults([]); setSelectedUser(null) }} className="text-[#464555] hover:bg-[#f2f3ff] p-1.5 rounded-full transition-colors">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 bg-[#faf8ff]">
              <div>
                <label className="block text-xs font-bold text-[#515f74] mb-2">Search Users</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#777587]">search</span>
                  <input
                    className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg pl-10 pr-4 py-2.5 text-base text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-shadow"
                    placeholder="Name, email, or GitHub handle..."
                    type="text"
                    value={search}
                    onChange={e => handleSearch(e.target.value)}
                  />
                </div>
              </div>

              {/* Search Results */}
              {searching && (
                <div className="text-sm text-[#777587] text-center py-3">Searching...</div>
              )}

              {!searching && searchResults.length > 0 && (
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {searchResults.map(u => {
                    const initials = u.name
                      ? u.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                      : (u.email || '??').slice(0, 2).toUpperCase()
                    const isSelected = selectedUser?.id === u.id
                    return (
                      <div
                        key={u.id}
                        onClick={() => setSelectedUser(isSelected ? null : u)}
                        className={`rounded-xl p-3 border flex items-center justify-between cursor-pointer transition-colors shadow-sm ${isSelected ? 'bg-[#eaedff] border-[#3525cd]' : 'bg-[#faf8ff] border-[#e2dfff] hover:bg-[#f2f3ff]'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm">{initials}</div>
                          <div>
                            <p className="text-sm font-semibold text-[#131b2e]">{u.name || 'No Name'}</p>
                            <p className="text-xs text-[#464555]">{u.email || ''}</p>
                          </div>
                        </div>
                        {isSelected && <span className="material-symbols-outlined text-[#3525cd]">check_circle</span>}
                      </div>
                    )
                  })}
                </div>
              )}

              {!searching && search.length >= 2 && searchResults.length === 0 && (
                <div className="text-sm text-[#777587] text-center py-3">No users found. They need a Nexus account first.</div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-end gap-3">
              <button onClick={() => { setShowInvite(false); setSearch(''); setSearchResults([]); setSelectedUser(null) }} className="px-4 py-2 text-sm font-medium text-[#515f74] hover:bg-[#f2f3ff] rounded-lg transition-colors">Cancel</button>
              <button
                onClick={handleInvite}
                disabled={!selectedUser || inviting}
                className="px-5 py-2 text-sm font-semibold bg-[#3525cd] text-white rounded-lg hover:bg-[#4f46e5] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {inviting ? 'Sending...' : 'Send Invitation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
