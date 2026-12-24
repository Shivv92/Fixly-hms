import { useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/dashboard.css'
import { loadBeds, summarizeBeds } from '../data/bedStorage.js'

const dashboardDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())

const stats = [
  {
    label: 'Total Patients',
    value: '2,548',
    change: '+12.5%',
    icon: '♙',
    tone: 'blue',
    description: 'Patient census grouped by current care status.',
    total: 2548,
    centerLabel: 'patients',
    segments: [
      { label: 'Outpatients', value: 2106, color: '#25b7ad' },
      { label: 'Inpatients', value: 312, color: '#5d9fd2' },
      { label: 'Under observation', value: 130, color: '#e5b34d' },
    ],
    highlights: [
      { label: 'Total records', value: '2,548' },
      { label: 'Inpatient care', value: '312' },
      { label: 'Monthly growth', value: '+12.5%' },
    ],
  },
  {
    label: 'Total Doctors',
    value: '86',
    change: '+4 this month',
    icon: '⚕',
    tone: 'indigo',
    description: 'Current doctor availability and work status.',
    total: 86,
    centerLabel: 'doctors',
    segments: [
      { label: 'On duty', value: 61, color: '#25b7ad' },
      { label: 'In consultation', value: 18, color: '#5d9fd2' },
      { label: 'Off duty', value: 7, color: '#e5b34d' },
    ],
    highlights: [
      { label: 'Available now', value: '61' },
      { label: 'In consultation', value: '18' },
      { label: 'Added this month', value: '+4' },
    ],
  },
  {
    label: "Today's Appointments",
    value: '128',
    change: '18 remaining',
    icon: '◷',
    tone: 'teal',
    description: 'Today’s appointments by visit status.',
    total: 128,
    centerLabel: 'appointments',
    segments: [
      { label: 'Completed', value: 80, color: '#25b7ad' },
      { label: 'Upcoming', value: 18, color: '#5d9fd2' },
      { label: 'In consultation', value: 24, color: '#e5b34d' },
      { label: 'Cancelled', value: 6, color: '#dd8375' },
    ],
    highlights: [
      { label: 'Remaining today', value: '18' },
      { label: 'Completed', value: '80' },
      { label: 'Total scheduled', value: '128' },
    ],
  },
  {
    label: 'Available Beds',
    value: '42',
    change: 'of 120 beds',
    icon: '▣',
    tone: 'sky',
    description: 'Bed capacity split by ward availability.',
    total: 120,
    centerLabel: 'available',
    segments: [
      { label: 'Available', value: 42, color: '#25b7ad' },
      { label: 'Occupied', value: 78, color: '#5d9fd2' },
      { label: 'Maintenance', value: 0, color: '#e5b34d' },
    ],
    highlights: [
      { label: 'Total capacity', value: '120' },
      { label: 'Occupied', value: '78' },
      { label: 'Under maintenance', value: '0' },
    ],
  },
]

const patients = [
  { name: 'Olivia Mitchell', id: 'FH-10982', department: 'Cardiology', doctor: 'Dr. Sarah Collins', time: '10:30 AM', initials: 'OM', color: 'coral' },
  { name: 'Ethan Williams', id: 'FH-10981', department: 'Orthopedics', doctor: 'Dr. James Lee', time: '10:00 AM', initials: 'EW', color: 'violet' },
  { name: 'Sophia Johnson', id: 'FH-10980', department: 'Pediatrics', doctor: 'Dr. Emily Davis', time: '09:45 AM', initials: 'SJ', color: 'amber' },
  { name: 'Liam Anderson', id: 'FH-10979', department: 'Neurology', doctor: 'Dr. Robert Allen', time: '09:20 AM', initials: 'LA', color: 'blue' },
]

const appointments = [
  ['09:30', 'AM', 'Dr. Sarah Collins', 'Olivia Mitchell', 'Cardiology', 'SC'],
  ['10:00', 'AM', 'Dr. James Lee', 'Ethan Williams', 'Orthopedics', 'JL'],
  ['10:30', 'AM', 'Dr. Emily Davis', 'Mia Rodriguez', 'Pediatrics', 'ED'],
]

const activities = [
  ['Patient admitted', 'Sophia Johnson was admitted to Ward B', '12 min ago', '↳'],
  ['Lab results ready', 'Blood work for Ethan Williams is available', '26 min ago', '◉'],
  ['Appointment completed', 'Consultation with Dr. Sarah Collins', '43 min ago', '✓'],
  ['New patient registered', 'Liam Anderson joined Fixly HMS', '1 hr ago', '+'],
  ['Doctor schedule updated', 'Dr. Priya Shah updated her availability', '2 hr ago', '⚕'],
  ['Bed status changed', 'A bed is now available in Ward B', '3 hr ago', '▣'],
]

