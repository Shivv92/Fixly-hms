export function buildRecentPatients(patients, appointments) {
  const latestAppointmentByPatient = new Map()
  for (const appointment of appointments) {
    const current = latestAppointmentByPatient.get(appointment.patientId)
    if (!current || String(appointment.date || '') > String(current.date || '')) {
      latestAppointmentByPatient.set(appointment.patientId, appointment)
    }
  }

  return [...patients]
    .sort((a, b) => String(b.registrationDate || '').localeCompare(String(a.registrationDate || '')))
    .slice(0, 4)
    .map((patient, index) => {
      const recentAppointment = latestAppointmentByPatient.get(patient.id)
      return {
        ...patient,
        department: recentAppointment?.department || '—',
        doctor: recentAppointment?.doctorName || '—',
        color: ['coral', 'violet', 'amber', 'blue'][index % 4],
        initials: String(patient.name || '?').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      }
    })
}
