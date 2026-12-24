import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAppSettings } from '../../context/useAppSettings.js'

const navigation = [['Dashboard', '/dashboard', '▦'], ['Patients', '/patients', '♙'], ['Doctors', '/doctors', '⚕'], ['Appointments', '/appointments', '◷'], ['Bed Management', '/beds', '▣'], ['Billing', '/billing', '◇']]

function Sidebar() {
  const [moreOpen, setMoreOpen] = useState(false)
  const { pathname } = useLocation()
  const { settings } = useAppSettings()
  const moreActive = ['/beds', '/billing', '/settings'].includes(pathname)
  const closeMore = () => setMoreOpen(false)

  return (
    <aside className="sidebar">
      <NavLink to="/dashboard" className="brand" onClick={closeMore}>
        <span className="brand-mark">{settings.hospitalLogo ? <img src={settings.hospitalLogo} alt="" /> : '+'}</span>
        <span><strong>{settings.hospitalName}</strong><small>HOSPITAL MANAGEMENT</small></span>
      </NavLink>
      <nav className="side-nav" aria-label="Main navigation">
        <p className="nav-label">WORKSPACE</p>
        {navigation.map(([label, to, icon], index) => (
          <NavLink
            key={to}
            to={to}
            onClick={closeMore}
            className={({ isActive }) => `nav-link ${index > 3 ? 'mobile-secondary-link ' : ''}${isActive ? 'active' : ''}`}
          >
            <span aria-hidden="true">{icon}</span>{label}
          </NavLink>
        ))}
      </nav>
      <NavLink to="/settings" onClick={closeMore} className={({ isActive }) => `nav-link settings-link ${isActive ? 'active' : ''}`}>
        <span aria-hidden="true">⚙</span>Settings
      </NavLink>
      <div className="mobile-more">
        <button
          type="button"
          className={`nav-link mobile-more-trigger ${moreActive ? 'active' : ''}`}
          aria-expanded={moreOpen}
          aria-label="More navigation options"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <span aria-hidden="true">•••</span>More
        </button>
        {moreOpen && (
          <nav className="mobile-more-menu" aria-label="More navigation">
            {navigation.slice(4).map(([label, to, icon]) => (
              <NavLink key={to} to={to} onClick={closeMore} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span aria-hidden="true">{icon}</span>{label}
              </NavLink>
            ))}
            <NavLink to="/settings" onClick={closeMore} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span aria-hidden="true">⚙</span>Settings
            </NavLink>
          </nav>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
