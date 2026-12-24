import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSettings, loadSettings } from '../src/data/settings.js'

function mockLocalStorage(value) {
  const previousWindow = globalThis.window
  globalThis.window = { localStorage: { getItem: () => value } }
  return () => {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
}

test('loads saved hospital name and logo without changing the saved branding', (context) => {
  const logo = 'data:image/png;base64,aGVsbG8='
  const restoreWindow = mockLocalStorage(JSON.stringify({ hospitalName: 'North Clinic', hospitalLogo: logo }))
  context.after(restoreWindow)

  const result = loadSettings()

  assert.equal(result.settings.hospitalName, 'North Clinic')
  assert.equal(result.settings.hospitalLogo, logo)
  assert.equal(result.error, '')
})

test('drops an invalid saved logo and reports the correction', (context) => {
  const restoreWindow = mockLocalStorage(JSON.stringify({ ...defaultSettings, hospitalLogo: 'https://example.invalid/logo.png' }))
  context.after(restoreWindow)

  const result = loadSettings()

  assert.equal(result.settings.hospitalLogo, '')
  assert.match(result.error, /logo was invalid/)
})
