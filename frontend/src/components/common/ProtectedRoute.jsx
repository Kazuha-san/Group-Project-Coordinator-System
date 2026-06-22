import { Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

/**
 * ProtectedRoute — Auth guard component
 * Wraps routes that require authentication.
 * Redirects to login page if the user is not logged in.
 * 
 * Usage:
 *   <Route path="/projects" element={<ProtectedRoute><ProjectView /></ProtectedRoute>} />
 */
export default function ProtectedRoute({ children }) {
  const { isLoggedIn, authLoading, readyToRoute, needsAccountSetup, setupEmail } = useApp()



  // Block rendering until profile sync and session state are fully resolved.
  if (!readyToRoute || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F19]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Restoring session...</p>
        </div>
      </div>
    )
  }

  // If account setup is required, redirect to the signup flow instead of rendering protected content.
  if (needsAccountSetup && isLoggedIn) {
    const emailParam = setupEmail ? `&email=${encodeURIComponent(setupEmail)}` : ''
    return <Navigate to={`/signup?setup=1${emailParam}`} replace />
  }

  if (!isLoggedIn) {
    return <Navigate to="/" replace />
  }

  return children
}
