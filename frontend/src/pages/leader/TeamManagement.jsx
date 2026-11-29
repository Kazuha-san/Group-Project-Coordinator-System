import { useEffect, useRef, useState, useMemo } from 'react'
import { useApp } from '@/contexts/AppContext'
import { GITHUB_CONNECTOR_ENABLED } from '@/config/features'
import { useToast } from '@/contexts/ToastContext'
import { teamApi, userApi, inviteApi } from '@/services/api'
import { invalidateCache } from '@/lib/cache'
import useClickOutside from '@/hooks/useClickOutside'

const ROLE_BADGE_OPTIONS = [
  'Frontend Developer',
  'Backend Developer',
  'UI/UX Designer',
  'QA Tester',
  'Project Manager',
  'Researcher',
  'DevOps',
]

function getProjectRole(member) {
  if (member.role === 'leader') return 'Leader';
  if (member.role === 'admin') return 'Admin';
  if (member.can_review) return 'Admin';
  return 'Member';
}

const DB_ROLE_BADGES = new Set(['Member', 'Leader'])

function getJobTitle(member) {
  const badge = member.role_badge || ''
  if (ROLE_BADGE_OPTIONS.includes(badge)) return badge
  if (badge && !DB_ROLE_BADGES.has(badge)) return badge

  const skill = member.skill_description || ''
  const dashMatch = skill.match(/^(.+?)\s*-\s*/)
  if (dashMatch) {
    const title = dashMatch[1].trim()
    if (title) return title
  }
  if (ROLE_BADGE_OPTIONS.includes(skill.trim())) return skill.trim()
  return ROLE_BADGE_OPTIONS[0]
}

function getSkillOnly(skillDescription, jobTitle) {
  const skill = skillDescription || ''
  const prefix = `${jobTitle} - `
  if (skill.startsWith(prefix)) return skill.slice(prefix.length)
  if (skill.trim() === jobTitle) return ''
  return skill
}

