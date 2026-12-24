export const settingsStorageKey = 'fixly-hms-settings'

export const defaultSettings = {
  hospitalName: 'Fixly Hospital',
  hospitalLogo: '',
  adminName: 'Shivv',
  phone: '',
  email: '',
  address: '',
  defaultTaxRate: '0',
  invoiceFooter: '',
}

export function isHospitalLogoValid(value) {
  return value === ''
    || (typeof value === 'string'
      && value.length <= 600_000
      && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))
}

export function loadSettings() {
  try {
    const stored = window.localStorage.getItem(settingsStorageKey)
    if (stored === null) return { settings: defaultSettings, error: '' }
    const value = JSON.parse(stored)
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Saved settings are not an object.')
    }
    const settings = { ...defaultSettings, ...value }
    Object.keys(defaultSettings).forEach((key) => {
      if (typeof settings[key] !== 'string') settings[key] = defaultSettings[key]
    })
    let error = ''
    if (!isHospitalLogoValid(settings.hospitalLogo)) {
      settings.hospitalLogo = ''
      error = 'The saved hospital logo was invalid and has been removed.'
    }
    const taxRate = Number(settings.defaultTaxRate)
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      settings.defaultTaxRate = defaultSettings.defaultTaxRate
      error = [error, 'The saved default tax rate was invalid and has been reset to 0%.'].filter(Boolean).join(' ')
    }
    return { settings, error }
  } catch (error) {
    console.error('Unable to read application settings from local storage.', error)
    return { settings: defaultSettings, error: 'Saved settings could not be read. Saving valid settings will replace the damaged preferences.' }
  }
}
