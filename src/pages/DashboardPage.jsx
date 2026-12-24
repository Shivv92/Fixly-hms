import { useState } from 'react'
import { Link } from 'react-router-dom'

const dashboardDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())

const stats = [
  { label: 'Total Patients', value: '2,548', change: '+12.5%', icon: '♙', tone: 'blue' },
  { label: 'Total Doctors', value: '86', change: '+4 this month', icon: '⚕', tone: 'indigo' },
  { label: "Today's Appointments", value: '128', change: '18 remaining', icon: '◷', tone: 'teal' },
  { label: 'Available Beds', value: '42', change: 'of 120 beds', icon: '▣', tone: 'sky' },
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

  return <section className="dashboard">
    <div className="page-heading dashboard-heading"><div><p className="eyebrow">HOSPITAL OVERVIEW</p><h1>Good morning, Shivv</h1><p>Here’s what’s happening at Fixly Hospital today.</p></div><div className="heading-actions"><span className="date-pill">▣ &nbsp; {dashboardDate}</span><Link className="primary-button" to="/appointments" state={{ openNewAppointment: true }}>+ New appointment</Link></div></div>

    <div className="metric-grid">{stats.map((stat) => <article className="metric-card detailed-card" key={stat.label}><div className={`metric-icon ${stat.tone}`}>{stat.icon}</div><div><p>{stat.label}</p><strong>{stat.value}</strong></div><span className="metric-change">↗ {stat.change}</span></article>)}</div>

    <div className="dashboard-grid main-panels"><article className="panel patient-panel"><div className="panel-heading"><div><h2>Recent patient registrations</h2><p>New patients added to Fixly HMS</p></div><Link className="text-button" to="/patients">View all <span>→</span></Link></div><div className="table-wrap"><table><thead><tr><th>Patient</th><th>Department</th><th>Assigned doctor</th><th>Registered</th><th></th></tr></thead><tbody>{patients.map((patient) => <tr key={patient.id}><td><div className="patient-cell"><span className={`patient-avatar ${patient.color}`}>{patient.initials}</span><span><strong>{patient.name}</strong><small>{patient.id}</small></span></div></td><td><span className="department-pill">{patient.department}</span></td><td>{patient.doctor}</td><td>{patient.time}</td><td><Link className="more-button" aria-label={`Open ${patient.name} in patient records`} to="/patients">•••</Link></td></tr>)}</tbody></table></div></article>
    <article className="panel appointments-panel"><div className="panel-heading"><div><h2>Upcoming appointments</h2><p>Next consultations today</p></div><Link className="text-button" to="/appointments">Calendar →</Link></div><div className="appointment-list">{appointments.map(([time, period, doctor, patient, speciality, initials]) => <div className="appointment-item" key={`${time}-${doctor}`}><div className="appointment-time"><strong>{time}</strong><small>{period}</small></div><span className="doctor-avatar">{initials}</span><div><strong>{doctor}</strong><p>{patient} · {speciality}</p></div></div>)}</div><Link className="view-schedule" to="/appointments">View full schedule <span>→</span></Link></article></div>

    <div className="dashboard-grid lower-panels"><article className="panel activity-panel"><div className="panel-heading"><div><h2>Hospital activity</h2><p>Latest updates from your teams</p></div><button className="text-button" onClick={() => setShowAllActivities((show) => !show)}>{showAllActivities ? 'Show less ↑' : 'View all →'}</button></div><div className="activity-list">{activities.slice(0, showAllActivities ? activities.length : 4).map(([title, detail, time, icon]) => <div className="activity-item" key={title}><span className="activity-icon">{icon}</span><div><strong>{title}</strong><p>{detail}</p></div><small>{time}</small></div>)}</div></article><article className="panel bed-panel"><div className="panel-heading"><div><h2>Bed availability</h2><p>Current capacity by ward</p></div><Link className="text-button" to="/beds">Manage →</Link></div><div className="bed-figure"><div className="bed-ring"><strong>65<small>%</small></strong><span>Occupied</span></div><div className="bed-stats"><p><span className="legend-dot occupied"></span><strong>78</strong> Occupied beds</p><p><span className="legend-dot available"></span><strong>42</strong> Available beds</p><p><span className="legend-dot maintenance"></span><strong>0</strong> Under maintenance</p></div></div></article></div>
  </section>
}

export default DashboardPage
