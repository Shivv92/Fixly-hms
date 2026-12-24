import { useLocation } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { demoAppointments, demoDoctors, demoPatients } from '../data/demoRecords.js'
import { isAppointmentRecord, isDoctorRecord, isPatientRecord, nextRecordId, readRecordArray, writeRecordArray } from '../data/recordStorage.js'
import '../styles/appointments.css'

const appointmentKey = 'fixly-hms-appointments'
const patientKey = 'fixly-hms-patients'
const doctorKey = 'fixly-hms-doctors'
const date = new Date()
const localToday = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const empty = (id = '') => ({ id, patientId: '', doctorId: '', date: localToday, time: '09:00', status: 'Scheduled' })
const formatDate = (value) => {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : null
  return parsed && !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Date unavailable'
}

function AppointmentsPage() {
  const location = useLocation()
  const [patientState] = useState(() => readRecordArray(patientKey, demoPatients, isPatientRecord))
  const [doctorState] = useState(() => readRecordArray(doctorKey, demoDoctors, isDoctorRecord))
  const [initialAppointments] = useState(() => readRecordArray(appointmentKey, demoAppointments, isAppointmentRecord))
  const patients = patientState.records
  const doctors = doctorState.records
  const [appointments, setAppointments] = useState(initialAppointments.records)
  const [query, setQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modal, setModal] = useState(() => location.state?.openNewAppointment ? 'form' : null)
  const [form, setForm] = useState(() => location.state?.openNewAppointment
    ? { ...empty(nextRecordId(initialAppointments.records, 'id', 'APT-', 2041, 4)), patientId: patients[0]?.id || '', doctorId: doctors[0]?.id || '' }
    : empty())
  const [error, setError] = useState([patientState.error, doctorState.error, initialAppointments.error].filter(Boolean).join(' '))
  const [feedback, setFeedback] = useState('')
  const filtered = useMemo(() => appointments
    .filter((item) => `${item.id} ${item.patientName} ${item.doctorName} ${item.department}`.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((item) => !dateFilter || item.date === dateFilter)
    .filter((item) => statusFilter === 'All' || item.status === statusFilter), [appointments, query, dateFilter, statusFilter])

  const persist = (nextAppointments) => {
    if (patientState.error || doctorState.error || initialAppointments.error) {
      setError([patientState.error, doctorState.error, initialAppointments.error].filter(Boolean).join(' '))
      return false
    }
    try {
      writeRecordArray(appointmentKey, nextAppointments)
      setAppointments(nextAppointments)
      setError('')
      setFeedback('Appointment changes saved.')
      return true
    } catch (storageError) {
      console.error('Unable to save appointment records.', storageError)
      setError('Appointment changes could not be saved in this browser. Check available storage and try again.')
      return false
    }
  }

  const openAdd = () => {
    setError('')
    setFeedback('')
    setForm({ ...empty(nextRecordId(appointments, 'id', 'APT-', 2041, 4)), patientId: patients[0]?.id || '', doctorId: doctors[0]?.id || '' })
    setModal('form')
  }

  const edit = (appointment) => {
    setError('')
    setFeedback('')
    setForm({ ...appointment })
    setModal('form')
  }

  const save = (event) => {
    event.preventDefault()
    const patient = patients.find((item) => item.id === form.patientId)
    const doctor = doctors.find((item) => item.id === form.doctorId)
    if (!patient || !doctor) {
      setError('Select a valid patient and doctor before saving this appointment.')
      return
    }
    const id = form.id.trim().toUpperCase()
    if (!id) {
      setError('Enter an appointment ID.')
      return
    }
    const existing = appointments.find((item) => item.id === form.id)
    if (appointments.some((item) => item.id.toLowerCase() === id.toLowerCase() && item !== existing)) {
      setError('That appointment ID is already in use.')
      return
    }
    const slotConflict = appointments.find((item) => item.id !== form.id
      && item.status !== 'Cancelled'
      && item.date === form.date
      && item.time === form.time
      && (item.doctorId === doctor.id || item.patientId === patient.id))
    if (slotConflict) {
      setError('This patient or doctor already has an appointment at that date and time.')
      return
    }
    const record = {
      ...form,
      id,
      patientName: patient.name,
      doctorName: doctor.name,
      department: doctor.department || '',
    }
    const nextAppointments = existing
      ? appointments.map((item) => item === existing ? record : item)
      : [record, ...appointments]
    if (persist(nextAppointments)) setModal(null)
  }

  const cancel = (appointment) => {
    if (!window.confirm(`Cancel appointment ${appointment.id}?`)) return
    persist(appointments.map((item) => item.id === appointment.id ? { ...item, status: 'Cancelled' } : item))
  }

  return <section className="appointments-page">
    <div className="page-heading"><div><p className="eyebrow">APPOINTMENT MANAGEMENT</p><h1>Appointments</h1><p>Schedule and manage patient consultations across your hospital.</p></div><button className="primary-button" type="button" onClick={openAdd}>+ Book appointment</button></div>
    {error && <div className="appointments-message error" role="alert">{error}</div>}
    {feedback && !error && <div className="appointments-message" role="status">{feedback}</div>}
    {(patients.length === 0 || doctors.length === 0) && <div className="appointments-message error">Add at least one patient and one doctor before booking an appointment.</div>}
    <article className="panel appointment-directory">
      <div className="directory-toolbar appointment-toolbar">
        <div className="directory-count"><strong>All appointments</strong><span>{appointments.length} appointments in your records</span></div>
        <div className="appointment-filters">
          <label className="directory-search"><span>⌕</span><input aria-label="Search appointments" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search appointments..." /></label>
          <input className="date-filter" aria-label="Filter by date" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} />
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select>
        </div>
      </div>
      <div className="table-wrap">
        <table className="appointments-table">
          <thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Date & time</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map((item) => <tr key={item.id}>
            <td><strong>{item.id}</strong><small>{item.department}</small></td>
            <td><div className="patient-cell"><span className="patient-avatar blue">{item.patientName.split(/\s+/).map((word) => word[0]).join('').slice(0, 2)}</span><strong>{item.patientName}</strong></div></td>
            <td>{item.doctorName}</td>
            <td><strong>{formatDate(item.date)}</strong><small>{item.time}</small></td>
            <td><Status status={item.status} /></td>
            <td><div className="row-actions"><button type="button" onClick={() => edit(item)}>Edit</button>{item.status !== 'Cancelled' && <button type="button" className="delete-action" onClick={() => cancel(item)}>Cancel</button>}</div></td>
          </tr>)}</tbody>
        </table>
      </div>
      {filtered.length === 0 && <div className="no-results">No appointments match the selected filters.</div>}
    </article>
    {modal === 'form' && <AppointmentForm form={form} setForm={setForm} patients={patients} doctors={doctors} error={error} onClose={() => setModal(null)} onSave={save} editing={appointments.some((item) => item.id === form.id)} />}
  </section>
}

