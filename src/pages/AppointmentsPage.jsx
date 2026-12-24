import { useLocation } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { demoAppointments, demoDoctors, demoPatients } from '../data/demoRecords.js'
import '../styles/appointments.css'

const appointmentKey = 'fixly-hms-appointments'
const fallbackPatients = demoPatients
const fallbackDoctors = demoDoctors
const date = new Date()
const localToday = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const empty = { id: '', patientId: '', doctorId: '', date: localToday, time: '09:00', status: 'Scheduled' }
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback } catch { return fallback } }
const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })

function AppointmentsPage() {
  const location = useLocation()
  const patients = read('fixly-hms-patients', fallbackPatients)
  const doctors = read('fixly-hms-doctors', fallbackDoctors)
  const [appointments, setAppointments] = useState(() => read(appointmentKey, demoAppointments))
  const [query, setQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modal, setModal] = useState(() => location.state?.openNewAppointment ? 'form' : null)
  const [form, setForm] = useState(() => location.state?.openNewAppointment
    ? { ...empty, id: `APT-${2041 + read(appointmentKey, demoAppointments).length}`, patientId: patients[0]?.id || '', doctorId: doctors[0]?.id || '' }
    : empty)
  const filtered = useMemo(() => appointments.filter((item) => { const term = `${item.id} ${item.patientName} ${item.doctorName} ${item.department}`.toLowerCase().includes(query.toLowerCase()); return term && (!dateFilter || item.date === dateFilter) && (statusFilter === 'All' || item.status === statusFilter) }), [appointments, query, dateFilter, statusFilter])
  const persist = (next) => { setAppointments(next); localStorage.setItem(appointmentKey, JSON.stringify(next)) }
  const openAdd = () => { setForm({ ...empty, id: `APT-${2041 + appointments.length}`, patientId: patients[0]?.id || '', doctorId: doctors[0]?.id || '' }); setModal('form') }
  const edit = (appointment) => { setForm(appointment); setModal('form') }
  const save = (event) => { event.preventDefault(); const patient = patients.find((item) => item.id === form.patientId); const doctor = doctors.find((item) => item.id === form.doctorId); if (!patient || !doctor) return; const record = { ...form, patientName: patient.name, doctorName: doctor.name, department: doctor.department }; const exists = appointments.some((item) => item.id === record.id); persist(exists ? appointments.map((item) => item.id === record.id ? record : item) : [record, ...appointments]); setModal(null) }
  const cancel = (appointment) => { if (window.confirm(`Cancel appointment ${appointment.id}?`)) persist(appointments.map((item) => item.id === appointment.id ? { ...item, status: 'Cancelled' } : item)) }
  return <section className="appointments-page"><div className="page-heading"><div><p className="eyebrow">APPOINTMENT MANAGEMENT</p><h1>Appointments</h1><p>Schedule and manage patient consultations across your hospital.</p></div><button className="primary-button" onClick={openAdd}>+ Book appointment</button></div><article className="panel appointment-directory"><div className="directory-toolbar appointment-toolbar"><div className="directory-count"><strong>All appointments</strong><span>{appointments.length} appointments in your records</span></div><div className="appointment-filters"><label className="directory-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search appointments..." /></label><input className="date-filter" aria-label="Filter by date" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></div></div><div className="table-wrap"><table className="appointments-table"><thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Date & time</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><strong>{item.id}</strong><small>{item.department}</small></td><td><div className="patient-cell"><span className="patient-avatar blue">{item.patientName.split(' ').map((word) => word[0]).join('')}</span><strong>{item.patientName}</strong></div></td><td>{item.doctorName}</td><td><strong>{formatDate(item.date)}</strong><small>{item.time}</small></td><td><Status status={item.status} /></td><td><div className="row-actions"><button onClick={() => edit(item)}>Edit</button>{item.status !== 'Cancelled' && <button className="delete-action" onClick={() => cancel(item)}>Cancel</button>}</div></td></tr>)}</tbody></table></div>{filtered.length === 0 && <div className="no-results">No appointments match the selected filters.</div>}</article>{modal === 'form' && <AppointmentForm form={form} setForm={setForm} patients={patients} doctors={doctors} onClose={() => setModal(null)} onSave={save} editing={appointments.some((item) => item.id === form.id)} />}</section>
}
function Status({ status }) { return <span className={`appointment-status ${status.toLowerCase()}`}><i />{status}</span> }
function AppointmentForm({ form, setForm, patients, doctors, onClose, onSave, editing }) { const change = (event) => setForm({ ...form, [event.target.name]: event.target.value }); return <div className="modal-backdrop"><form className="patient-modal" onSubmit={onSave}><div className="modal-heading"><div><p className="eyebrow">APPOINTMENT DETAILS</p><h2>{editing ? 'Edit appointment' : 'Book new appointment'}</h2></div><button type="button" className="close-modal" onClick={onClose}>×</button></div><div className="form-grid"><label>Appointment ID<input name="id" value={form.id} onChange={change} required /></label><label>Patient<select name="patientId" value={form.patientId} onChange={change} required>{patients.map((patient) => <option value={patient.id} key={patient.id}>{patient.name} · {patient.id}</option>)}</select></label><label>Doctor<select name="doctorId" value={form.doctorId} onChange={change} required>{doctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name} · {doctor.department}</option>)}</select></label><label>Appointment date<input name="date" type="date" value={form.date} onChange={change} required /></label><label>Appointment time<input name="time" type="time" value={form.time} onChange={change} required /></label><label>Status<select name="status" value={form.status} onChange={change}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button">{editing ? 'Save changes' : 'Book appointment'}</button></div></form></div> }
export default AppointmentsPage
