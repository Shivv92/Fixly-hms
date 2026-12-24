import { useMemo, useState } from 'react'
import { bedStorageKey, loadBeds, summarizeBeds } from '../data/bedStorage.js'
import '../styles/beds.css'

const patientStorageKey = 'fixly-hms-patients'
const demoPatients = [
  { id: 'FH-10982', name: 'Olivia Mitchell' },
  { id: 'FH-10981', name: 'Ethan Williams' },
  { id: 'FH-10980', name: 'Sophia Johnson' },
  { id: 'FH-10979', name: 'Liam Anderson' },
  { id: 'FH-10978', name: 'Emma Thompson' },
]
const statuses = ['Available', 'Occupied', 'Maintenance']

function loadPatients() {
  try {
    const stored = window.localStorage.getItem(patientStorageKey)
    if (stored === null) return { patients: demoPatients, error: '' }
    const patients = JSON.parse(stored)
    if (!Array.isArray(patients)) throw new Error('Stored patients are not a list.')
    return { patients, error: '' }
  } catch (error) {
    console.error('Unable to read patients for bed assignment.', error)
    return { patients: demoPatients, error: 'Patient records could not be read. Browser storage may need attention.' }
  }
}

function blankBed(bedId = '') {
  return { bedId, ward: 'General Ward', room: '', type: 'Standard', status: 'Available', patientId: '' }
}

