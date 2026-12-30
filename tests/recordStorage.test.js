import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSettings } from '../src/data/settings.js'
import { readLegacyWorkspaceData, readLegacyWorkspaceSnapshot } from '../src/data/recordStorage.js'

function useLocalStorage(t, values) {
  const originalWindow = globalThis.window
  const entries = new Map(Object.entries(values))
  globalThis.window = {
    localStorage: {
      getItem: (key) => entries.get(key) ?? null,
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