function DashboardPage() {
  const [showAllActivities, setShowAllActivities] = useState(false)
  const [selectedStat, setSelectedStat] = useState(null)
  const [bedInventory] = useState(() => loadBeds().beds)
  const bedSummary = summarizeBeds(bedInventory)
  const dashboardStats = stats.map((stat) => stat.label === 'Available Beds' ? {
    ...stat,
    value: String(bedSummary.available),
    change: `of ${bedSummary.total} beds`,
    total: bedSummary.total || 1,
    description: 'Live bed availability based on records saved on this device.',
    segments: [
      { label: 'Available', value: bedSummary.available, color: '#25b7ad' },
      { label: 'Occupied', value: bedSummary.occupied, color: '#5d9fd2' },
      { label: 'Maintenance', value: bedSummary.maintenance, color: '#e5b34d' },
    ],
    highlights: [
      { label: 'Total capacity', value: String(bedSummary.total) },
      { label: 'Occupied', value: String(bedSummary.occupied) },
      { label: 'Under maintenance', value: String(bedSummary.maintenance) },
    ],
  } : stat)
  const occupiedPercent = bedSummary.total ? Math.round(bedSummary.occupied / bedSummary.total * 100) : 0

  return <section className="dashboard">
    <div className="page-heading dashboard-heading"><div><p className="eyebrow">HOSPITAL OVERVIEW</p><h1>Good morning, Shivv</h1><p>Here’s what’s happening at Fixly Hospital today.</p></div><div className="heading-actions"><span className="date-pill">▣ &nbsp; {dashboardDate}</span><Link className="primary-button" to="/appointments" state={{ openNewAppointment: true }}>+ New appointment</Link></div></div>

    <div className="metric-grid">{dashboardStats.map((stat) => <button className="metric-card detailed-card" type="button" key={stat.label} onClick={() => setSelectedStat(stat)} aria-haspopup="dialog" aria-label={`View ${stat.label} breakdown`}><span className={`metric-icon ${stat.tone}`} aria-hidden="true">{stat.icon}</span><span className="metric-summary"><span>{stat.label}</span><strong>{stat.value}</strong></span><span className="metric-change">↗ {stat.change}</span></button>)}</div>

    <div className="dashboard-grid main-panels"><article className="panel patient-panel"><div className="panel-heading"><div><h2>Recent patient registrations</h2><p>New patients added to Fixly HMS</p></div><Link className="text-button" to="/patients">View all <span>→</span></Link></div><div className="table-wrap"><table><thead><tr><th>Patient</th><th>Department</th><th>Assigned doctor</th><th>Registered</th><th></th></tr></thead><tbody>{patients.map((patient) => <tr key={patient.id}><td><div className="patient-cell"><span className={`patient-avatar ${patient.color}`}>{patient.initials}</span><span><strong>{patient.name}</strong><small>{patient.id}</small></span></div></td><td><span className="department-pill">{patient.department}</span></td><td>{patient.doctor}</td><td>{patient.time}</td><td><Link className="more-button" aria-label={`Open ${patient.name} in patient records`} to="/patients">•••</Link></td></tr>)}</tbody></table></div></article>
    <article className="panel appointments-panel"><div className="panel-heading"><div><h2>Upcoming appointments</h2><p>Next consultations today</p></div><Link className="text-button" to="/appointments">Calendar →</Link></div><div className="appointment-list">{appointments.map(([time, period, doctor, patient, speciality, initials]) => <div className="appointment-item" key={`${time}-${doctor}`}><div className="appointment-time"><strong>{time}</strong><small>{period}</small></div><span className="doctor-avatar">{initials}</span><div><strong>{doctor}</strong><p>{patient} · {speciality}</p></div></div>)}</div><Link className="view-schedule" to="/appointments">View full schedule <span>→</span></Link></article></div>

    <div className="dashboard-grid lower-panels"><article className="panel activity-panel"><div className="panel-heading"><div><h2>Hospital activity</h2><p>Latest updates from your teams</p></div><button className="text-button" onClick={() => setShowAllActivities((show) => !show)}>{showAllActivities ? 'Show less ↑' : 'View all →'}</button></div><div className="activity-list">{activities.slice(0, showAllActivities ? activities.length : 4).map(([title, detail, time, icon]) => <div className="activity-item" key={title}><span className="activity-icon">{icon}</span><div><strong>{title}</strong><p>{detail}</p></div><small>{time}</small></div>)}</div></article><article className="panel bed-panel"><div className="panel-heading"><div><h2>Bed availability</h2><p>Current capacity by ward</p></div><Link className="text-button" to="/beds">Manage →</Link></div><div className="bed-figure"><div className="bed-ring"><strong>{occupiedPercent}<small>%</small></strong><span>Occupied</span></div><div className="bed-stats"><p><span className="legend-dot occupied"></span><strong>{bedSummary.occupied}</strong> Occupied beds</p><p><span className="legend-dot available"></span><strong>{bedSummary.available}</strong> Available beds</p><p><span className="legend-dot maintenance"></span><strong>{bedSummary.maintenance}</strong> Under maintenance</p></div></div></article></div>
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
