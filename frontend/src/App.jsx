/**
 * App.jsx — Root application shell with React Router.
 *
 * Wires the real AuthProvider, ToastProvider, and all page routes together.
 * The old monolithic prototype (App_v0) has been replaced with this
 * modular routing shell that delegates to the page files in src/pages/.
 */

import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx'
import { ToastProvider } from './components/ui/ToastProvider.jsx'

import LoginPage from './pages/LoginPage.jsx'
import AccountSetupPage from './pages/AccountSetupPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import MemberDashboardPage from './pages/MemberDashboardPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'
import DemoAccessPage from './pages/DemoAccessPage.jsx'

// ─────────────────────────────────────────────────────────────
//  Protected route — redirects to /login if not authenticated
// ─────────────────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading Nexus…</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

// ─────────────────────────────────────────────────────────────
//  Setup guard — redirects to /setup if github_username is missing
// ─────────────────────────────────────────────────────────────
function SetupGuard({ children }) {
  const { userProfile, profileLoading } = useAuth()
  const location = useLocation()

  // Don't redirect while profile is still loading
  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-body-md text-on-surface-variant font-semibold">Loading profile…</p>
        </div>
      </div>
    )
  }

  // If user hasn't completed setup (no github_username), redirect to setup page
  if (userProfile && !userProfile.github_username && location.pathname !== '/setup') {
    return <Navigate to="/setup" replace />
  }

  return children
}

// ─────────────────────────────────────────────────────────────
//  ROOT — the exported component rendered by main.jsx
// ─────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/demo" element={<DemoAccessPage />} />

          {/* Account setup — protected but no setup guard */}
          <Route
            path="/setup"
            element={
              <ProtectedRoute>
                <AccountSetupPage />
              </ProtectedRoute>
            }
          />

          {/* Leader dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <SetupGuard>
                  <DashboardPage />
                </SetupGuard>
              </ProtectedRoute>
            }
          />

          {/* Member dashboard */}
          <Route
            path="/member"
            element={
              <ProtectedRoute>
                <SetupGuard>
                  <MemberDashboardPage />
                </SetupGuard>
              </ProtectedRoute>
            }
          />

          {/* Project workspace */}
          <Route
            path="/project/:projectId"
            element={
              <ProtectedRoute>
                <SetupGuard>
                  <ProjectPage />
                </SetupGuard>
              </ProtectedRoute>
            }
          />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
