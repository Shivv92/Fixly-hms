import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSettings } from '../src/data/settings.js'
import {
  clearWorkspaceCache,
  findLocalWorkspaceChanges,
  hydrateWorkspaceCache,
  isWorkspaceCacheFor,
  readLegacyWorkspaceData,
  readLegacyWorkspaceSnapshot,
  workspaceCacheStorageKey,
} from '../src/data/recordStorage.js'

function useLocalStorage(t, values) {
  const originalWindow = globalThis.window
  const entries = new Map(Object.entries(values))
  globalThis.window = {
    localStorage: {
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, String(value)),
      removeItem: (key) => entries.delete(key),
    },
  }
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  })
}

test('reads valid saved records for the explicit workspace import flow', (t) => {
  const storedPatients = JSON.stringify([{
    id: 'FH-00001',
    name: 'Test Patient',
    age: 30,
  }])
  useLocalStorage(t, {
    'fixly-hms-patients': storedPatients,
    'fixly-hms-settings': JSON.stringify(defaultSettings),
  })

  const data = readLegacyWorkspaceData()

  assert.equal(data.documents.patients[0].name, 'Test Patient')
  assert.equal(data.hasData, true)
  assert.equal(data.rawStorage['fixly-hms-patients'], storedPatients)
})

test('keeps malformed local storage available for a truthful backup', (t) => {
  const malformedPatients = '{"incomplete":'
  useLocalStorage(t, { 'fixly-hms-patients': malformedPatients })

  assert.throws(() => readLegacyWorkspaceData(), SyntaxError)
  assert.equal(readLegacyWorkspaceSnapshot()['fixly-hms-patients'], malformedPatients)
})

test('finds browser records not represented by a partially saved cloud workspace', () => {
  const localSettings = { ...defaultSettings, hospitalName: 'North Clinic' }
  const legacyData = {
    documents: {
      patients: [{ id: 'P-1', name: 'Test Patient', age: 30 }],
      doctors: [],
      appointments: [],
      beds: [],
      invoices: [],
      settings: localSettings,
    },
  }

  assert.deepEqual(findLocalWorkspaceChanges(legacyData, [
    { collection: 'settings', payload: { ...localSettings } },
  ]), ['patients'])
  assert.deepEqual(findLocalWorkspaceChanges(legacyData, [
    { collection: 'settings', payload: { ...localSettings } },
    { collection: 'patients', payload: [] },
  ]), ['patients'])
})

test('does not report matching records as local changes when JSON object key order differs', () => {
  const localPatient = { id: 'P-1', name: 'Test Patient', age: 30 }
  const legacyData = {
    documents: {
      patients: [localPatient],
      doctors: [],
      appointments: [],
      beds: [],
      invoices: [],
      settings: defaultSettings,
    },
  }

  assert.deepEqual(findLocalWorkspaceChanges(legacyData, [
    { collection: 'patients', payload: [{ age: 30, name: 'Test Patient', id: 'P-1' }] },
  ]), [])
})

test('marks hydrated workspace data and clears the marker with its cache', (t) => {
  useLocalStorage(t, {})

  hydrateWorkspaceCache([{ collection: 'patients', payload: [{ id: 'P-1', name: 'Test Patient' }] }], defaultSettings, 'hospital-1')

  assert.equal(isWorkspaceCacheFor('hospital-1'), true)
  assert.equal(isWorkspaceCacheFor('hospital-2'), false)
  assert.deepEqual(JSON.parse(window.localStorage.getItem('fixly-hms-patients')), [{ id: 'P-1', name: 'Test Patient' }])

  clearWorkspaceCache()

  assert.equal(window.localStorage.getItem(workspaceCacheStorageKey), null)
  assert.equal(window.localStorage.getItem('fixly-hms-patients'), null)
})
