import { useContext } from 'react'
import { AppSettingsContext } from './appSettings.js'

export function useAppSettings() {
  const context = useContext(AppSettingsContext)
  if (!context) throw new Error('useAppSettings must be used within AppSettingsProvider.')
  return context
}
