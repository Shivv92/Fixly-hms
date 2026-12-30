import { useEffect, useState } from 'react'
import { loadSettings, settingsStorageKey } from '../data/settings.js'
import { saveWorkspaceDocument } from '../data/recordStorage.js'
import { AppSettingsContext } from './appSettings.js'

export function AppSettingsProvider({ children }) {
  const [initialState] = useState(loadSettings)
  const [settings, setSettings] = useState(initialState.settings)
  const [error, setError] = useState(initialState.error)

  useEffect(() => {
    document.title = `${settings.hospitalName || 'Fixly Hospital'} | Hospital Management`
    const icon = document.querySelector('link[rel="icon"]')
    if (icon) {
      icon.href = settings.hospitalLogo || `${import.meta.env.BASE_URL}favicon.svg`
      icon.type = settings.hospitalLogo ? 'image/png' : 'image/svg+xml'
    }
  }, [settings.hospitalName, settings.hospitalLogo])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== settingsStorageKey) return
      const nextState = loadSettings()
      setSettings(nextState.settings)
      setError(nextState.error)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const saveSettings = async (nextSettings) => {
    await saveWorkspaceDocument('settings', nextSettings)
    setSettings(nextSettings)
    setError('')
  }

  return (
    <AppSettingsContext.Provider value={{ settings, saveSettings, error }}>
      {children}
    </AppSettingsContext.Provider>
  )
}
