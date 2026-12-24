import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import TopNavigation from './TopNavigation.jsx'
import { AppSettingsProvider } from '../../context/AppSettingsContext.jsx'
function AppLayout() { return <div className="app-shell"><Sidebar /><div className="app-content"><TopNavigation /><main className="page-content"><Outlet /></main></div></div> }
function AppLayoutWithSettings() { return <AppSettingsProvider><AppLayout /></AppSettingsProvider> }
export default AppLayoutWithSettings
