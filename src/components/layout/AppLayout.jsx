import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import TopNavigation from './TopNavigation.jsx'
import { AppSettingsProvider } from '../../context/AppSettingsContext.jsx'
import InstallPrompt from '../InstallPrompt.jsx'
import { appDataResetKey } from '../../data/recordStorage.js'
function AppLayout() {
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === appDataResetKey && event.newValue !== null) window.location.reload()
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  return <><div className="app-shell"><Sidebar /><div className="app-content"><TopNavigation /><main className="page-content"><Outlet /></main></div></div><InstallPrompt /></>
}
function AppLayoutWithSettings() { return <AppSettingsProvider><AppLayout /></AppSettingsProvider> }
export default AppLayoutWithSettings
