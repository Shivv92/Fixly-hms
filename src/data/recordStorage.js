export function readRecordArray(key, fallback, isValidRecord) {
  try {
    const stored = window.localStorage.getItem(key)
    if (stored === null) return { records: fallback, error: '' }
    const records = JSON.parse(stored)
    if (!Array.isArray(records) || records.some((record) => !record || typeof record !== 'object' || Array.isArray(record) || !isValidRecord(record))) {
      throw new Error('Stored records do not match the expected format.')
    }
    return { records, error: '' }
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error)
    return { records: fallback, error: 'Saved records could not be read safely. Changes will not overwrite them.' }
  }
}

export function writeRecordArray(key, records) {
  window.localStorage.setItem(key, JSON.stringify(records))
}

export function nextRecordId(records, field, prefix, fallbackStart, minimumDigits = 5) {
  const largest = records.reduce((current, record) => {
    const value = record[field]
    if (typeof value !== 'string' || !value.startsWith(prefix)) return current
    const numericPart = value.slice(prefix.length)
    return /^\d+$/.test(numericPart) ? Math.max(current, Number(numericPart)) : current
  }, fallbackStart - 1)
  return `${prefix}${String(largest + 1).padStart(minimumDigits, '0')}`
}

const hasText = (value) => typeof value === 'string' && value.trim().length > 0
const optionalTextFields = (record, fields) => fields.every((field) => record[field] === undefined || typeof record[field] === 'string')
const isDateString = (value) => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
  && new Date(`${value}T00:00:00`).toISOString().slice(0, 10) === value

export const isPatientRecord = (record) => hasText(record.id)
  && hasText(record.name)
  && (typeof record.age === 'string' || typeof record.age === 'number' || record.age === undefined)
  && optionalTextFields(record, ['gender', 'phone', 'email', 'bloodGroup', 'address', 'registrationDate'])

export const isDoctorRecord = (record) => hasText(record.id)
  && hasText(record.name)
  && ['Available', 'In consultation', 'Off duty'].includes(record.availability)
  && optionalTextFields(record, ['specialization', 'department', 'phone', 'email', 'days'])
  && (typeof record.fees === 'string' || typeof record.fees === 'number' || record.fees === undefined)

export const isAppointmentRecord = (record) => ['id', 'patientId', 'patientName', 'doctorId', 'doctorName', 'department', 'date', 'time', 'status']
  .every((field) => typeof record[field] === 'string')
  && hasText(record.id)
  && hasText(record.patientId)
  && hasText(record.patientName)
  && hasText(record.doctorId)
  && hasText(record.doctorName)
  && isDateString(record.date)
  && /^([01]\d|2[0-3]):[0-5]\d$/.test(record.time)
  && ['Scheduled', 'Completed', 'Cancelled'].includes(record.status)

export const isInvoiceRecord = (record) => hasText(record.id)
  && hasText(record.patientId)
  && hasText(record.patientName)
  && isDateString(record.invoiceDate)
  && (record.dueDate === undefined || record.dueDate === '' || isDateString(record.dueDate))
  && ['Paid', 'Unpaid'].includes(record.status)
  && optionalTextFields(record, ['phone', 'email', 'address', 'notes'])
  && Array.isArray(record.items)
  && record.items.every((item) => item && typeof item === 'object'
    && hasText(item.description)
    && Number.isSafeInteger(Number(item.quantity))
    && Number(item.quantity) > 0
    && Number.isFinite(Number(item.rate))
    && Number(item.rate) >= 0)

export const isBedRecord = (record) => hasText(record.bedId)
  && hasText(record.ward)
  && hasText(record.room)
  && hasText(record.type)
  && ['Available', 'Occupied', 'Maintenance'].includes(record.status)
  && (record.patientId === undefined || typeof record.patientId === 'string')
  && (record.patientName === undefined || typeof record.patientName === 'string')
  && (record.status !== 'Occupied' || (hasText(record.patientId) && hasText(record.patientName)))
