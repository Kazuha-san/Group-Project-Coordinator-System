import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useApp } from './contexts/AppContext.jsx'
import ProtectedRoute from './components/common/ProtectedRoute'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const NewUserSetup = lazy(() => import('./pages/NewUserSetup'))
const ProjectView = lazy(() => import('./pages/ProjectView'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const LeaderDashboard = lazy(() => import('./pages/leader/LeaderDashboard'))
const TeamDashboard = lazy(() => import('./pages/team/TeamDashboard'))

function PageLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0F19] text-slate-400">
      Loading page...
    </div>
  )
}

export default function App() {
  const navigate = useNavigate()
  const { readyToRoute, isLoggedIn, needsAccountSetup, setupEmail } = useApp()



  useEffect(() => {
    if (!readyToRoute || !needsAccountSetup || !isLoggedIn) return
    const emailParam = setupEmail ? `&email=${encodeURIComponent(setupEmail)}` : ''
    navigate(`/signup?setup=1${emailParam}`, { replace: true })
  }, [readyToRoute, needsAccountSetup, isLoggedIn, setupEmail, navigate])

  if (!readyToRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F19]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Restoring session...</p>
        </div>
      </div>
    )
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
      {/* Auth Flow */}
      <Route
        path="/"
        element={
          needsAccountSetup && isLoggedIn
            ? <Navigate to={`/signup?setup=1${setupEmail ? `&email=${encodeURIComponent(setupEmail)}` : ''}`} replace />
            : <LoginPage />
        }
      />
      <Route
        path="/signup"
        element={
          isLoggedIn
            ? (needsAccountSetup ? <NewUserSetup /> : <Navigate to="/projects" replace />)
            : <Navigate to="/" replace />
        }
      />

      {/* Project Selection */}
      <Route path="/projects" element={
        <ProtectedRoute>
          <ProjectView />
        </ProtectedRoute>
      } />

      {/* Profile */}
      <Route path="/profile" element={
        <ProtectedRoute>
          <ProfilePage />
        </ProtectedRoute>
      } />

      {/* Settings */}
      <Route path="/settings" element={
        <ProtectedRoute>
          <SettingsPage />
        </ProtectedRoute>
      } />

      {/* Leader Dashboard — nested routes handled inside */}
      <Route path="/project/:projectId/leader/*" element={
        <ProtectedRoute>
          <LeaderDashboard />
        </ProtectedRoute>
      } />

      {/* Team Dashboard — nested routes handled inside */}
      <Route path="/project/:projectId/team/*" element={
        <ProtectedRoute>
          <TeamDashboard />
        </ProtectedRoute>
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

