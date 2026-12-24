import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PatientsPage from './pages/PatientsPage.jsx'
import DoctorsPage from './pages/DoctorsPage.jsx'
import AppointmentsPage from './pages/AppointmentsPage.jsx'
import BillingPage from './pages/BillingPage.jsx'
import BedsPage from './pages/BedsPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
function App() { return <Routes><Route element={<AppLayout />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/patients" element={<PatientsPage />} /><Route path="/appointments" element={<AppointmentsPage />} /><Route path="/doctors" element={<DoctorsPage />} /><Route path="/beds" element={<BedsPage />} /><Route path="/billing" element={<BillingPage />} /><Route path="/settings" element={<PlaceholderPage title="Settings" description="Organization and application preferences will live here." />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Route></Routes> }
export default App
