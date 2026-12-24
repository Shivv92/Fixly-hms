import { useMemo, useState } from 'react'
import { demoDoctors } from '../data/demoRecords.js'
import { isDoctorRecord, nextRecordId, readRecordArray, writeRecordArray } from '../data/recordStorage.js'
import '../styles/doctors.css'
import { formatRupees } from '../utils/currency.js'

const key = 'fixly-hms-doctors'
const empty = { id: '', name: '', specialization: '', department: '', phone: '', email: '', days: '', fees: '', availability: 'Available' }
const initials = (name) => name.replace('Dr. ', '').split(' ').map((part) => part[0]).slice(0, 2).join('')
const statusClass = (availability) => availability.toLowerCase().replace(' ', '-')

function loadDoctors() {
  const result = readRecordArray(key, demoDoctors, isDoctorRecord)
  return {
    doctors: result.records.map((doctor) => ({
      ...doctor,
      feeCurrency: 'INR',
      feeReviewRequired: doctor.feeReviewRequired || doctor.feeCurrency !== 'INR',
    })),
    error: result.error,
  }
}

function DoctorsPage() {
  const [initialState] = useState(() => loadDoctors())
  const [doctors, setDoctors] = useState(initialState.doctors)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState(initialState.error)
  const [feedback, setFeedback] = useState('')
  const legacyFeeCount = doctors.filter((doctor) => doctor.feeReviewRequired).length
  const matches = useMemo(() => doctors.filter((doctor) => `${doctor.name} ${doctor.id} ${doctor.department} ${doctor.specialization}`.toLowerCase().includes(query.toLowerCase())), [doctors, query])
  const persist = (next) => {
    if (initialState.error) { setError(initialState.error); return false }
    try {
      writeRecordArray(key, next)
      setDoctors(next)
      setError('')
      setFeedback('Doctor profile saved.')
      return true
    } catch (storageError) {
      console.error('Unable to save doctor records.', storageError)
      setError('Doctor changes could not be saved in this browser. Check available storage and try again.')
      return false
    }
  }
  const add = () => {
    setError('')
    setFeedback('')
    setForm({ ...empty, id: nextRecordId(doctors, 'id', 'DR-', 1001, 4) })
    setModal('form')
  }
  const edit = (doctor) => {
    setError('')
    setFeedback('')
    setForm({ ...doctor, fees: doctor.feeReviewRequired ? '' : doctor.fees })
    setModal('form')
  }
  const save = (event) => {
    event.preventDefault()
    const record = { ...form, id: form.id.trim().toUpperCase(), name: form.name.trim(), fees: String(form.fees).trim(), feeCurrency: 'INR', feeReviewRequired: false }
    const fee = Number(record.fees)
    if (!record.name || !Number.isFinite(fee) || fee < 0 || !Number.isSafeInteger(Math.round(fee * 100)) || Math.abs(fee * 100 - Math.round(fee * 100)) > 1e-7) {
      setError('Enter a doctor name and a non-negative consultation fee with up to two decimal places.')
      return
    }
    const existing = doctors.find((doctor) => doctor.id === form.id)
    if (doctors.some((doctor) => doctor.id.toLowerCase() === record.id.toLowerCase() && doctor !== existing)) {
      setError('That doctor ID is already in use.')
      return
    }
    const next = existing
      ? doctors.map((doctor) => doctor === existing ? record : doctor)
      : [record, ...doctors]
    if (persist(next)) setModal(null)
  }
  const remove = (doctor) => {
    if (!window.confirm(`Delete ${doctor.name}'s profile?`)) return
    persist(doctors.filter((item) => item.id !== doctor.id))
  }
  return <section className="doctors-page"><div className="page-heading"><div><p className="eyebrow">DOCTOR MANAGEMENT</p><h1>Doctors</h1><p>Manage staff profiles and consultation fees in rupees. Sample fees should be replaced with actual rates.</p></div><button className="primary-button" type="button" onClick={add}>+ Add new doctor</button></div>{error && <div className="doctor-fee-notice error" role="alert">{error}</div>}{feedback && !error && <div className="doctor-fee-notice" role="status">{feedback}</div>}{legacyFeeCount > 0 && <div className="doctor-fee-notice error" role="alert">{legacyFeeCount} saved consultation fee(s) need review. Their old values are not converted; edit each profile and enter the correct amount in rupees.</div>}<article className="panel doctor-directory"><div className="directory-toolbar"><div className="directory-count"><strong>All doctors</strong><span>{doctors.length} registered specialists</span></div><label className="directory-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, ID, or department..." /></label></div><div className="table-wrap"><table className="doctors-table"><thead><tr><th>Doctor</th><th>Specialization</th><th>Department</th><th>Availability</th><th>Consultation fee (₹)</th><th>Actions</th></tr></thead><tbody>{matches.map((doctor) => <tr key={doctor.id}><td><div className="patient-cell"><span className="doctor-initials">{initials(doctor.name)}</span><span><strong>{doctor.name}</strong><small>{doctor.id}</small></span></div></td><td>{doctor.specialization}</td><td><span className="department-pill">{doctor.department}</span></td><td><Status availability={doctor.availability} /></td><td><strong className="fee">{doctor.feeReviewRequired ? 'Review INR fee' : formatRupees(doctor.fees)}</strong></td><td><div className="row-actions"><button type="button" onClick={() => setModal({ type: 'view', doctor })}>View</button><button type="button" onClick={() => edit(doctor)}>Edit</button><button type="button" className="delete-action" onClick={() => remove(doctor)}>Delete</button></div></td></tr>)}</tbody></table></div>{matches.length === 0 && <div className="no-results">No doctors match “{query}”.</div>}</article>{modal === 'form' && <DoctorForm form={form} setForm={setForm} error={error} onClose={() => setModal(null)} onSave={save} editing={doctors.some((item) => item.id === form.id)} />}{modal?.type === 'view' && <DoctorDetails doctor={modal.doctor} onClose={() => setModal(null)} onEdit={() => edit(modal.doctor)} />}</section>
}
function Status({ availability }) { return <span className={`availability ${statusClass(availability)}`}><i />{availability}</span> }
function Field({ label, ...props }) { return <label>{label}<input {...props} /></label> }
function DoctorForm({ form, setForm, error, onClose, onSave, editing }) { const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value })); return <div className="modal-backdrop"><form className="patient-modal" onSubmit={onSave}><div className="modal-heading"><div><p className="eyebrow">DOCTOR PROFILE</p><h2>{editing ? 'Edit doctor' : 'Add new doctor'}</h2></div><button type="button" className="close-modal" onClick={onClose}>×</button></div>{error && <div className="doctor-fee-notice error" role="alert">{error}</div>}{form.feeReviewRequired && <div className="doctor-fee-notice error">This saved fee predates rupee-only billing. Enter the correct consultation fee in ₹; no conversion is applied.</div>}<div className="form-grid"><Field label="Doctor ID" name="id" value={form.id} onChange={change} maxLength="40" readOnly={editing} required /><Field label="Doctor name" name="name" value={form.name} onChange={change} maxLength="100" required /><Field label="Specialization" name="specialization" value={form.specialization} onChange={change} maxLength="100" required /><Field label="Department" name="department" value={form.department} onChange={change} maxLength="100" required /><Field label="Phone number" name="phone" type="tel" value={form.phone} onChange={change} maxLength="40" required /><Field label="Email address" name="email" type="email" value={form.email} onChange={change} maxLength="120" required /><Field label="Available days" name="days" value={form.days} onChange={change} maxLength="100" placeholder="e.g. Mon, Wed, Fri" required /><Field label="Consultation fee (₹)" name="fees" type="number" min="0" step="0.01" value={form.fees} onChange={change} required /><label>Current availability<select name="availability" value={form.availability} onChange={change}><option>Available</option><option>In consultation</option><option>Off duty</option></select></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">{editing ? 'Save changes' : 'Add doctor'}</button></div></form></div> }
function DoctorDetails({ doctor, onClose, onEdit }) { const details = [['Doctor ID', doctor.id], ['Specialization', doctor.specialization], ['Department', doctor.department], ['Phone number', doctor.phone], ['Email address', doctor.email], ['Available days', doctor.days], ['Consultation fee', doctor.feeReviewRequired ? 'Review INR fee' : formatRupees(doctor.fees)], ['Current availability', doctor.availability]]; return <div className="modal-backdrop"><div className="patient-modal patient-details"><div className="modal-heading"><div><p className="eyebrow">DOCTOR PROFILE</p><h2>{doctor.name}</h2></div><button className="close-modal" onClick={onClose}>×</button></div>{doctor.feeReviewRequired && <div className="doctor-fee-notice error">This saved fee predates rupee-only billing. Edit this profile and enter the correct fee in ₹ before using the amount.</div>}<div className="details-hero doctor-hero"><span className="detail-avatar">{initials(doctor.name)}</span><div><strong>{doctor.name}</strong><p>{doctor.specialization} · {doctor.department}</p></div><Status availability={doctor.availability} /></div><div className="details-grid">{details.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Close</button><button className="primary-button" onClick={onEdit}>Edit doctor</button></div></div></div> }
export default DoctorsPage
