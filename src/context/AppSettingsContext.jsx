import { useState } from 'react'
import { loadSettings, settingsStorageKey } from '../data/settings.js'
import { AppSettingsContext } from './appSettings.js'

export function AppSettingsProvider({ children }) {
  const [initialState] = useState(loadSettings)
  const [settings, setSettings] = useState(initialState.settings)
  const [error, setError] = useState(initialState.error)

  const saveSettings = (nextSettings) => {
    window.localStorage.setItem(settingsStorageKey, JSON.stringify(nextSettings))
    setSettings(nextSettings)
    setError('')
  }

  return (
    <AppSettingsContext.Provider value={{ settings, saveSettings, error }}>
      {children}
    </AppSettingsContext.Provider>
  )
}
