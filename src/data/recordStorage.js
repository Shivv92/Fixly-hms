import { supabase } from '../lib/supabase.js'
import { defaultSettings } from './settings.js'

export const appDataResetKey = 'fixly-hms-data-reset'
export const settingsStorageKey = 'fixly-hms-settings'
export const workspaceCacheStorageKey = 'fixly-hms-workspace-id'

const collectionStorageKeys = {
  patients: 'fixly-hms-patients',
  doctors: 'fixly-hms-doctors',
  appointments: 'fixly-hms-appointments',
  beds: 'fixly-hms-beds',
  invoices: 'fixly-hms-invoices',
}
const workspaceCollections = [...Object.keys(collectionStorageKeys), 'settings']

let activeHospitalId = ''
let documentRevisions = Object.fromEntries(workspaceCollections.map((collection) => [collection, 0]))

export function configureWorkspace(hospitalId, documents = []) {
  activeHospitalId = hospitalId
  documentRevisions = Object.fromEntries(workspaceCollections.map((collection) => {
    const document = documents.find((item) => item.collection === collection)
    return [collection, document?.revision || 0]
  }))
}

export function clearWorkspaceConfiguration() {
  activeHospitalId = ''
  documentRevisions = Object.fromEntries(workspaceCollections.map((collection) => [collection, 0]))
}

export async function saveWorkspaceDocument(collection, payload) {
  if (!supabase || !activeHospitalId) throw new Error('Sign in to a hospital workspace before saving data.')
  if (!workspaceCollections.includes(collection)) throw new Error('Unknown hospital data collection.')

  const { data: revision, error } = await supabase.rpc('save_hms_document', {
    target_hospital_id: activeHospitalId,
    target_collection: collection,
    new_payload: payload,
    expected_revision: documentRevisions[collection],
  })
  if (error) throw error
  documentRevisions[collection] = revision

  const storageKey = collectionStorageKeys[collection] || settingsStorageKey
  window.localStorage.setItem(storageKey, JSON.stringify(payload))
}

export async function clearHospitalDocuments() {
  if (!supabase || !activeHospitalId) throw new Error('Sign in to a hospital workspace before clearing data.')
  const { error } = await supabase.rpc('clear_hms_documents', { target_hospital_id: activeHospitalId })
  if (error) throw error

  configureWorkspace(activeHospitalId)
}

export function clearWorkspaceCache() {
  Object.values(collectionStorageKeys).concat(settingsStorageKey).forEach((key) => window.localStorage.removeItem(key))
  window.localStorage.removeItem(workspaceCacheStorageKey)
}

export function isWorkspaceCacheFor(hospitalId) {
  return window.localStorage.getItem(workspaceCacheStorageKey) === hospitalId
}

export function hydrateWorkspaceCache(documents, initialSettings = defaultSettings, hospitalId) {
  const byCollection = new Map(documents.map((document) => [document.collection, document.payload]))
  Object.entries(collectionStorageKeys).forEach(([collection, key]) => {
    window.localStorage.setItem(key, JSON.stringify(byCollection.get(collection) ?? []))
  })
  window.localStorage.setItem(settingsStorageKey, JSON.stringify(byCollection.get('settings') ?? initialSettings))
  if (hospitalId) window.localStorage.setItem(workspaceCacheStorageKey, hospitalId)
}

export function readLegacyWorkspaceSnapshot() {
  return Object.fromEntries([...Object.values(collectionStorageKeys), settingsStorageKey].map((key) => [
    key,
    window.localStorage.getItem(key),
  ]))
}

export function readLegacyWorkspaceData() {
  const rawStorage = readLegacyWorkspaceSnapshot()
  const documents = {}
  let hasData = false
  for (const [collection, key] of Object.entries(collectionStorageKeys)) {
    const stored = window.localStorage.getItem(key)
    const records = stored === null ? [] : JSON.parse(stored)
    if (!Array.isArray(records)) throw new Error(`Saved ${collection} data is not a record list.`)
    const validator = {
      patients: isPatientRecord,
      doctors: isDoctorRecord,
      appointments: isAppointmentRecord,
      beds: isBedRecord,
      invoices: isInvoiceRecord,
    }[collection]
    if (records.some((record) => !record || typeof record !== 'object' || Array.isArray(record) || !validator(record))) {
      throw new Error(`Some saved ${collection} records are not valid and cannot be imported safely.`)
    }
    documents[collection] = records
    hasData ||= records.length > 0
  }
  const storedSettings = window.localStorage.getItem(settingsStorageKey)
  const settings = storedSettings === null ? defaultSettings : JSON.parse(storedSettings)
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('Saved hospital settings are not a valid settings object.')
  }
  documents.settings = settings
  hasData ||= JSON.stringify(settings) !== JSON.stringify(defaultSettings)
  return { documents, hasData, rawStorage }
}

function areJsonValuesEqual(left, right) {
  if (Object.is(left, right)) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right)
      && left.length === right.length
      && left.every((value, index) => areJsonValuesEqual(value, right[index]))
  }
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && areJsonValuesEqual(left[key], right[key]))
}

export function findLocalWorkspaceChanges(legacyData, savedDocuments) {
  const savedByCollection = new Map(savedDocuments.map((document) => [document.collection, document.payload]))
  return Object.entries(legacyData.documents)
    .filter(([collection, payload]) => {
      const hasLocalData = collection === 'settings'
        ? Object.keys(defaultSettings).some((key) => !areJsonValuesEqual(payload[key], defaultSettings[key]))
        : payload.length > 0
      if (!hasLocalData) return false
      return !savedByCollection.has(collection) || !areJsonValuesEqual(payload, savedByCollection.get(collection))
    })
    .map(([collection]) => collection)
}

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

export async function writeRecordArray(key, records) {
  const collection = Object.keys(collectionStorageKeys).find((name) => collectionStorageKeys[name] === key)
  if (!collection) throw new Error('Unknown hospital record list.')
  await saveWorkspaceDocument(collection, records)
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
