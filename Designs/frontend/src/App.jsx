import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import EntryPage from './pages/EntryPage'
import Login from './pages/Login'
import NewUserSetup from './pages/NewUserSetup'
import CoordinatorDashboard from './pages/CoordinatorDashboard'
import KanbanBoard from './pages/KanbanBoard'
import ProjectTimeline from './pages/ProjectTimeline'
import TeamManagement from './pages/TeamManagement'
import PersonalProgress from './pages/PersonalProgress'
import GithubMonitoring from './pages/GithubMonitoring'
import ConflictFeed from './pages/ConflictFeed'
import ConflictDetails from './pages/ConflictDetails'
import ProfilePage from './pages/ProfilePage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EntryPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<NewUserSetup />} />
        <Route path="/dashboard" element={<CoordinatorDashboard />} />
        <Route path="/kanban" element={<KanbanBoard />} />
        <Route path="/timeline" element={<ProjectTimeline />} />
        <Route path="/team" element={<TeamManagement />} />
        <Route path="/progress" element={<PersonalProgress />} />
        <Route path="/github" element={<GithubMonitoring />} />
        <Route path="/conflicts" element={<ConflictFeed />} />
        <Route path="/conflicts/:id" element={<ConflictDetails />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </BrowserRouter>
  )
}
