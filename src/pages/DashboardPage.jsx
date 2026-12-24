import { useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/dashboard.css'
import { loadBeds, summarizeBeds } from '../data/bedStorage.js'
import { demoAppointments, demoDoctors, demoPatients } from '../data/demoRecords.js'
import { useAppSettings } from '../context/useAppSettings.js'

const recordKeys = {
  patients: 'fixly-hms-patients',
  doctors: 'fixly-hms-doctors',
  appointments: 'fixly-hms-appointments',
}

function readRecords(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key)
    if (stored === null) return { records: fallback, error: '' }
    const records = JSON.parse(stored)
    if (!Array.isArray(records)) throw new Error('Stored records are not a list.')
    return { records, error: '' }
  } catch (error) {
    console.error(`Unable to read ${key} for the dashboard.`, error)
    return { records: fallback, error: 'Some dashboard totals could not be calculated from saved records. Review browser storage.' }
  }
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function readableDate(date) {
  if (!date) return 'Date unavailable'
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? 'Date unavailable' : parsed.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

function appointmentMinutes(time) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time || '')
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

function DashboardPage() {
  const { settings } = useAppSettings()
  const [showAllActivities, setShowAllActivities] = useState(false)
  const [selectedStat, setSelectedStat] = useState(null)
  const [patientState] = useState(() => readRecords(recordKeys.patients, demoPatients))
  const [doctorState] = useState(() => readRecords(recordKeys.doctors, demoDoctors))
  const [appointmentState] = useState(() => readRecords(recordKeys.appointments, demoAppointments))
  const [bedState] = useState(loadBeds)
  const patients = patientState.records
  const doctors = doctorState.records
  const appointments = appointmentState.records
  const bedInventory = bedState.beds
  const bedSummary = summarizeBeds(bedInventory)
  const [today] = useState(localDateKey)
  const [dashboardDate] = useState(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()))
  const [nowMinutes] = useState(() => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  })
  const todayAppointments = appointments.filter((appointment) => appointment.date === today)
  const availableDoctors = doctors.filter((doctor) => doctor.availability === 'Available').length
  const consultingDoctors = doctors.filter((doctor) => doctor.availability === 'In consultation').length
  const offDutyDoctors = doctors.filter((doctor) => doctor.availability === 'Off duty').length
  const otherDoctors = doctors.length - availableDoctors - consultingDoctors - offDutyDoctors
  const femalePatients = patients.filter((patient) => patient.gender === 'Female').length
  const malePatients = patients.filter((patient) => patient.gender === 'Male').length
  const otherPatients = patients.length - femalePatients - malePatients
  const appointmentCounts = {
    scheduled: todayAppointments.filter((item) => item.status === 'Scheduled').length,
    completed: todayAppointments.filter((item) => item.status === 'Completed').length,
    cancelled: todayAppointments.filter((item) => item.status === 'Cancelled').length,
  }
  const otherAppointments = todayAppointments.length - appointmentCounts.scheduled - appointmentCounts.completed - appointmentCounts.cancelled
  const dashboardStats = [
    {
      label: 'Total Patients',
      value: String(patients.length),
      change: 'saved patient records',
      icon: '♙',
      tone: 'blue',
      description: 'Patient records grouped by the gender saved in each profile.',
      total: patients.length || 1,
      centerLabel: 'patients',
      segments: [
        { label: 'Female', value: femalePatients, color: '#25b7ad' },
        { label: 'Male', value: malePatients, color: '#5d9fd2' },
        { label: 'Other / unspecified', value: otherPatients, color: '#e5b34d' },
      ],
      highlights: [
        { label: 'Total records', value: String(patients.length) },
        { label: 'Female', value: String(femalePatients) },
        { label: 'Male', value: String(malePatients) },
      ],
    },
    {
      label: 'Total Doctors',
      value: String(doctors.length),
      change: `${availableDoctors} available`,
      icon: '⚕',
      tone: 'indigo',
      description: 'Doctor records grouped by the availability status saved in each profile.',
      total: doctors.length || 1,
      centerLabel: 'doctors',
      segments: [
        { label: 'Available', value: availableDoctors, color: '#25b7ad' },
        { label: 'In consultation', value: consultingDoctors, color: '#5d9fd2' },
        { label: 'Off duty', value: offDutyDoctors, color: '#e5b34d' },
        { label: 'Other / unspecified', value: otherDoctors, color: '#dd8375' },
      ],
      highlights: [
        { label: 'Available now', value: String(availableDoctors) },
        { label: 'In consultation', value: String(consultingDoctors) },
        { label: 'Off duty', value: String(offDutyDoctors) },
      ],
    },
    {
      label: "Today's Appointments",
      value: String(todayAppointments.length),
      change: `${appointmentCounts.scheduled} scheduled`,
      icon: '◷',
      tone: 'teal',
      description: 'Appointment records dated today, grouped by their saved status.',
      total: todayAppointments.length || 1,
      centerLabel: 'appointments',
      segments: [
        { label: 'Scheduled', value: appointmentCounts.scheduled, color: '#5d9fd2' },
        { label: 'Completed', value: appointmentCounts.completed, color: '#25b7ad' },
        { label: 'Cancelled', value: appointmentCounts.cancelled, color: '#dd8375' },
        { label: 'Other / unspecified', value: otherAppointments, color: '#e5b34d' },
      ],
      highlights: [
        { label: 'Scheduled', value: String(appointmentCounts.scheduled) },
        { label: 'Completed', value: String(appointmentCounts.completed) },
        { label: 'Cancelled', value: String(appointmentCounts.cancelled) },
      ],
    },
    {
      label: 'Available Beds',
      value: String(bedSummary.available),
      change: `of ${bedSummary.total} beds`,
      icon: '▣',
      tone: 'sky',
      description: 'Bed capacity split by the status saved in the local bed inventory.',
      total: bedSummary.total || 1,
      centerLabel: 'available',
      segments: [
        { label: 'Available', value: bedSummary.available, color: '#25b7ad' },
        { label: 'Occupied', value: bedSummary.occupied, color: '#5d9fd2' },
        { label: 'Maintenance', value: bedSummary.maintenance, color: '#e5b34d' },
        { label: 'Other / unspecified', value: bedSummary.total - bedSummary.available - bedSummary.occupied - bedSummary.maintenance, color: '#dd8375' },
      ],
      highlights: [
        { label: 'Total capacity', value: String(bedSummary.total) },
        { label: 'Occupied', value: String(bedSummary.occupied) },
        { label: 'Under maintenance', value: String(bedSummary.maintenance) },
      ],
    },
  ]
  const recentPatients = [...patients]
    .sort((a, b) => String(b.registrationDate || '').localeCompare(String(a.registrationDate || '')))
    .slice(0, 4)
    .map((patient, index) => {
      const recentAppointment = appointments
        .filter((appointment) => appointment.patientId === patient.id)
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0]
      return {
        ...patient,
        department: recentAppointment?.department || '—',
        doctor: recentAppointment?.doctorName || '—',
        color: ['coral', 'violet', 'amber', 'blue'][index % 4],
        initials: String(patient.name || '?').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      }
    })
  const upcomingAppointments = todayAppointments
    .filter((appointment) => {
      const minutes = appointmentMinutes(appointment.time)
      return appointment.status === 'Scheduled' && minutes !== null && minutes >= nowMinutes
    })
    .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
    .slice(0, 3)
  const activities = [
    ...patients.map((patient) => ({
      date: patient.registrationDate,
      title: 'Patient registered',
      detail: `${patient.name} · ${patient.id}`,
      icon: '+',
      key: `patient-${patient.id}`,
    })),
    ...appointments.map((appointment) => ({
      date: appointment.date,
      title: `Appointment ${String(appointment.status || 'recorded').toLowerCase()}`,
      detail: `${appointment.patientName} · ${appointment.doctorName}`,
      icon: appointment.status === 'Completed' ? '✓' : appointment.status === 'Cancelled' ? '×' : '◷',
      key: `appointment-${appointment.id}`,
    })),
  ].filter((activity) => activity.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 6)
  const operationalCapacity = bedSummary.total - bedSummary.maintenance
  const occupiedPercent = operationalCapacity ? Math.round(bedSummary.occupied / operationalCapacity * 100) : 0
  const storageErrors = [patientState.error, doctorState.error, appointmentState.error, bedState.error].filter(Boolean)

  return <section className="dashboard">
    <div className="page-heading dashboard-heading"><div><p className="eyebrow">HOSPITAL OVERVIEW</p><h1>Good morning, {settings.adminName}</h1><p>Here’s what’s happening at {settings.hospitalName} today.</p></div><div className="heading-actions"><span className="date-pill">▣ &nbsp; {dashboardDate}</span><Link className="primary-button" to="/appointments" state={{ openNewAppointment: true }}>+ New appointment</Link></div></div>
    {storageErrors.length > 0 && <div className="dashboard-storage-warning" role="alert">{storageErrors[0]}</div>}

    <div className="metric-grid">{dashboardStats.map((stat) => <button className="metric-card detailed-card" type="button" key={stat.label} onClick={() => setSelectedStat(stat)} aria-haspopup="dialog" aria-label={`View ${stat.label} breakdown`}><span className={`metric-icon ${stat.tone}`} aria-hidden="true">{stat.icon}</span><span className="metric-summary"><span>{stat.label}</span><strong>{stat.value}</strong></span><span className="metric-change">↗ {stat.change}</span></button>)}</div>

    <div className="dashboard-grid main-panels"><article className="panel patient-panel"><div className="panel-heading"><div><h2>Recent patient registrations</h2><p>Patient profiles ordered by registration date</p></div><Link className="text-button" to="/patients">View all <span>→</span></Link></div><div className="table-wrap"><table><thead><tr><th>Patient</th><th>Last visit department</th><th>Last visit doctor</th><th>Registered</th><th></th></tr></thead><tbody>{recentPatients.map((patient) => <tr key={patient.id}><td><div className="patient-cell"><span className={`patient-avatar ${patient.color}`}>{patient.initials}</span><span><strong>{patient.name}</strong><small>{patient.id}</small></span></div></td><td><span className="department-pill">{patient.department}</span></td><td>{patient.doctor}</td><td>{readableDate(patient.registrationDate)}</td><td><Link className="more-button" aria-label={`Open ${patient.name} in patient records`} to={`/patients?search=${encodeURIComponent(patient.id)}`}>•••</Link></td></tr>)}</tbody></table></div>{recentPatients.length === 0 && <div className="dashboard-empty">No patient records saved yet.</div>}</article>
    <article className="panel appointments-panel"><div className="panel-heading"><div><h2>Upcoming appointments</h2><p>Scheduled visits for today</p></div><Link className="text-button" to="/appointments">Calendar →</Link></div><div className="appointment-list">{upcomingAppointments.map((appointment) => { const [rawHour, rawMinute] = (appointment.time || '00:00').split(':').map(Number); const hour = rawHour % 12 || 12; const period = rawHour >= 12 ? 'PM' : 'AM'; const time = `${String(hour).padStart(2, '0')}:${String(rawMinute || 0).padStart(2, '0')} ${period}`; const initials = String(appointment.doctorName || '?').replace(/^Dr\.\s*/i, '').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(); return <div className="appointment-item" key={appointment.id}><div className="appointment-time"><strong>{time}</strong><small>Today</small></div><span className="doctor-avatar">{initials}</span><div><strong>{appointment.doctorName}</strong><p>{appointment.patientName} · {appointment.department}</p></div></div> })}{upcomingAppointments.length === 0 && <div className="dashboard-empty">No scheduled appointments for today.</div>}</div><Link className="view-schedule" to="/appointments">View full schedule <span>→</span></Link></article></div>

    <div className="dashboard-grid lower-panels"><article className="panel activity-panel"><div className="panel-heading"><div><h2>Hospital activity</h2><p>Events from saved patient and appointment records</p></div><button className="text-button" onClick={() => setShowAllActivities((show) => !show)}>{showAllActivities ? 'Show less ↑' : 'View all →'}</button></div><div className="activity-list">{activities.slice(0, showAllActivities ? activities.length : 4).map((activity) => <div className="activity-item" key={activity.key}><span className="activity-icon">{activity.icon}</span><div><strong>{activity.title}</strong><p>{activity.detail}</p></div><small>{readableDate(activity.date)}</small></div>)}{activities.length === 0 && <div className="dashboard-empty">No patient or appointment activity to show.</div>}</div></article><article className="panel bed-panel"><div className="panel-heading"><div><h2>Bed availability</h2><p>Current capacity by ward</p></div><Link className="text-button" to="/beds">Manage →</Link></div><div className="bed-figure"><div className="bed-ring"><strong>{occupiedPercent}<small>%</small></strong><span>Operational</span></div><div className="bed-stats"><p><span className="legend-dot occupied"></span><strong>{bedSummary.occupied}</strong> Occupied beds</p><p><span className="legend-dot available"></span><strong>{bedSummary.available}</strong> Available beds</p><p><span className="legend-dot maintenance"></span><strong>{bedSummary.maintenance}</strong> Under maintenance</p></div></div></article></div>
    {selectedStat && <MetricDetails stat={selectedStat} onClose={() => setSelectedStat(null)} />}
  </section>
}

