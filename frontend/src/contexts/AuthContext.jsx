import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  // Sync user to backend & fetch profile
  const syncAndFetchProfile = useCallback(async (currentSession) => {
    if (!currentSession?.access_token) {
      setUserProfile(null)
      return null
    }

    setProfileLoading(true)
    try {
      // Sync user (safety net — ensures row exists in users table)
      await fetch(`${API_URL}/api/users/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentSession.access_token}`,
        },
      })

      // Fetch full profile
      const res = await fetch(`${API_URL}/api/users/me`, {
        headers: {
          Authorization: `Bearer ${currentSession.access_token}`,
        },
      })

      if (res.ok) {
        const profile = await res.json()
        setUserProfile(profile)
        return profile
      }
    } catch (err) {
      console.error('Failed to sync/fetch user profile:', err)
    } finally {
      setProfileLoading(false)
    }
    return null
  }, [])

  // Update profile (used by AccountSetupPage)
  const updateProfile = useCallback(async (data) => {
    if (!session?.access_token) throw new Error('Not authenticated')

    const res = await fetch(`${API_URL}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update profile')
    }

    const updated = await res.json()
    setUserProfile(updated)
    return updated
  }, [session])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setUser(null)
    setUserProfile(null)
  }, [])

  const developerBypass = useCallback((mock = null) => {
    // If a mock user object is provided, use that identity.
    // Otherwise, fall back to the legacy developer identity.
    const defaultMock = { id: '00000000-0000-0000-0000-000000000000', email: 'dev@nexus.local', name: 'Developer User', github_username: 'dev', avatar_url: '' }
    const u = mock || defaultMock

    setSession({ access_token: 'mock-token', user: { id: u.id, email: u.email } })
    setUser({ id: u.id, email: u.email })
    setUserProfile({
      github_username: u.github_username || 'dev',
      name: u.name || 'Developer User',
      avatar_url: u.avatar_url || '' ,
      role: u.role || null,
    })
  }, [])

  useEffect(() => {
    let isMounted = true

    const init = async () => {
      const { data: { session: currentSession } } = await supabase.auth.getSession()

      if (!isMounted) return

      if (currentSession?.user) {
        setSession(currentSession)
        setUser(currentSession.user)
        await syncAndFetchProfile(currentSession)
      }

      setIsLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, currentSession) => {
        if (!isMounted) return

        setSession(currentSession)
        setUser(currentSession?.user || null)

        if (currentSession?.user) {
          await syncAndFetchProfile(currentSession)
        } else {
          setUserProfile(null)
        }

        setIsLoading(false)
      }
    )

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [syncAndFetchProfile])

  const value = {
    session,
    user,
    userId: user?.id || null,
    userProfile,
    isLoading,
    profileLoading,
    signOut,
    updateProfile,
    syncAndFetchProfile,
    developerBypass,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
