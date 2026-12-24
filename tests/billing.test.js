import assert from 'node:assert/strict'
import test from 'node:test'
import { isInvoiceRecord } from '../src/data/recordStorage.js'
import { calculateInvoiceTotals, sumInvoiceTotals, validateInvoice } from '../src/utils/billing.js'

test('calculates consultation and additional charges with discount and tax in cents', () => {
  const items = [
    { description: 'Consultation', quantity: 1, rate: 500 },
    { description: 'Lab test', quantity: 2, rate: 250.75 },
    { description: 'Medicine', quantity: 1, rate: 99.5 },
  ]

  assert.deepEqual(calculateInvoiceTotals(items, 50, 18), {
    subtotal: 1101,
    discount: 50,
    tax: 189.18,
    total: 1240.18,
  })
  assert.equal(validateInvoice(items, 50, 18), '')
})

test('rounds half-paisa tax up to the next paisa', () => {
  assert.deepEqual(calculateInvoiceTotals([
    { description: 'Small charge', quantity: 1, rate: 0.05 },
  ], 0, 10), {
    subtotal: 0.05,
    discount: 0,
    tax: 0.01,
    total: 0.06,
  })
})

test('keeps the preview safe while a fractional quantity is being entered', () => {
  assert.deepEqual(calculateInvoiceTotals([
    { description: 'Consultation', quantity: '1.25', rate: '500' },
  ], 0, 18), {
    subtotal: 0,
    discount: 0,
    tax: 0,
    total: 0,
  })
})

test('rejects invalid quantities, amounts, discounts, and tax precision', () => {
  const item = { description: 'Consultation', quantity: 1, rate: 500 }

  assert.match(validateInvoice([{ ...item, quantity: 1.5 }], 0, 0), /whole-number quantity/)
  assert.match(validateInvoice([{ ...item, rate: 500.001 }], 0, 0), /up to two decimal places/)
  assert.match(validateInvoice([item], 501, 0), /Discount cannot be greater/)
  assert.match(validateInvoice([item], 0, 18.001), /no more than two decimal places/)
  assert.match(validateInvoice([item], 0, 101), /between 0% and 100%/)
})

test('summarizes paid and outstanding invoice totals from their line items', () => {
  assert.equal(sumInvoiceTotals([
    { items: [{ description: 'Consultation', quantity: 1, rate: 500 }], discount: 0, taxRate: 18 },
    { items: [{ description: 'Lab test', quantity: 2, rate: 75.5 }], discount: 10, taxRate: 5 },
  ]), 738.05)
})

test('accepts a saved consultation invoice with a calendar date', () => {
  const invoice = {
    id: 'INV-20261224-TEST',
    patientId: 'FH-10982',
    patientName: 'Olivia Mitchell',
    doctorId: 'DR-1001',
    doctorName: 'Dr. Sarah Collins',
    invoiceDate: '2026-12-24',
    dueDate: '',
    status: 'Unpaid',
    items: [{ description: 'Consultation', quantity: 1, rate: 500.25, kind: 'consultation' }],
  }

  assert.equal(isInvoiceRecord(invoice), true)
  assert.equal(isInvoiceRecord({ ...invoice, taxRate: 18.001 }), false)
  assert.equal(isInvoiceRecord({ ...invoice, items: [{ ...invoice.items[0], rate: null }] }), false)

  const legacyInvoice = { ...invoice }
  delete legacyInvoice.doctorId
  delete legacyInvoice.doctorName
  assert.equal(isInvoiceRecord(legacyInvoice), true)
})