function MemberActionsMenu({ member, teamMembers, onMakeLeader, onRemove, onTransferRole }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const isLeader = member.role === 'leader'

  useClickOutside(menuRef, () => setOpen(false), open)

  const closeMenu = () => setOpen(false)

  return (
    <div ref={menuRef} className="relative flex justify-end">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2dfff] bg-white text-[#3525cd] transition-colors hover:bg-[#e2dfff]"
      >
        <span className="material-symbols-outlined text-[20px] leading-none">more_vert</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-52 rounded-xl border border-[#e2e8f0] bg-white shadow-xl overflow-hidden">
          {isLeader ? (
            <>
              <div className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#777587] bg-[#f8fafc] border-b border-[#e2e8f0]">
                Transfer leadership to
              </div>
              {(teamMembers || []).filter(teamMember => teamMember.id !== member.id).length > 0 ? (
                (teamMembers || [])
                  .filter(teamMember => teamMember.id !== member.id)
                  .map(teamMember => (
                    <button
                      key={teamMember.id}
                      type="button"
                      onClick={() => {
                        closeMenu()
                        onTransferRole(teamMember.id)
                      }}
                      className="w-full text-left px-4 py-3 text-sm font-medium text-[#131b2e] hover:bg-[#f2f3ff]"
                    >
                      {teamMember.name || teamMember.email || 'Unnamed member'}
                    </button>
                  ))
              ) : (
                <div className="px-4 py-3 text-sm text-[#777587]">No other members available</div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  closeMenu()
                  onMakeLeader(member.id)
                }}
                className="w-full text-left px-4 py-3 text-sm font-semibold text-[#3525cd] hover:bg-[#f2f3ff]"
              >
                Make Leader
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetName = member.name || member.email || 'this member'
                  closeMenu()
                  await onRemove(member.id)
                }}
                className="w-full text-left px-4 py-3 text-sm font-semibold text-[#b91c1c] hover:bg-[#fff1f2]"
              >
                Remove Member
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function TeamManagement() {
  const { members: teamMembers, removeMember, fetchMembers, user: currentUser, refreshUserRole } = useApp()
  const { showToast } = useToast()
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSuggestions, setInviteSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [inviting, setInviting] = useState(false)
  const selectedEmailRef = useRef(null)

  const projectId = window.location.pathname.match(/\/project\/([^/]+)/)?.[1]

  useEffect(() => {
    let cancelled = false
    const query = inviteEmail.trim()

    if (!showInvite) {
      setInviteSuggestions([])
      setSearching(false)
      return
    }

    if (query.length < 2) {
      setInviteSuggestions([])
      setSearching(false)
      return
    }

    // If the current inviteEmail matches a recently-selected suggestion, skip searching
    if (inviteEmail.trim() && selectedEmailRef.current && inviteEmail.trim().toLowerCase() === selectedEmailRef.current.toLowerCase()) {
      setInviteSuggestions([])
      setSearching(false)
      return
    }

    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const data = await userApi.searchUsers(query)
        if (cancelled) return

        const existingIds = new Set(teamMembers.map(m => m.id))
        const filtered = (data || []).filter(user => !existingIds.has(user.id))
        setInviteSuggestions(filtered)
      } catch (err) {
        if (!cancelled) setInviteSuggestions([])
        console.error('Search failed:', err)
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [inviteEmail, showInvite, teamMembers])

  const handleInvite = async () => {
    const email = inviteEmail.trim()
    if (!email || !projectId) return
    setInviting(true)
    try {
      const response = await inviteApi.sendInvite(projectId, { email })
      showToast(`Invite sent to ${email}`, 'success')
      setShowInvite(false)
      setInviteEmail('')
      setInviteSuggestions([])
    } catch (err) {
      const msg = err.message?.includes('already') ? 'User is already a member.' : 'Failed to invite user.'
      showToast(msg, 'error')
    } finally {
      setInviting(false)
    }
  }

  const resetInviteModal = () => {
    setShowInvite(false)
    setInviteEmail('')
    setInviteSuggestions([])
    setSearching(false)
  }

  const handleTransferRole = async (memberId) => {
    if (!projectId || !currentUser?.id) return
    try {
      await teamApi.transferLeader(projectId, memberId, currentUser.id)
      showToast('Leadership transferred!', 'success')
      await refreshUserRole(projectId)
    } catch {
      showToast('Failed to transfer leadership.', 'error')
    }
  }

  const handleMakeLeader = async (memberId) => {
    try {
      await handleTransferRole(memberId)
      await refreshUserRole(projectId)
    } catch {
      showToast('Failed to make member a leader.', 'error')
    }
  }

  const handleRemoveMember = async (memberId) => {
    try {
      // Prefer context helper if available, but fall back to direct API call
      if (typeof removeMember === 'function') {
        await removeMember(memberId)
      } else {
        if (!projectId || !currentUser?.id) throw new Error('Missing project or user')
        await teamApi.remove(projectId, memberId, currentUser.id)
      }
      // Refresh members list
      try {
        await fetchMembers(projectId)
      } catch (err) {
        console.error('Failed to refresh members after removal:', err)
      }
      showToast('Member removed successfully.', 'success')
    } catch (err) {
      console.error('Failed to remove member:', err)
      showToast('Failed to remove member.', 'error')
    }
  }

  // Role editing state
  const [showEditRoles, setShowEditRoles] = useState(false)
  const [roleData, setRoleData] = useState([])
  const [savingRoles, setSavingRoles] = useState(false)

  // Initialize role editing data from current members
  const openEditRoles = useMemo(() => {
    if (teamMembers.length === 0) return null
    return () => {
      setRoleData(teamMembers.map(m => {
        const jobTitle = getJobTitle(m)
        return {
          id: m.id,
          name: m.name || 'Unknown',
          role: getProjectRole(m),
          role_badge: jobTitle,
          skill_description: getSkillOnly(m.skill_description, jobTitle),
          can_review: m.can_review || false,
        }
      }))
      setShowEditRoles(true)
    }
  }, [teamMembers])

  const updateRoleData = (memberId, field, value) => {
    setRoleData(prev => prev.map(m => 
      m.id === memberId ? { ...m, [field]: value } : m
    ))
  }

  const handleProjectRoleChange = (memberId, value) => {
    if (value === 'Leader') return
    setRoleData(prev => prev.map(m =>
      m.id === memberId ? { ...m, role: value, can_review: value === 'Admin' } : m
    ))
  }

  const saveRoleChanges = async () => {
    if (!projectId) return;
    setSavingRoles(true);
    try {
      // Ensure role strings are lowercase as required by the DB schema
      const payload = roleData.map(r => ({
        ...r,
        role: typeof r.role === 'string' ? r.role.toLowerCase() : r.role,
      }));
      await teamApi.updateMemberRolesSkills(projectId, payload);
      // Invalidate cached members to ensure fresh data
      invalidateCache(`nexus_members_${projectId}`);
      showToast('Roles and skills updated successfully!', 'success');
      setShowEditRoles(false);
      // Refresh members list after successful save
      await fetchMembers(projectId);
      await refreshUserRole(projectId);
    } catch (err) {
      console.error('Failed to update roles:', err);
      showToast('Failed to update roles. Please try again.', 'error');
    } finally {
      setSavingRoles(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold text-[#131b2e]">Team Directory</h1>
          <p className="text-base text-[#464555] mt-1">Manage project access and roles.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={openEditRoles} 
            className="bg-[#3525cd] text-white rounded-full py-2 px-5 text-sm font-semibold flex items-center gap-2 hover:bg-[#4f46e5] transition-colors"
          >
            <span className="material-symbols-outlined text-lg">badge</span>
            Edit Roles
          </button>
          <button onClick={() => setShowInvite(true)} className="bg-[#3525cd] text-white rounded-full py-2 px-5 text-sm font-semibold flex items-center gap-2 hover:bg-[#4f46e5] transition-colors">
            <span className="material-symbols-outlined text-lg">add</span>
            Invite Member
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#c7c4d8] shadow-sm overflow-visible">
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[#c7c4d8] bg-[#f2f3ff]/50">
          <div className="col-span-6 text-xs font-bold text-[#515f74] uppercase tracking-wider">Member</div>
          <div className="col-span-3 text-xs font-bold text-[#515f74] uppercase tracking-wider">Role</div>
          <div className="col-span-3" aria-hidden="true" />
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
                  {GITHUB_CONNECTOR_ENABLED && (
                    <p className="text-xs text-[#777587] mt-0.5">{m.github_username ? `@${m.github_username}` : ''}</p>
                  )}
                </div>
              </div>
              <div className="col-span-3 flex items-center">
                {(() => {
                  const displayRole = getProjectRole(m);
                  const roleStyles = displayRole === 'Leader' ? 'bg-[#a44100] text-[#ffd2be]' : displayRole === 'Admin' ? 'bg-[#ffefc5] text-[#b45309]' : 'bg-[#dae2fd] text-[#464555]';
                  return (
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${roleStyles}`}>
                      {displayRole}
                    </span>
                  );
                })()}
              </div>
              <div className="col-span-3 flex justify-end gap-2">
                {isLeader ? (
                  <span className="text-sm text-[#777587]">-</span>
                ) : (
                  <MemberActionsMenu
                    member={m}
                    teamMembers={teamMembers}
                    onMakeLeader={handleMakeLeader}
                    onRemove={handleRemoveMember}
                    onTransferRole={handleTransferRole}
                  />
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
              <button onClick={resetInviteModal} className="text-[#464555] hover:bg-[#f2f3ff] p-1.5 rounded-full transition-colors">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 bg-[#faf8ff]">
              <div>
                <label className="block text-xs font-bold text-[#515f74] mb-2">Invite by Email</label>
                <div className="relative">
                  <input
                    className="w-full bg-[#faf8ff] border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-base text-[#131b2e] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-shadow"
                    placeholder="student@school.edu"
                    type="email"
                    value={inviteEmail}
                    onChange={e => {
                      // clear recent-selection guard when user types
                      selectedEmailRef.current = null
                      setInviteEmail(e.target.value)
                    }}
                  />

                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#777587]">Searching...</div>
                  )}
                </div>

                {inviteSuggestions.length > 0 && (
                  <div className="mt-2 max-h-[220px] overflow-y-auto rounded-xl border border-[#e2dfff] bg-white shadow-sm">
                    {inviteSuggestions.map(user => (
                      <div
                        key={user.id}
                        onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            const emailToUse = user.email || ''
                            selectedEmailRef.current = emailToUse
                            setInviteEmail(emailToUse)
                            setInviteSuggestions([])
                          }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#f2f3ff] cursor-pointer border-b border-[#f1f5f9] last:border-0"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#131b2e]">{user.name || 'Unnamed user'}</div>
                          <div className="text-xs text-[#464555]">{user.email}</div>
                        </div>
                        <span className="text-xs font-bold text-[#4f46e5]">Use</span>
                      </div>
                    ))}
                  </div>
                )}

                {!searching && inviteEmail.trim().length >= 2 && inviteSuggestions.length === 0 && (
                  <p className="mt-2 text-xs text-[#777587]">No matching users found. They need a Nexus account first.</p>
                )}

                <p className="mt-2 text-xs text-[#777587]">The user must already have a Nexus account so their profile exists.</p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-end gap-3">
              <button onClick={resetInviteModal} className="px-4 py-2 text-sm font-medium text-[#515f74] hover:bg-[#f2f3ff] rounded-lg transition-colors">Cancel</button>
              <button
                type="button"
                onClick={handleInvite}
                disabled={!inviteEmail.trim() || inviting}
                className="px-5 py-2 text-sm font-semibold bg-[#3525cd] text-white rounded-lg hover:bg-[#4f46e5] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {inviting ? 'Sending...' : 'Send Invitation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Roles Modal */}
      {showEditRoles && (
        <div className="fixed inset-0 bg-[#283044]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden border border-[#c7c4d8] flex flex-col animate-slide-up max-h-[85vh]">
            <div className="flex items-center justify-between px-8 py-6 border-b border-[#c7c4d8] bg-[#faf8ff]">
              <h3 className="text-2xl font-semibold text-[#131b2e]">Edit Team Roles & Skills</h3>
              <button onClick={() => setShowEditRoles(false)} className="text-[#464555] hover:bg-[#f2f3ff] p-1.5 rounded-full transition-colors">
                <span className="material-symbols-outlined text-2xl">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-[#faf8ff]">
              <p className="text-sm text-[#464555] mb-6">Set role badges and skill descriptions for team members. This helps AI agents understand team structure and assign appropriate tasks.</p>
              
              <div className="space-y-4">
                {roleData.map((member, idx) => (
                  <div key={member.id} className="bg-white rounded-xl border border-[#c7c4d8] p-5 shadow-sm">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm border border-[#c7c4d8] flex-shrink-0">
                        {member.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className="text-base font-semibold text-[#131b2e]">{member.name}</p>
                            <p className="text-sm text-[#464555]">{member.email || ''}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-[#515f74] mb-1.5">Project Role</label>
                            {member.role === 'Leader' ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-[#a44100] text-[#ffd2be]">
                                Leader
                              </span>
                            ) : (
                              <>
                                <select
                                  value={member.role}
                                  onChange={(e) => handleProjectRoleChange(member.id, e.target.value)}
                                  className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                                >
                                  <option value="Member">Member</option>
                                  <option value="Admin">Admin</option>
                                  <option value="Leader" disabled>Leader</option>
                                </select>
                              </>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#515f74] mb-1.5">Job Title</label>
                            <select
                              value={ROLE_BADGE_OPTIONS.includes(member.role_badge) ? member.role_badge : 'Other'}
                              onChange={(e) => {
                                const value = e.target.value
                                if (value === 'Other') {
                                  updateRoleData(
                                    member.id,
                                    'role_badge',
                                    ROLE_BADGE_OPTIONS.includes(member.role_badge) ? '' : member.role_badge
                                  )
                                } else {
                                  updateRoleData(member.id, 'role_badge', value)
                                }
                              }}
                              className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                            >
                              {ROLE_BADGE_OPTIONS.map(option => (
                                <option key={option} value={option}>{option}</option>
                              ))}
                              <option value="Other">Other</option>
                            </select>
                            {!ROLE_BADGE_OPTIONS.includes(member.role_badge) && (
                              <input
                                type="text"
                                value={member.role_badge}
                                onChange={(e) => updateRoleData(member.id, 'role_badge', e.target.value)}
                                placeholder="Enter custom role badge"
                                className="mt-2 w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors"
                              />
                            )}
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-[#515f74] mb-1.5">Skill Description</label>
                            <textarea
                              value={member.skill_description}
                              onChange={(e) => updateRoleData(member.id, 'skill_description', e.target.value)}
                              className="w-full bg-white border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] outline-none transition-colors resize-none"
                              placeholder="e.g., Can build React components, familiar with Tailwind CSS"
                              rows={2}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-8 py-6 border-t border-[#c7c4d8] bg-[#faf8ff] flex justify-end gap-3">
              <button onClick={() => setShowEditRoles(false)} className="px-5 py-2.5 text-sm font-medium text-[#515f74] hover:bg-[#f2f3ff] rounded-lg transition-colors">Cancel</button>
              <button
                onClick={saveRoleChanges}
                disabled={savingRoles}
                className="px-6 py-2.5 text-sm font-semibold bg-[#3525cd] text-white rounded-lg hover:bg-[#4f46e5] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {savingRoles ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-xl">progress_activity</span>
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