function Status({ status }) {
  const safeStatus = ['Scheduled', 'Completed', 'Cancelled'].includes(status) ? status : 'Unknown'
  return <span className={`appointment-status ${safeStatus.toLowerCase()}`}><i />{safeStatus}</span>
}

function AppointmentForm({ form, setForm, patients, doctors, error, onClose, onSave, editing }) {
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  return <div className="modal-backdrop"><form className="patient-modal" onSubmit={onSave}>
    <div className="modal-heading"><div><p className="eyebrow">APPOINTMENT DETAILS</p><h2>{editing ? 'Edit appointment' : 'Book new appointment'}</h2></div><button type="button" className="close-modal" onClick={onClose}>×</button></div>
    {error && <div className="appointments-message error" role="alert">{error}</div>}
    <div className="form-grid">
      <label>Appointment ID<input name="id" value={form.id} onChange={change} maxLength="40" readOnly={editing} required /></label>
      <label>Patient<select name="patientId" value={form.patientId} onChange={change} required><option value="">Select a patient</option>{patients.map((patient) => <option value={patient.id} key={patient.id}>{patient.name} · {patient.id}</option>)}</select></label>
      <label>Doctor<select name="doctorId" value={form.doctorId} onChange={change} required><option value="">Select a doctor</option>{doctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name} · {doctor.department}</option>)}</select></label>
      <label>Appointment date<input name="date" type="date" value={form.date} onChange={change} required /></label>
      <label>Appointment time<input name="time" type="time" value={form.time} onChange={change} required /></label>
      <label>Status<select name="status" value={form.status} onChange={change}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></label>
    </div>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">{editing ? 'Save changes' : 'Book appointment'}</button></div>
  </form></div>
}

export default AppointmentsPage
