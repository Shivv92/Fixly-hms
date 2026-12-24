import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import '../styles/patients.css'

const storageKey = 'fixly-hms-patients'
const demoPatients = [
  { id: 'FH-10982', name: 'Olivia Mitchell', age: '32', gender: 'Female', phone: '+1 202 555 0147', email: 'olivia.mitchell@example.com', bloodGroup: 'O+', address: '1824 Willow Street, Boston, MA', registrationDate: '2026-10-30' },
  { id: 'FH-10981', name: 'Ethan Williams', age: '45', gender: 'Male', phone: '+1 202 555 0182', email: 'ethan.williams@example.com', bloodGroup: 'A+', address: '743 Pine Avenue, Chicago, IL', registrationDate: '2026-10-29' },
  { id: 'FH-10980', name: 'Sophia Johnson', age: '8', gender: 'Female', phone: '+1 202 555 0163', email: 'sophia.johnson@example.com', bloodGroup: 'B+', address: '91 Maple Lane, Austin, TX', registrationDate: '2026-10-28' },
  { id: 'FH-10979', name: 'Liam Anderson', age: '58', gender: 'Male', phone: '+1 202 555 0129', email: 'liam.anderson@example.com', bloodGroup: 'AB+', address: '447 Lake Road, Seattle, WA', registrationDate: '2026-10-27' },
  { id: 'FH-10978', name: 'Emma Thompson', age: '27', gender: 'Female', phone: '+1 202 555 0158', email: 'emma.thompson@example.com', bloodGroup: 'A-', address: '620 Cedar Drive, Denver, CO', registrationDate: '2026-10-26' },
]

const blankPatient = { id: '', name: '', age: '', gender: 'Female', phone: '', email: '', bloodGroup: 'O+', address: '', registrationDate: new Date().toISOString().slice(0, 10) }
const initials = (name) => name.split(' ').map((word) => word[0]).slice(0, 2).join('')
const readableDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })

function PatientsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const [patients, setPatients] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey)) || demoPatients } catch { return demoPatients } })
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(blankPatient)

  const setSearch = (value) => {
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set('search', value)
    else nextParams.delete('search')
    setSearchParams(nextParams, { replace: true })
  }
  const filteredPatients = useMemo(() => patients.filter((patient) => `${patient.name} ${patient.id}`.toLowerCase().includes(search.toLowerCase())), [patients, search])
  const persist = (nextPatients) => { setPatients(nextPatients); localStorage.setItem(storageKey, JSON.stringify(nextPatients)) }
  const openAdd = () => { setForm({ ...blankPatient, id: `FH-${String(10983 + patients.length).padStart(5, '0')}` }); setModal('form') }
  const openEdit = (patient) => { setForm(patient); setModal('form') }
  const savePatient = (event) => { event.preventDefault(); const exists = patients.some((patient) => patient.id === form.id); persist(exists ? patients.map((patient) => patient.id === form.id ? form : patient) : [form, ...patients]); setModal(null) }
  const removePatient = (patient) => { if (window.confirm(`Delete ${patient.name}'s patient record?`)) persist(patients.filter((item) => item.id !== patient.id)) }

  return <section className="patients-page"><div className="page-heading"><div><p className="eyebrow">PATIENT MANAGEMENT</p><h1>Patients</h1><p>Manage patient records, registrations, and contact information.</p></div><button className="primary-button" onClick={openAdd}>+ Add new patient</button></div>
    <article className="panel patient-directory"><div className="directory-toolbar"><div className="directory-count"><strong>All patients</strong><span>{patients.length} registered</span></div><label className="directory-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by patient name or ID..." /></label></div><div className="table-wrap"><table className="patients-table"><thead><tr><th>Patient</th><th>Age / Gender</th><th>Phone number</th><th>Blood group</th><th>Registration date</th><th>Actions</th></tr></thead><tbody>{filteredPatients.map((patient) => <tr key={patient.id}><td><div className="patient-cell"><span className="patient-avatar blue">{initials(patient.name)}</span><span><strong>{patient.name}</strong><small>{patient.id}</small></span></div></td><td>{patient.age} years <span className="subtle-separator">•</span> {patient.gender}</td><td>{patient.phone}</td><td><span className="blood-group">{patient.bloodGroup}</span></td><td>{readableDate(patient.registrationDate)}</td><td><div className="row-actions"><button onClick={() => setModal({ type: 'view', patient })}>View</button><button onClick={() => openEdit(patient)}>Edit</button><button className="delete-action" onClick={() => removePatient(patient)}>Delete</button></div></td></tr>)}</tbody></table></div>{filteredPatients.length === 0 && <div className="no-results">No patients match “{search}”.</div>}</article>
    {modal === 'form' && <PatientForm form={form} setForm={setForm} onClose={() => setModal(null)} onSave={savePatient} isEditing={patients.some((patient) => patient.id === form.id)} />}
    {modal?.type === 'view' && <PatientDetails patient={modal.patient} onClose={() => setModal(null)} onEdit={() => openEdit(modal.patient)} />}
  </section>
}

function PatientForm({ form, setForm, onClose, onSave, isEditing }) { const update = (event) => setForm({ ...form, [event.target.name]: event.target.value }); return <div className="modal-backdrop" role="presentation"><form className="patient-modal" onSubmit={onSave}><div className="modal-heading"><div><p className="eyebrow">PATIENT RECORD</p><h2>{isEditing ? 'Edit patient' : 'Register new patient'}</h2></div><button type="button" className="close-modal" onClick={onClose}>×</button></div><div className="form-grid"><Field label="Patient ID" name="id" value={form.id} onChange={update} required /><Field label="Full name" name="name" value={form.name} onChange={update} required /><Field label="Age" name="age" type="number" value={form.age} onChange={update} required /><label>Gender<select name="gender" value={form.gender} onChange={update}><option>Female</option><option>Male</option><option>Other</option></select></label><Field label="Phone number" name="phone" type="tel" value={form.phone} onChange={update} required /><Field label="Email address" name="email" type="email" value={form.email} onChange={update} required /><label>Blood group<select name="bloodGroup" value={form.bloodGroup} onChange={update}>{['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((group) => <option key={group}>{group}</option>)}</select></label><Field label="Registration date" name="registrationDate" type="date" value={form.registrationDate} onChange={update} required /><label className="form-wide">Address<textarea name="address" value={form.address} onChange={update} required rows="3" placeholder="Street, city, state" /></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">{isEditing ? 'Save changes' : 'Register patient'}</button></div></form></div> }
function Field({ label, ...props }) { return <label>{label}<input {...props} /></label> }
function PatientDetails({ patient, onClose, onEdit }) { const fields = [['Patient ID', patient.id], ['Full name', patient.name], ['Age', `${patient.age} years`], ['Gender', patient.gender], ['Phone number', patient.phone], ['Email address', patient.email], ['Blood group', patient.bloodGroup], ['Registration date', readableDate(patient.registrationDate)], ['Address', patient.address]]; return <div className="modal-backdrop" role="presentation"><div className="patient-modal patient-details"><div className="modal-heading"><div><p className="eyebrow">PATIENT PROFILE</p><h2>{patient.name}</h2></div><button className="close-modal" onClick={onClose}>×</button></div><div className="details-hero"><span className="detail-avatar">{initials(patient.name)}</span><div><strong>{patient.name}</strong><p>{patient.id} · Registered {readableDate(patient.registrationDate)}</p></div></div><div className="details-grid">{fields.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Close</button><button className="primary-button" onClick={onEdit}>Edit patient</button></div></div></div> }

export default PatientsPage
