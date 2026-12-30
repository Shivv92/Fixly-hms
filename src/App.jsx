import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import WorkspaceGate from './components/WorkspaceGate.jsx'
import { useAuth } from './context/useAuth.js'

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const PatientsPage = lazy(() => import('./pages/PatientsPage.jsx'))
const DoctorsPage = lazy(() => import('./pages/DoctorsPage.jsx'))
const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage.jsx'))
const BillingPage = lazy(() => import('./pages/BillingPage.jsx'))
const BedsPage = lazy(() => import('./pages/BedsPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))

function PageLoading() {
  return <main className="auth-page"><p className="auth-loading" role="status">Loading page…</p></main>
}

function App() {
  const { configured, authLoading, session } = useAuth()

  if (authLoading) return <main className="auth-page"><p className="auth-loading" role="status">Connecting securely…</p></main>
  if (!configured || !session) return <Suspense fallback={<PageLoading />}><AuthPage /></Suspense>

  return <WorkspaceGate>
    <Suspense fallback={<PageLoading />}>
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
    </Suspense>
  </WorkspaceGate>
}

export default App
