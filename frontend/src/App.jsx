import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx'
import { ToastProvider } from './components/ui/ToastProvider.jsx'
import LoginPage from './pages/LoginPage.jsx'
import DemoAccessPage from './pages/DemoAccessPage.jsx'
import AccountSetupPage from './pages/AccountSetupPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import MemberDashboardPage from './pages/MemberDashboardPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'

function AuthSpinner() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative">
          <div className="h-14 w-14 rounded-full border-[3px] border-primary/15 border-t-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-[10px] font-bold">
              N
            </div>
          </div>
        </div>
        <div>
          <p className="text-sm font-bold text-on-surface">Loading Nexus</p>
          <p className="text-xs text-outline mt-0.5">Preparing your workspace…</p>
        </div>
      </div>
    </div>
  )
}

// Protected route wrapper — redirects to login if not authenticated
function ProtectedRoute({ children }) {
  const { user, userProfile, isLoading, profileLoading } = useAuth()

  if (isLoading || profileLoading) return <AuthSpinner />
  if (!user) return <Navigate to="/" replace />

  // If user has no profile yet, or has not completed setup, redirect to setup
  if (!userProfile || !userProfile.github_username) {
    return <Navigate to="/setup" replace />
  }

  return children
}

// Setup route — only accessible when logged in but missing github_username
function SetupRoute({ children }) {
  const { user, userProfile, isLoading, profileLoading } = useAuth()

  if (isLoading || profileLoading) return <AuthSpinner />
  if (!user) return <Navigate to="/" replace />

  // If user already completed setup, go to dashboard
  if (userProfile?.github_username) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route path="/demo-access" element={<DemoAccessPage />} />

      <Route
        path="/setup"
        element={
          <SetupRoute>
            <AccountSetupPage />
          </SetupRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member"
        element={
          <ProtectedRoute>
            <MemberDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/project/:projectId"
        element={
          <ProtectedRoute>
            <ProjectPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback — redirect unknown routes to login */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  )
}
