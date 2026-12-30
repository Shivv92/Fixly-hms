import { useEffect, useState } from 'react'
import { defaultSettings, isHospitalLogoValid, loadSettings, settingsStorageKey } from '../data/settings.js'
import { useAppSettings } from '../context/useAppSettings.js'
import { appDataResetKey, clearHospitalDocuments } from '../data/recordStorage.js'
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

const clearDataConfirmation = 'Permanently delete all records and settings for this hospital from Supabase? This affects every signed-in device for this hospital and cannot be undone. Download a backup first.'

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
  const saveBranding = async () => {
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
      await saveSettings({
        ...settings,
        hospitalName: form.hospitalName.trim(),
        hospitalLogo: form.hospitalLogo,
      })
      setMessage('Branding saved. The app and new invoice PDFs will use these details.')
      setError('')
    } catch (saveError) {
      console.error('Unable to save hospital branding.', saveError)
      setError('Branding could not be saved to Supabase. Check your connection and try again.')
    }
  }

  const save = async (event) => {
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
      await saveSettings({
        ...form,
        hospitalName: form.hospitalName.trim(),
        adminName: form.adminName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        defaultTaxRate: String(taxRate),
        invoiceFooter: form.invoiceFooter.trim(),
      })
      setMessage('Settings saved to this hospital workspace.')
      setError('')
    } catch (saveError) {
      console.error('Unable to save application settings.', saveError)
      setError('Settings could not be saved to Supabase. Check your connection and try again.')
    }
  }

  const reset = async () => {
    try {
      await saveSettings(defaultSettings)
      setForm(defaultSettings)
      setMessage('Settings restored to their defaults.')
      setError('')
    } catch (saveError) {
      console.error('Unable to reset application settings.', saveError)
      setError('Settings could not be reset in Supabase. Check your connection and try again.')
    }
  }

  const clearAllData = async () => {
    if (!window.confirm(clearDataConfirmation)) return

    try {
      await clearHospitalDocuments()
      window.localStorage.setItem(appDataResetKey, String(Date.now()))
      storageKeys.forEach((key) => window.localStorage.removeItem(key))
      window.localStorage.removeItem(appDataResetKey)
      window.location.reload()
    } catch (clearError) {
      console.error('Unable to clear all application data.', clearError)
      setError('Hospital data could not be cleared from Supabase. Existing records were not intentionally changed.')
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
      <div><p className="eyebrow">APPLICATION PREFERENCES</p><h1>Settings</h1><p>Manage hospital details and invoice defaults for this workspace.</p></div>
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
            <p className="settings-logo-note">Choose Save branding to apply the name and logo in this workspace, browser tabs, and new invoice PDFs. The installed home-screen icon and label are controlled by the shared browser manifest and cannot be customized per hospital here.</p>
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
        <div className="settings-card-heading"><span className="settings-icon">⇩</span><div><h2>Your data</h2><p>Records sync to this hospital’s private Supabase workspace.</p></div></div>
        <p className="settings-data-note">The backup includes saved patient and billing information. Keep the downloaded file private.</p>
        <button className="secondary-button" type="button" onClick={exportData}>Download data backup</button>
      </article>
      <article className="panel settings-card settings-clear-card">
        <div className="settings-card-heading"><span className="settings-icon settings-danger-icon">!</span><div><h2>Start a new HMS</h2><p>Remove this hospital’s saved records from the cloud.</p></div></div>
        <p className="settings-data-note">This permanently deletes patients, doctors, appointments, beds, invoices, and hospital settings for every device signed into this hospital. It does not delete downloaded backups.</p>
        <button className="danger-button" type="button" onClick={clearAllData}>Clear all hospital data</button>
      </article>
      <div className="settings-actions"><span>Changes are synced to this hospital workspace.</span><button className="primary-button" type="submit" disabled={logoProcessing}>Save settings</button></div>
    </form>
  </section>
}

export default SettingsPage
