import { useMemo, useState } from 'react'
import '../styles/doctors.css'
import { formatRupees } from '../utils/currency.js'

const key = 'fixly-hms-doctors'
const demo = [
  { id: 'DR-1001', name: 'Dr. Sarah Collins', specialization: 'Cardiologist', department: 'Cardiology', phone: '+1 202 555 0101', email: 'sarah.collins@fixlyhospital.com', days: 'Mon, Tue, Thu, Fri', fees: '180', availability: 'Available' },
  { id: 'DR-1002', name: 'Dr. James Lee', specialization: 'Orthopedic Surgeon', department: 'Orthopedics', phone: '+1 202 555 0102', email: 'james.lee@fixlyhospital.com', days: 'Mon, Wed, Fri', fees: '160', availability: 'In consultation' },
  { id: 'DR-1003', name: 'Dr. Emily Davis', specialization: 'Pediatrician', department: 'Pediatrics', phone: '+1 202 555 0103', email: 'emily.davis@fixlyhospital.com', days: 'Tue, Wed, Thu, Sat', fees: '140', availability: 'Available' },
  { id: 'DR-1004', name: 'Dr. Robert Allen', specialization: 'Neurologist', department: 'Neurology', phone: '+1 202 555 0104', email: 'robert.allen@fixlyhospital.com', days: 'Mon, Tue, Wed', fees: '220', availability: 'Off duty' },
  { id: 'DR-1005', name: 'Dr. Priya Shah', specialization: 'Dermatologist', department: 'Dermatology', phone: '+1 202 555 0105', email: 'priya.shah@fixlyhospital.com', days: 'Thu, Fri, Sat', fees: '150', availability: 'Available' },
]
const empty = { id: '', name: '', specialization: '', department: '', phone: '', email: '', days: '', fees: '', availability: 'Available' }
const initials = (name) => name.replace('Dr. ', '').split(' ').map((part) => part[0]).slice(0, 2).join('')
const statusClass = (availability) => availability.toLowerCase().replace(' ', '-')

function loadDoctors() {
  try {
    const stored = localStorage.getItem(key)
    if (stored === null) return { doctors: demo, error: '' }
    const doctors = JSON.parse(stored)
    if (!Array.isArray(doctors)) throw new Error('Stored doctors are not a list.')
    return {
      doctors: doctors.map((doctor) => ({
        ...doctor,
        feeCurrency: 'INR',
        feeReviewRequired: doctor.feeReviewRequired || doctor.feeCurrency !== 'INR',
      })),
      error: '',
    }
  } catch (error) {
    console.error('Unable to read doctor records from local storage.', error)
    return { doctors: demo, error: 'Doctor records could not be read. Browser storage may need attention.' }
  }
}

