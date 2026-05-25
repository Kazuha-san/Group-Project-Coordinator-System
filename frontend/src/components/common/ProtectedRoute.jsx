import { Navigate } from 'react-router-dom'
import { useApp } from '@/contexts/AppContext'

/**
 * ProtectedRoute — Auth guard component
 * Wraps routes that require authentication.
 * Redirects to login page if the user is not logged in.
 * 
 * TODO: BACKEND — When backend is added, also check for valid JWT token
 * and refresh token if expired.
 * 
 * Usage:
 *   <Route path="/projects" element={<ProtectedRoute><ProjectView /></ProtectedRoute>} />
 */
export default function ProtectedRoute({ children }) {
  const { isLoggedIn, authLoading } = useApp()

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F19]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Restoring session...</p>
        </div>
      </div>
    )
  }

  if (!isLoggedIn) {
    return <Navigate to="/" replace />
  }

  return children
}
