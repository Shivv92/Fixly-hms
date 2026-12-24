import { useState } from 'react'
import { defaultSettings } from '../data/settings.js'
import { useAppSettings } from '../context/useAppSettings.js'
import '../styles/settings.css'

const storageKeys = [
  'fixly-hms-patients',
  'fixly-hms-doctors',
  'fixly-hms-appointments',
  'fixly-hms-beds',
  'fixly-hms-invoices',
  'fixly-hms-settings',
]

function SettingsPage() {
  const { settings, saveSettings, error: settingsError } = useAppSettings()
  const [form, setForm] = useState(settings)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setMessage('')
    setError('')
  }

  const save = (event) => {
    event.preventDefault()
    const taxRate = Number(form.defaultTaxRate)
    if (!form.hospitalName.trim() || !form.adminName.trim()) {
      setError('Enter both a hospital name and an administrator name.')
      return
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      setError('Default tax rate must be between 0% and 100%.')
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
          <label>Hospital name<input name="hospitalName" value={form.hospitalName} onChange={update} maxLength="80" required /></label>
          <label>Contact phone<input name="phone" type="tel" value={form.phone} onChange={update} maxLength="40" placeholder="Optional" /></label>
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} maxLength="120" placeholder="Optional" /></label>
          <label className="settings-wide">Address<textarea name="address" value={form.address} onChange={update} rows="3" maxLength="240" placeholder="Optional hospital address" /></label>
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
      <div className="settings-actions"><span>Changes are stored locally on this device.</span><button className="primary-button" type="submit">Save settings</button></div>
    </form>
  </section>
}

export default SettingsPage
