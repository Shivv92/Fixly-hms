import { useEffect, useState } from 'react'
import { defaultSettings, isHospitalLogoValid, loadSettings, settingsStorageKey } from '../data/settings.js'
import { useAppSettings } from '../context/useAppSettings.js'
import { appDataResetKey } from '../data/recordStorage.js'
import '../styles/settings.css'

const maxLogoFileSize = 2 * 1024 * 1024
const supportedLogoTypes = ['image/png', 'image/jpeg', 'image/webp']

function convertLogoToPng(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error || new Error('The image file could not be read.'))
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The image file could not be read as a data URL.'))
        return
      }

      const image = new Image()
      image.onerror = () => reject(new Error('The selected file is not a valid image.'))
      image.onload = () => {
        if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 16_000_000) {
          reject(new Error('Choose an image smaller than 16 megapixels.'))
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('Image processing is unavailable in this browser.'))
          return
        }
        const scale = Math.min(256 / image.naturalWidth, 256 / image.naturalHeight)
        const width = image.naturalWidth * scale
        const height = image.naturalHeight * scale
        context.drawImage(image, (256 - width) / 2, (256 - height) / 2, width, height)
        const logo = canvas.toDataURL('image/png')
        if (!isHospitalLogoValid(logo)) {
          reject(new Error('The optimized logo is too large to store in this browser.'))
          return
        }
        resolve(logo)
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

const storageKeys = [
  'fixly-hms-patients',
  'fixly-hms-doctors',
  'fixly-hms-appointments',
  'fixly-hms-beds',
  'fixly-hms-invoices',
  'fixly-hms-settings',
]

const clearDataConfirmation = 'Permanently delete all Fixly HMS records and settings stored in this browser? This cannot be undone. Download a backup first if you need to keep anything. This only clears this browser on this device.'

