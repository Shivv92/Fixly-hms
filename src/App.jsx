import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import WorkspaceGate from './components/WorkspaceGate.jsx'
import { useAuth } from './context/useAuth.js'
import AuthPage from './pages/AuthPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PatientsPage from './pages/PatientsPage.jsx'
import DoctorsPage from './pages/DoctorsPage.jsx'
import AppointmentsPage from './pages/AppointmentsPage.jsx'
import BillingPage from './pages/BillingPage.jsx'
import BedsPage from './pages/BedsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

function App() {
  const { configured, authLoading, session } = useAuth()

  if (authLoading) return <main className="auth-page"><p className="auth-loading" role="status">Connecting securely…</p></main>
  if (!configured || !session) return <AuthPage />

  return <WorkspaceGate>
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/beds" element={<BedsPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  </WorkspaceGate>
}

export default App
