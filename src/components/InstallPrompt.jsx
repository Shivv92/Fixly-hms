import { useEffect, useState } from 'react'
import '../styles/install-prompt.css'

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

function InstallPrompt() {
  const [installed, setInstalled] = useState(isStandalone)
  const [open, setOpen] = useState(!isStandalone())
  const [installEvent, setInstallEvent] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault()
      setInstallEvent(event)
      setOpen(true)
    }
    const handleAppInstalled = () => {
      setInstalled(true)
      setOpen(false)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const install = async () => {
    if (!installEvent) return

    try {
      const promptEvent = installEvent
      setInstallEvent(null)
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      if (choice.outcome === 'accepted') setOpen(false)
    } catch (installError) {
      console.error('Unable to start the Fixly HMS installation prompt.', installError)
      setError('The browser could not open its install prompt. Use the browser menu to install this app.')
    }
  }

  if (installed || !open) return null

  return <div className="install-prompt-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) setOpen(false)
  }}>
    <section className="install-prompt" role="dialog" aria-modal="true" aria-labelledby="install-prompt-title">
      <button className="install-prompt-close" type="button" aria-label="Close install instructions" onClick={() => setOpen(false)}>×</button>
      <div className="install-prompt-mark" aria-hidden="true">+</div>
      <p className="install-prompt-eyebrow">USE FIXLY HMS LIKE AN APP</p>
      <h2 id="install-prompt-title">Install Fixly HMS</h2>
      <p className="install-prompt-copy">Add Fixly HMS to this device's home screen or desktop for an app-style window and quicker access.</p>
      {installEvent
        ? <p className="install-prompt-steps">Choose Install to open your browser's confirmation.</p>
        : <div className="install-prompt-steps">
          <p>To install manually:</p>
          <ul>
            <li>Desktop or Android: open the browser menu and choose <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</li>
            <li>iPhone or iPad: in Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</li>
          </ul>
        </div>}
      {error && <p className="install-prompt-error" role="alert">{error}</p>}
      <p className="install-prompt-data-note">Records stay in this browser profile on this device. Installing does not create a separate account or sync data.</p>
      <div className="install-prompt-actions">
        {installEvent && <button className="primary-button" type="button" onClick={install}>Install app</button>}
        <button className="secondary-button" type="button" onClick={() => setOpen(false)}>Maybe later</button>
      </div>
    </section>
  </div>
}

export default InstallPrompt