function MetricDetails({ stat, onClose }) {
  const circumference = 2 * Math.PI * 44

  return (
    <div className="metric-modal-backdrop">
      <section className="metric-modal" role="dialog" aria-modal="true" aria-labelledby="metric-modal-title">
        <button className="close-modal" type="button" aria-label="Close metric details" onClick={onClose}>×</button>
        <p className="eyebrow">HOSPITAL OVERVIEW</p>
        <h2 id="metric-modal-title">{stat.label}</h2>
        <p className="metric-modal-description">{stat.description}</p>
        <div className="metric-modal-content">
          <div className="metric-chart">
            <svg viewBox="0 0 120 120" role="img" aria-label={`${stat.label} distribution chart`}>
              <circle className="metric-chart-track" cx="60" cy="60" r="44" />
              {stat.segments.filter((segment) => segment.value > 0).map((segment, index, visibleSegments) => {
                const offset = visibleSegments.slice(0, index).reduce((total, item) => total + circumference * item.value / stat.total, 0)
                const length = circumference * segment.value / stat.total
                return <circle key={segment.label} className="metric-chart-segment" cx="60" cy="60" r="44" stroke={segment.color} strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} />
              })}
            </svg>
            <div className="metric-chart-center"><strong>{stat.value}</strong><span>{stat.centerLabel}</span></div>
          </div>
          <div className="metric-details">
            <h3>Breakdown</h3>
            <ul className="metric-legend">
              {stat.segments.map((segment) => (
                <li key={segment.label}>
                  <span className="metric-legend-swatch" style={{ backgroundColor: segment.color }} />
                  <span>{segment.label}</span>
                  <strong>{segment.value.toLocaleString()}</strong>
                  <small>{Math.round(segment.value / stat.total * 100)}%</small>
                </li>
              ))}
            </ul>
            <h3>Highlights</h3>
            <div className="metric-highlights">
              {stat.highlights.map((highlight) => <div className="metric-highlight" key={highlight.label}><span>{highlight.label}</span><strong>{highlight.value}</strong></div>)}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default DashboardPage
