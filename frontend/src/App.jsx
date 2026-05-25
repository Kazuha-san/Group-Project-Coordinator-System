import { Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import NewUserSetup from './pages/NewUserSetup'
import ProjectView from './pages/ProjectView'
import ProfilePage from './pages/ProfilePage'
import LeaderDashboard from './pages/LeaderDashboard'
import TeamDashboard from './pages/TeamDashboard'
import ProtectedRoute from './components/common/ProtectedRoute'

export default function App() {
  return (
    <Routes>
      {/* Auth Flow */}
      <Route path="/" element={<LoginPage />} />
      <Route path="/signup" element={<NewUserSetup />} />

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
  )
}

