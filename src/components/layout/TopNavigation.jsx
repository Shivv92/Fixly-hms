import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'
import { useAppSettings } from '../../context/useAppSettings.js'

function TopNavigation() {
  const [search, setSearch] = useState('')
  const [openPanel, setOpenPanel] = useState(null)
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { settings } = useAppSettings()
  const adminInitial = settings.adminName.trim().charAt(0).toUpperCase() || 'A'
  const [profileError, setProfileError] = useState('')

  const togglePanel = (panel) => setOpenPanel((current) => current === panel ? null : panel)
  const submitSearch = (event) => {
    event.preventDefault()
    const term = search.trim()
    if (term) navigate(`/patients?search=${encodeURIComponent(term)}`)
  }
  const handleSignOut = async () => {
    try {
      await signOut()
      setOpenPanel(null)
    } catch (signOutError) {
      console.error('Unable to sign out of the hospital workspace.', signOutError)
      setProfileError('Sign out failed. Please try again.')
    }
  }

  return (
    <header className="top-navigation">
      <Link to="/dashboard" className="mobile-brand" aria-label={`${settings.hospitalName} home`}>
        <span className="mobile-brand-icon">{settings.hospitalLogo ? <img src={settings.hospitalLogo} alt="" /> : '+'}</span>
        <strong>{settings.hospitalName}</strong>
      </Link>
      <form className="top-search" role="search" onSubmit={submitSearch}>
        <span aria-hidden="true">⌕</span>
        <input aria-label="Search patients by name or ID" placeholder="Search patients..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <button className="search-submit" type="submit" aria-label="Search patients" disabled={!search.trim()}>→</button>
      </form>
      <div className="top-actions">
        <div className="top-popover-anchor">
          <button className="help-button" type="button" aria-label="Help" aria-expanded={openPanel === 'help'} onClick={() => togglePanel('help')}>?</button>
          {openPanel === 'help' && <div className="top-popover"><strong>Quick help</strong><p>Use the sidebar to switch sections. Search patients by name or ID from here.</p><Link to="/appointments" onClick={() => setOpenPanel(null)}>Open appointments →</Link></div>}
        </div>
        <div className="top-popover-anchor">
          <button className="icon-button" type="button" aria-label="Notifications" aria-expanded={openPanel === 'notifications'} onClick={() => togglePanel('notifications')}>♧<span className="notification-dot" /></button>
          {openPanel === 'notifications' && <div className="top-popover"><strong>Notifications</strong><p>Review upcoming visits and appointment updates.</p><Link to="/appointments" onClick={() => setOpenPanel(null)}>View appointments →</Link></div>}
        </div>
        <div className="top-popover-anchor">
          <button className="profile-button" type="button" aria-label={`${settings.adminName} profile`} aria-expanded={openPanel === 'profile'} onClick={() => togglePanel('profile')}><span className="avatar">{adminInitial}</span><span className="profile-copy"><strong>{settings.adminName}</strong><small>Administrator</small></span><span className="chevron">⌄</span></button>
          {openPanel === 'profile' && <div className="top-popover profile-popover"><strong>{settings.adminName}</strong><p>{user?.email}</p><Link to="/settings" onClick={() => setOpenPanel(null)}>Settings →</Link>{profileError && <p className="settings-message error" role="alert">{profileError}</p>}<button type="button" className="profile-sign-out" onClick={handleSignOut}>Sign out</button></div>}
        </div>
      </div>
    </header>
  )
}

export default TopNavigation
