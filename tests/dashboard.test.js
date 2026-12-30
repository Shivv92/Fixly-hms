import assert from 'node:assert/strict'
import test from 'node:test'
import { buildRecentPatients } from '../src/data/dashboard.js'

test('builds recent patient rows using the latest appointment without mutating records', () => {
  const patients = [
    { id: 'P-1', name: 'Alex Morgan', registrationDate: '2026-01-01' },
    { id: 'P-2', name: 'Sam Lee', registrationDate: '2026-03-01' },
  ]
  const appointments = [
    { id: 'A-1', patientId: 'P-1', date: '2026-02-01', department: 'Cardiology', doctorName: 'Dr Old' },
    { id: 'A-2', patientId: 'P-1', date: '2026-04-01', department: 'Neurology', doctorName: 'Dr New' },
  ]
  const originalPatients = [...patients]
  const originalAppointments = [...appointments]

  const recentPatients = buildRecentPatients(patients, appointments)

  assert.deepEqual(recentPatients.map((patient) => patient.id), ['P-2', 'P-1'])
  assert.equal(recentPatients[1].department, 'Neurology')
  assert.equal(recentPatients[1].doctor, 'Dr New')
  assert.equal(recentPatients[0].department, '—')
  assert.deepEqual(patients, originalPatients)
  assert.deepEqual(appointments, originalAppointments)
})
