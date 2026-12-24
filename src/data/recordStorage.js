export const appDataResetKey = 'fixly-hms-data-reset'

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
const isValidAmount = (value) => value === undefined
  || ((typeof value === 'number' || typeof value === 'string')
    && value !== ''
    && !(typeof value === 'string' && !value.trim())
    && Number.isFinite(Number(value))
    && Number(value) >= 0
    && Number.isSafeInteger(Math.round(Number(value) * 100))
    && Math.abs(Number(value) * 100 - Math.round(Number(value) * 100)) < 1e-7)
const isDateString = (value) => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value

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
  && isValidAmount(record.discount)
  && isValidAmount(record.tax)
  && isValidAmount(record.subtotal)
  && isValidAmount(record.total)
  && (record.taxRate === undefined || (isValidAmount(record.taxRate) && Number(record.taxRate) <= 100))
  && optionalTextFields(record, ['phone', 'email', 'address', 'notes', 'doctorId', 'doctorName'])
  && Array.isArray(record.items)
  && record.items.length > 0
  && record.items.every((item) => item && typeof item === 'object'
    && hasText(item.description)
    && Number.isSafeInteger(Number(item.quantity))
    && Number(item.quantity) > 0
    && (typeof item.rate === 'number' || typeof item.rate === 'string')
    && item.rate !== ''
    && !(typeof item.rate === 'string' && !item.rate.trim())
    && Number.isFinite(Number(item.rate))
    && Number(item.rate) >= 0
    && (item.kind === undefined || ['consultation', 'other'].includes(item.kind)))

export const isBedRecord = (record) => hasText(record.bedId)
  && hasText(record.ward)
  && hasText(record.room)
  && hasText(record.type)
  && ['Available', 'Occupied', 'Maintenance'].includes(record.status)
  && (record.patientId === undefined || typeof record.patientId === 'string')
  && (record.patientName === undefined || typeof record.patientName === 'string')
  && (record.status !== 'Occupied' || (hasText(record.patientId) && hasText(record.patientName)))
