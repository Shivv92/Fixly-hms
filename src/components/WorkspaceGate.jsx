import { useAuth } from '../context/useAuth.js'
import '../styles/auth.css'

function downloadLegacyBackup(legacyData) {
  const file = new Blob([JSON.stringify({
    exportedAt: new Date().toISOString(),
    records: legacyData.documents,
    rawStorage: legacyData.rawStorage,
  }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `fixly-hms-browser-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function WorkspaceGate({ children }) {
  const { session, workspace, importLegacyData, startEmptyWorkspace, signOut } = useAuth()
  const loading = workspace.status === 'loading' || workspace.userId !== session?.user.id

  if (loading) {
    return <main className="auth-page"><p className="auth-loading" role="status">Loading your secure hospital workspace…</p></main>
  }

  if (workspace.status === 'error') {
    return <main className="auth-page"><section className="auth-card"><p className="eyebrow">HOSPITAL WORKSPACE</p><h1>Workspace unavailable</h1><div className="auth-message error" role="alert">{workspace.error}</div><p className="auth-note">Apply the Supabase database migration and verify your project’s email authentication settings, then sign in again.</p><button className="secondary-button" type="button" onClick={() => signOut().catch((error) => console.error('Unable to sign out.', error))}>Sign out</button></section></main>
  }

  if (workspace.status === 'migration') {
    const data = workspace.legacyData
    const savedDocuments = workspace.savedDocuments || []
    const collectionsToImport = workspace.collectionsToImport || []
    const cloudCollections = new Set(savedDocuments.map((document) => document.collection))
    const cloudHasData = savedDocuments.length > 0
    const importWillReplaceCloud = collectionsToImport.some((collection) => cloudCollections.has(collection))
    const counts = Object.entries(data.documents)
      .filter(([collection]) => collection !== 'settings' && collectionsToImport.includes(collection))
      .map(([collection, records]) => `${records.length} ${collection}`)
      .join(' · ')

    return <main className="auth-page"><section className="auth-card auth-migration">
      <p className="eyebrow">ONE-TIME DATA SETUP</p>
      <h1>{workspace.hospital.name}</h1>
      {data.error
        ? <div className="auth-message error" role="alert">Existing browser data could not be safely read for import: {data.error}</div>
        : <><p className="auth-description">Some browser data is not synchronized with this hospital’s cloud workspace ({counts || 'hospital preferences'}).</p><div className="auth-message" role="status">Download a backup, import the browser data, or continue with the cloud data. Importing a collection that already exists in the cloud replaces that collection.</div></>}
      {workspace.error && <div className="auth-message error" role="alert">{workspace.error}</div>}
      {workspace.importing && <p className="auth-note" role="status">Importing records securely… Keep this page open.</p>}
      <div className="auth-migration-actions">
        <button className="secondary-button" type="button" disabled={workspace.importing} onClick={() => downloadLegacyBackup(data)}>Download browser backup</button>
        {!data.error && collectionsToImport.length > 0 && <button className="primary-button" type="button" disabled={workspace.importing} onClick={() => {
          const confirmation = importWillReplaceCloud
            ? 'Import the selected browser data? This will replace existing cloud data in the selected collections. Download a backup first if you may need it.'
            : 'Import the unsynchronized browser data into this hospital? Download a backup first if you may need it.'
          if (window.confirm(confirmation)) importLegacyData().catch(() => {})
        }}>Import into this hospital</button>}
        <button className="secondary-button" type="button" disabled={workspace.importing} onClick={() => {
          const confirmation = cloudHasData
            ? 'Continue with the records already saved in this hospital’s cloud workspace? Unsynchronized browser data will be replaced. Download a backup first if you may need it.'
            : 'Start this hospital with empty records? Existing data in this browser will be cleared. Download a backup first if you need it.'
          if (window.confirm(confirmation)) startEmptyWorkspace()
        }}>{cloudHasData ? 'Use cloud data' : 'Start empty'}</button>
      </div>
      <button className="auth-signout" type="button" disabled={workspace.importing} onClick={() => signOut().catch((error) => console.error('Unable to sign out.', error))}>Sign out</button>
    </section></main>
  }

  return children
}

export default WorkspaceGate
