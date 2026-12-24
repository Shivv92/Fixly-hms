import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PatientsPage from './pages/PatientsPage.jsx'
import DoctorsPage from './pages/DoctorsPage.jsx'
import AppointmentsPage from './pages/AppointmentsPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
function App() { return <Routes><Route element={<AppLayout />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/patients" element={<PatientsPage />} /><Route path="/appointments" element={<AppointmentsPage />} /><Route path="/doctors" element={<DoctorsPage />} /><Route path="/beds" element={<PlaceholderPage title="Bed Management" description="Room availability and bed assignments will live here." />} /><Route path="/billing" element={<PlaceholderPage title="Billing" description="Invoices, payments, and financial records will live here." />} /><Route path="/settings" element={<PlaceholderPage title="Settings" description="Organization and application preferences will live here." />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Route></Routes> }
export default App