function DoctorsPage() {
  const [initialState] = useState(() => loadDoctors())
  const [doctors, setDoctors] = useState(initialState.doctors)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(empty)
  const legacyFeeCount = doctors.filter((doctor) => doctor.feeReviewRequired).length
  const matches = useMemo(() => doctors.filter((doctor) => `${doctor.name} ${doctor.id} ${doctor.department} ${doctor.specialization}`.toLowerCase().includes(query.toLowerCase())), [doctors, query])
  const persist = (next) => { setDoctors(next); localStorage.setItem(key, JSON.stringify(next)) }
  const add = () => { setForm({ ...empty, id: `DR-${String(1001 + doctors.length).padStart(4, '0')}` }); setModal('form') }
  const edit = (doctor) => { setForm({ ...doctor, fees: doctor.feeReviewRequired ? '' : doctor.fees }); setModal('form') }
  const save = (event) => { event.preventDefault(); const record = { ...form, feeCurrency: 'INR', feeReviewRequired: false }; const existing = doctors.some((doctor) => doctor.id === record.id); persist(existing ? doctors.map((doctor) => doctor.id === record.id ? record : doctor) : [record, ...doctors]); setModal(null) }
  const remove = (doctor) => { if (window.confirm(`Delete ${doctor.name}'s profile?`)) persist(doctors.filter((item) => item.id !== doctor.id)) }
  return <section className="doctors-page"><div className="page-heading"><div><p className="eyebrow">DOCTOR MANAGEMENT</p><h1>Doctors</h1><p>Manage staff profiles and consultation fees in rupees. Sample fees should be replaced with actual rates.</p></div><button className="primary-button" onClick={add}>+ Add new doctor</button></div>{initialState.error && <div className="doctor-fee-notice error" role="alert">{initialState.error}</div>}{legacyFeeCount > 0 && <div className="doctor-fee-notice error" role="alert">{legacyFeeCount} saved consultation fee(s) need review. Their old values are not converted; edit each profile and enter the correct amount in rupees.</div>}<article className="panel doctor-directory"><div className="directory-toolbar"><div className="directory-count"><strong>All doctors</strong><span>{doctors.length} registered specialists</span></div><label className="directory-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, ID, or department..." /></label></div><div className="table-wrap"><table className="doctors-table"><thead><tr><th>Doctor</th><th>Specialization</th><th>Department</th><th>Availability</th><th>Consultation fee (₹)</th><th>Actions</th></tr></thead><tbody>{matches.map((doctor) => <tr key={doctor.id}><td><div className="patient-cell"><span className="doctor-initials">{initials(doctor.name)}</span><span><strong>{doctor.name}</strong><small>{doctor.id}</small></span></div></td><td>{doctor.specialization}</td><td><span className="department-pill">{doctor.department}</span></td><td><Status availability={doctor.availability} /></td><td><strong className="fee">{doctor.feeReviewRequired ? 'Review INR fee' : formatRupees(doctor.fees)}</strong></td><td><div className="row-actions"><button onClick={() => setModal({ type: 'view', doctor })}>View</button><button onClick={() => edit(doctor)}>Edit</button><button className="delete-action" onClick={() => remove(doctor)}>Delete</button></div></td></tr>)}</tbody></table></div>{matches.length === 0 && <div className="no-results">No doctors match “{query}”.</div>}</article>{modal === 'form' && <DoctorForm form={form} setForm={setForm} onClose={() => setModal(null)} onSave={save} editing={doctors.some((item) => item.id === form.id)} />}{modal?.type === 'view' && <DoctorDetails doctor={modal.doctor} onClose={() => setModal(null)} onEdit={() => edit(modal.doctor)} />}</section>
}
function Status({ availability }) { return <span className={`availability ${statusClass(availability)}`}><i />{availability}</span> }
function Field({ label, ...props }) { return <label>{label}<input {...props} /></label> }
function DoctorForm({ form, setForm, onClose, onSave, editing }) { const change = (event) => setForm({ ...form, [event.target.name]: event.target.value }); return <div className="modal-backdrop"><form className="patient-modal" onSubmit={onSave}><div className="modal-heading"><div><p className="eyebrow">DOCTOR PROFILE</p><h2>{editing ? 'Edit doctor' : 'Add new doctor'}</h2></div><button type="button" className="close-modal" onClick={onClose}>×</button></div>{form.feeReviewRequired && <div className="doctor-fee-notice error">This saved fee predates rupee-only billing. Enter the correct consultation fee in ₹; no conversion is applied.</div>}<div className="form-grid"><Field label="Doctor ID" name="id" value={form.id} onChange={change} required /><Field label="Doctor name" name="name" value={form.name} onChange={change} required /><Field label="Specialization" name="specialization" value={form.specialization} onChange={change} required /><Field label="Department" name="department" value={form.department} onChange={change} required /><Field label="Phone number" name="phone" type="tel" value={form.phone} onChange={change} required /><Field label="Email address" name="email" type="email" value={form.email} onChange={change} required /><Field label="Available days" name="days" value={form.days} onChange={change} placeholder="e.g. Mon, Wed, Fri" required /><Field label="Consultation fee (₹)" name="fees" type="number" min="0" value={form.fees} onChange={change} required /><label>Current availability<select name="availability" value={form.availability} onChange={change}><option>Available</option><option>In consultation</option><option>Off duty</option></select></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button">{editing ? 'Save changes' : 'Add doctor'}</button></div></form></div> }
function DoctorDetails({ doctor, onClose, onEdit }) { const details = [['Doctor ID', doctor.id], ['Specialization', doctor.specialization], ['Department', doctor.department], ['Phone number', doctor.phone], ['Email address', doctor.email], ['Available days', doctor.days], ['Consultation fee', doctor.feeReviewRequired ? 'Review INR fee' : formatRupees(doctor.fees)], ['Current availability', doctor.availability]]; return <div className="modal-backdrop"><div className="patient-modal patient-details"><div className="modal-heading"><div><p className="eyebrow">DOCTOR PROFILE</p><h2>{doctor.name}</h2></div><button className="close-modal" onClick={onClose}>×</button></div>{doctor.feeReviewRequired && <div className="doctor-fee-notice error">This saved fee predates rupee-only billing. Edit this profile and enter the correct fee in ₹ before using the amount.</div>}<div className="details-hero doctor-hero"><span className="detail-avatar">{initials(doctor.name)}</span><div><strong>{doctor.name}</strong><p>{doctor.specialization} · {doctor.department}</p></div><Status availability={doctor.availability} /></div><div className="details-grid">{details.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Close</button><button className="primary-button" onClick={onEdit}>Edit doctor</button></div></div></div> }
export default DoctorsPage