function SettingsPage() {
  const { settings, saveSettings, error: settingsError } = useAppSettings()
  const [form, setForm] = useState(settings)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [logoProcessing, setLogoProcessing] = useState(false)

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== settingsStorageKey) return
      setForm(loadSettings().settings)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setMessage('')
    setError('')
  }

  const uploadLogo = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!supportedLogoTypes.includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP logo image.')
      setMessage('')
      return
    }
    if (file.size > maxLogoFileSize) {
      setError('The logo file must be 2 MB or smaller.')
      setMessage('')
      return
    }

    setLogoProcessing(true)
    setError('')
    setMessage('')
    try {
      const hospitalLogo = await convertLogoToPng(file)
      setForm((current) => ({ ...current, hospitalLogo }))
    } catch (logoError) {
      console.error('Unable to prepare the hospital logo.', logoError)
      setError(logoError.message || 'The selected logo could not be prepared.')
    } finally {
      setLogoProcessing(false)
    }
  }

  const removeLogo = () => {
    setForm((current) => ({ ...current, hospitalLogo: '' }))
    setError('')
    setMessage('')
  }

  const brandingChanged = form.hospitalName.trim() !== settings.hospitalName || form.hospitalLogo !== settings.hospitalLogo
  const saveBranding = () => {
    if (logoProcessing) {
      setError('Wait for the logo to finish processing before saving.')
      return
    }
    if (!form.hospitalName.trim()) {
      setError('Enter a hospital name before saving branding.')
      return
    }
    if (!isHospitalLogoValid(form.hospitalLogo)) {
      setError('Upload a valid PNG, JPEG, or WebP hospital logo.')
      return
    }
    try {
      saveSettings({
        ...settings,
        hospitalName: form.hospitalName.trim(),
        hospitalLogo: form.hospitalLogo,
      })
      setMessage('Branding saved. The app and new invoice PDFs will use these details.')
      setError('')
    } catch (saveError) {
      console.error('Unable to save hospital branding.', saveError)
      setError('Branding could not be saved in this browser. Check available storage and try again.')
    }
  }

  const save = (event) => {
    event.preventDefault()
    if (logoProcessing) {
      setError('Wait for the logo to finish processing before saving.')
      return
    }
    const taxRate = Number(form.defaultTaxRate)
    if (!form.hospitalName.trim() || !form.adminName.trim()) {
      setError('Enter both a hospital name and an administrator name.')
      return
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      setError('Default tax rate must be between 0% and 100%.')
      return
    }
    if (!isHospitalLogoValid(form.hospitalLogo)) {
      setError('Upload a valid PNG, JPEG, or WebP hospital logo.')
      return
    }
    try {
      saveSettings({
        ...form,
        hospitalName: form.hospitalName.trim(),
        adminName: form.adminName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        defaultTaxRate: String(taxRate),
        invoiceFooter: form.invoiceFooter.trim(),
      })
      setMessage('Settings saved on this device.')
      setError('')
    } catch (saveError) {
      console.error('Unable to save application settings.', saveError)
      setError('Settings could not be saved in this browser. Check available storage and try again.')
    }
  }

  const reset = () => {
    try {
      saveSettings(defaultSettings)
      setForm(defaultSettings)
      setMessage('Settings restored to their defaults.')
      setError('')
    } catch (saveError) {
      console.error('Unable to reset application settings.', saveError)
      setError('Settings could not be reset in this browser. Check available storage and try again.')
    }
  }

  const clearAllData = () => {
    if (!window.confirm(clearDataConfirmation)) return

    let snapshot
    try {
      snapshot = storageKeys.map((key) => [key, window.localStorage.getItem(key)])
    } catch (storageError) {
      console.error('Unable to inspect application data before clearing it.', storageError)
      setError('Browser storage could not be read, so no data was cleared.')
      setMessage('')
      return
    }

    try {
      window.localStorage.setItem(appDataResetKey, String(Date.now()))
      storageKeys.forEach((key) => window.localStorage.removeItem(key))
      window.localStorage.removeItem(appDataResetKey)
      window.location.reload()
    } catch (clearError) {
      console.error('Unable to clear all application data.', clearError)
      let restoreFailed = false
      snapshot.forEach(([key, value]) => {
        try {
          if (value === null) window.localStorage.removeItem(key)
          else window.localStorage.setItem(key, value)
        } catch (restoreError) {
          restoreFailed = true
          console.error(`Unable to restore ${key} after a failed data clear.`, restoreError)
        }
      })
      try {
        window.localStorage.removeItem(appDataResetKey)
      } catch (markerError) {
        restoreFailed = true
        console.error('Unable to remove the data-clear signal after a failed reset.', markerError)
      }
      setError(restoreFailed
        ? 'Data clearing was incomplete and the browser could not restore all records. Check or restore your downloaded backup.'
        : 'Data could not be cleared. Existing records were restored where possible.')
      setMessage('')
    }
  }

  const exportData = () => {
    try {
      const records = Object.fromEntries(storageKeys.map((key) => {
        const stored = window.localStorage.getItem(key)
        return [key, stored === null ? null : JSON.parse(stored)]
      }))
      const backup = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), records }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(backup)
      const link = document.createElement('a')
      link.href = url
      link.download = `fixly-hms-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('A backup of the saved records was downloaded.')
      setError('')
    } catch (exportError) {
      console.error('Unable to export application data.', exportError)
      setError('The backup could not be created. Check browser storage and try again.')
    }
  }

  return <section className="settings-page">
    <div className="page-heading">
      <div><p className="eyebrow">APPLICATION PREFERENCES</p><h1>Settings</h1><p>Set your hospital details and invoice defaults for this device.</p></div>
      <button className="secondary-button settings-reset" type="button" onClick={reset}>Restore defaults</button>
    </div>
    {settingsError && <div className="settings-message error" role="alert">{settingsError}</div>}
    {error && <div className="settings-message error" role="alert">{error}</div>}
    {message && !error && <div className="settings-message" role="status">{message}</div>}
    <form className="settings-form" onSubmit={save}>
      <article className="panel settings-card">
        <div className="settings-card-heading"><span className="settings-icon">⌂</span><div><h2>Hospital profile</h2><p>These details appear on invoices.</p></div></div>
        <div className="settings-fields">
          <label>Hospital / app name<input name="hospitalName" value={form.hospitalName} onChange={update} maxLength="80" required /></label>
          <label>Contact phone<input name="phone" type="tel" value={form.phone} onChange={update} maxLength="40" placeholder="Optional" /></label>
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} maxLength="120" placeholder="Optional" /></label>
          <label className="settings-wide">Address<textarea name="address" value={form.address} onChange={update} rows="3" maxLength="240" placeholder="Optional hospital address" /></label>
          <div className="settings-logo-field settings-wide">
            <label htmlFor="hospital-logo">Hospital logo / app icon</label>
            <div className="settings-logo-controls">
              <div className="settings-logo-preview">
                {form.hospitalLogo
                  ? <img src={form.hospitalLogo} alt={`${form.hospitalName || 'Hospital'} app icon preview`} />
                  : <span aria-hidden="true">+</span>}
              </div>
              <div className="settings-logo-actions">
                <input id="hospital-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadLogo} disabled={logoProcessing} />
                {form.hospitalLogo && <button className="secondary-button" type="button" onClick={removeLogo}>Remove logo</button>}
                <button className="secondary-button" type="button" onClick={saveBranding} disabled={!brandingChanged || logoProcessing}>Save branding</button>
              </div>
            </div>
            <p className="settings-logo-note">Choose Save branding to apply the name and logo to the app, browser tab, and new invoice PDFs on this device. The installed home-screen icon and label are controlled by the shared browser manifest and cannot be customized per device here. App updates are checked automatically; saved records remain on this device.</p>
          </div>
        </div>
      </article>
      <article className="panel settings-card">
        <div className="settings-card-heading"><span className="settings-icon">◉</span><div><h2>Administrator</h2><p>Personalize the dashboard greeting and profile menu.</p></div></div>
        <div className="settings-fields">
          <label>Display name<input name="adminName" value={form.adminName} onChange={update} maxLength="60" required /></label>
        </div>
      </article>
      <article className="panel settings-card">
        <div className="settings-card-heading"><span className="settings-icon">₹</span><div><h2>Billing defaults</h2><p>New invoices use this tax rate; you can adjust it per invoice.</p></div></div>
        <div className="settings-fields">
          <label>Default tax rate (%)<input name="defaultTaxRate" type="number" min="0" max="100" step="0.01" value={form.defaultTaxRate} onChange={update} required /></label>
          <label>Invoice footer<textarea name="invoiceFooter" value={form.invoiceFooter} onChange={update} rows="2" maxLength="240" placeholder="Optional payment or contact instructions" /></label>
          <p className="settings-fixed-currency">Invoice currency is fixed to Indian rupees (INR).</p>
        </div>
      </article>
      <article className="panel settings-card settings-data-card">
        <div className="settings-card-heading"><span className="settings-icon">⇩</span><div><h2>Your data</h2><p>Records stay in this browser and are not sent to a server.</p></div></div>
        <p className="settings-data-note">The backup includes saved patient and billing information. Keep the downloaded file private.</p>
        <button className="secondary-button" type="button" onClick={exportData}>Download data backup</button>
      </article>
      <article className="panel settings-card settings-clear-card">
        <div className="settings-card-heading"><span className="settings-icon settings-danger-icon">!</span><div><h2>Start a new HMS</h2><p>Remove the records and preferences saved by Fixly HMS in this browser.</p></div></div>
        <p className="settings-data-note">This permanently deletes patients, doctors, appointments, beds, invoices, and hospital settings from this browser on this device. It does not delete data on other devices or downloaded backups.</p>
        <button className="danger-button" type="button" onClick={clearAllData}>Clear all local data</button>
      </article>
      <div className="settings-actions"><span>Changes are stored locally on this device.</span><button className="primary-button" type="submit" disabled={logoProcessing}>Save settings</button></div>
    </form>
  </section>
}

export default SettingsPage