function BedsPage() {
  const [initialBedState] = useState(() => loadBeds())
  const [initialPatientState] = useState(() => loadPatients())
  const [beds, setBeds] = useState(initialBedState.beds)
  const [patients] = useState(initialPatientState.patients)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [wardFilter, setWardFilter] = useState('All wards')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(blankBed())
  const [error, setError] = useState(initialBedState.error || initialPatientState.error)
  const [feedback, setFeedback] = useState('')
  const summary = summarizeBeds(beds)
  const operationalCapacity = summary.total - summary.maintenance
  const occupiedPercent = operationalCapacity ? Math.round(summary.occupied / operationalCapacity * 100) : 0
  const wards = [...new Set(beds.map((bed) => bed.ward).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const filteredBeds = useMemo(() => beds
    .filter((bed) => `${bed.bedId} ${bed.ward} ${bed.room} ${bed.type} ${bed.patientName || ''} ${bed.patientId || ''}`.toLowerCase().includes(query.toLowerCase()))
    .filter((bed) => statusFilter === 'All' || bed.status === statusFilter)
    .filter((bed) => wardFilter === 'All wards' || bed.ward === wardFilter)
    .sort((a, b) => a.bedId.localeCompare(b.bedId, undefined, { numeric: true })), [beds, query, statusFilter, wardFilter])

  const persistBeds = (nextBeds) => {
    try {
      window.localStorage.setItem(bedStorageKey, JSON.stringify(nextBeds))
      setBeds(nextBeds)
      setError('')
      return true
    } catch (storageError) {
      console.error('Unable to save bed records to local storage.', storageError)
      setError('Could not save bed changes in this browser. Check available storage and try again.')
      return false
    }
  }

  const nextBedId = () => {
    const largestId = beds.reduce((largest, bed) => {
      const match = bed.bedId.match(/^BED-(\d+)$/i)
      return match ? Math.max(largest, Number(match[1])) : largest
    }, 100)
    return `BED-${String(largestId + 1).padStart(3, '0')}`
  }

  const openAdd = () => {
    setError('')
    setFeedback('')
    setEditingId('')
    setForm(blankBed(nextBedId()))
    setDialogOpen(true)
  }

  const openEdit = (bed) => {
    setError('')
    setFeedback('')
    setEditingId(bed.bedId)
    setForm({ ...bed, patientId: bed.patientId || '' })
    setDialogOpen(true)
  }

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'status' && value !== 'Occupied' ? { patientId: '' } : {}),
    }))
  }

  const saveBed = (event) => {
    event.preventDefault()
    const bedId = form.bedId.trim().toUpperCase()
    if (!bedId || !form.ward.trim() || !form.room.trim()) {
      setError('Enter a bed ID, ward, and room number.')
      return
    }
    const duplicate = beds.some((bed) => bed.bedId.toLowerCase() === bedId.toLowerCase() && bed.bedId !== editingId)
    if (duplicate) {
      setError('That bed ID is already in use.')
      return
    }
    const patient = form.status === 'Occupied' ? patients.find((item) => item.id === form.patientId) : null
    if (form.status === 'Occupied' && !patient) {
      setError('Select the patient assigned to this occupied bed.')
      return
    }
    if (patient && beds.some((bed) => bed.status === 'Occupied' && bed.patientId === patient.id && bed.bedId !== editingId)) {
      setError(`${patient.name} is already assigned to another occupied bed.`)
      return
    }
    const record = {
      bedId,
      ward: form.ward.trim(),
      room: form.room.trim(),
      type: form.type,
      status: form.status,
      patientId: patient?.id || '',
      patientName: patient?.name || '',
      updatedAt: new Date().toISOString(),
    }
    const nextBeds = editingId
      ? beds.map((bed) => bed.bedId === editingId ? record : bed)
      : [record, ...beds]
    if (persistBeds(nextBeds)) {
      setDialogOpen(false)
      setFeedback(`${record.bedId} ${editingId ? 'updated' : 'added'}.`)
    }
  }

  const removeBed = (bed) => {
    if (bed.status === 'Occupied') {
      setError('Move or discharge the assigned patient before removing this bed.')
      return
    }
    if (!window.confirm(`Remove bed ${bed.bedId} from the inventory?`)) return
    const nextBeds = beds.filter((item) => item.bedId !== bed.bedId)
    if (persistBeds(nextBeds)) setFeedback(`${bed.bedId} removed from the inventory.`)
  }

  return <section className="beds-page">
    <div className="page-heading">
      <div><p className="eyebrow">BED MANAGEMENT</p><h1>Beds & wards</h1><p>Track capacity, availability, patient assignments, and beds under maintenance.</p></div>
      <button className="primary-button" onClick={openAdd}>+ Add bed</button>
    </div>
    <div className="beds-local-note"><strong>Stored on this PC:</strong> Bed and assignment records stay in this browser. They do not sync to a server or other devices.</div>
    {error && !dialogOpen && <div className="beds-message error" role="alert">{error}</div>}
    {feedback && !error && <div className="beds-message" role="status">{feedback}</div>}
    <div className="bed-summary-grid">
      <article className="panel bed-summary-card"><span>Total capacity</span><strong>{summary.total}</strong><small>Registered beds</small></article>
      <article className="panel bed-summary-card available"><span>Available</span><strong>{summary.available}</strong><small>Ready for assignment</small></article>
      <article className="panel bed-summary-card occupied"><span>Occupied</span><strong>{summary.occupied}</strong><small>Assigned to patients</small></article>
      <article className="panel bed-summary-card maintenance"><span>Maintenance</span><strong>{summary.maintenance}</strong><small>Not available for use</small></article>
    </div>
    <article className="panel bed-capacity-panel">
      <div className="bed-capacity-heading"><div><h2>Hospital occupancy</h2><p>{summary.occupied} of {operationalCapacity} operational beds currently assigned</p></div><strong>{occupiedPercent}%</strong></div>
      <div className="bed-capacity-track" role="progressbar" aria-label="Bed occupancy" aria-valuenow={occupiedPercent} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${occupiedPercent}%` }} /></div>
      <div className="bed-capacity-legend"><span><i className="available-dot" />Available {summary.available}</span><span><i className="occupied-dot" />Occupied {summary.occupied}</span><span><i className="maintenance-dot" />Maintenance {summary.maintenance}</span></div>
    </article>
    <article className="panel bed-directory">
      <div className="directory-toolbar bed-toolbar">
        <div className="directory-count"><strong>Bed inventory</strong><span>{filteredBeds.length} of {beds.length} beds</span></div>
        <div className="bed-filters">
          <label className="directory-search"><span>⌕</span><input aria-label="Search beds" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search bed, ward, or patient..." /></label>
          <select aria-label="Filter beds by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
          <select aria-label="Filter beds by ward" value={wardFilter} onChange={(event) => setWardFilter(event.target.value)}><option>All wards</option>{wards.map((ward) => <option key={ward}>{ward}</option>)}</select>
        </div>
      </div>
      <div className="table-wrap">
        <table className="beds-table">
          <thead><tr><th>Bed</th><th>Ward / room</th><th>Bed type</th><th>Assigned patient</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filteredBeds.map((bed) => <tr key={bed.bedId}>
            <td><strong>{bed.bedId}</strong></td>
            <td><span className="bed-ward">{bed.ward}</span><small>Room {bed.room}</small></td>
            <td>{bed.type}</td>
            <td>{bed.status === 'Occupied' ? <div className="bed-patient"><strong>{bed.patientName}</strong><small>{bed.patientId}</small></div> : <span className="bed-unassigned">—</span>}</td>
            <td><span className={`bed-status ${bed.status.toLowerCase()}`}><i />{bed.status}</span></td>
            <td><div className="row-actions"><button onClick={() => openEdit(bed)}>Edit</button><button className="delete-action" onClick={() => removeBed(bed)}>Remove</button></div></td>
          </tr>)}</tbody>
        </table>
      </div>
      {filteredBeds.length === 0 && <div className="beds-empty">{beds.length ? 'No beds match these filters.' : 'No beds registered. Use “Add bed” to start tracking capacity.'}</div>}
    </article>
    {dialogOpen && <div className="beds-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false) }}>
      <form className="beds-dialog" role="dialog" aria-modal="true" aria-labelledby="bed-form-title" onSubmit={saveBed}>
        <div className="beds-dialog-heading"><div><p className="eyebrow">BED INVENTORY</p><h2 id="bed-form-title">{editingId ? 'Edit bed' : 'Add bed'}</h2><p>Update location, availability, or patient assignment.</p></div><button type="button" className="beds-close" aria-label="Close bed form" onClick={() => setDialogOpen(false)}>×</button></div>
        {error && <div className="beds-message error" role="alert">{error}</div>}
        <div className="beds-form-grid">
          <label>Bed ID<input name="bedId" value={form.bedId} onChange={updateForm} required /></label>
          <label>Ward<input name="ward" value={form.ward} onChange={updateForm} placeholder="e.g. General Ward" required /></label>
          <label>Room number<input name="room" value={form.room} onChange={updateForm} required /></label>
          <label>Bed type<select name="type" value={form.type} onChange={updateForm}><option>Standard</option><option>Critical care</option><option>Pediatric</option><option>Maternity</option><option>Isolation</option></select></label>
          <label>Status<select name="status" value={form.status} onChange={updateForm}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
          {form.status === 'Occupied' && <label className="beds-form-wide">Assigned patient<select name="patientId" value={form.patientId} onChange={updateForm} required><option value="">Select a patient</option>{patients.map((patient) => <option value={patient.id} key={patient.id}>{patient.name} · {patient.id}</option>)}</select></label>}
        </div>
        <div className="beds-dialog-actions"><button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button className="primary-button" type="submit">{editingId ? 'Save changes' : 'Add bed'}</button></div>
      </form>
    </div>}
  </section>
}

export default BedsPage
