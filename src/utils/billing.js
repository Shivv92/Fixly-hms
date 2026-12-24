const asNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const toCents = (value) => {
  if (value === '' || value === null || value === undefined || (typeof value === 'string' && !value.trim())) return null
  const number = asNumber(value)
  if (number === null || number < 0) return null
  const scaled = number * 100
  const cents = Math.round(scaled)
  return Math.abs(scaled - cents) < 1e-7 && Number.isSafeInteger(cents) ? cents : null
}

export function calculateInvoiceTotals(items, discount, taxRate) {
  const subtotalCents = items.reduce((sum, item) => {
    const quantity = asNumber(item.quantity)
    const rateCents = toCents(item.rate)
    if (quantity === null || !Number.isSafeInteger(quantity) || quantity < 0 || rateCents === null) return sum
    const lineCents = rateCents * quantity
    return Number.isSafeInteger(lineCents) && Number.isSafeInteger(sum + lineCents)
      ? sum + lineCents
      : sum
  }, 0)
  const rawDiscountCents = toCents(discount) ?? 0
  const discountCents = Math.min(rawDiscountCents, subtotalCents)
  const taxableCents = subtotalCents - discountCents
  const rawTaxRate = asNumber(taxRate) ?? 0
  const safeTaxRate = Math.min(Math.max(rawTaxRate, 0), 100)
  const taxBasisPoints = Math.round(safeTaxRate * 100)
  const taxCents = Number((BigInt(taxableCents) * BigInt(taxBasisPoints) + 5000n) / 10000n)

  return {
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    tax: taxCents / 100,
    total: (taxableCents + taxCents) / 100,
  }
}

export function validateInvoice(items, discount, taxRate) {
  if (!items.length) return 'Add at least one charge.'
  for (const item of items) {
    const quantity = asNumber(item.quantity)
    const rateCents = toCents(item.rate)
    if (typeof item.description !== 'string' || !item.description.trim() || item.rate === '' || quantity === null || !Number.isSafeInteger(quantity) || quantity <= 0 || rateCents === null) {
      return 'Add a description, whole-number quantity, and non-negative rate with up to two decimal places for every charge.'
    }
  }

  const discountCents = discount === '' ? 0 : toCents(discount)
  if (discountCents === null) return 'Discount must be a non-negative amount in rupees.'
  const subtotalCents = items.reduce((sum, item) => sum + toCents(item.rate) * Number(item.quantity), 0)
  if (!Number.isSafeInteger(subtotalCents)) return 'The invoice amount is too large to calculate safely.'
  if (discountCents > subtotalCents) return 'Discount cannot be greater than the invoice subtotal.'

  const rate = taxRate === '' ? null : asNumber(taxRate)
  if (rate === null || rate < 0 || rate > 100) return 'Tax rate must be between 0% and 100%.'
  if (toCents(taxRate) === null) return 'Tax rate must use no more than two decimal places.'
  return ''
}

export function sumInvoiceTotals(invoices) {
  const cents = invoices.reduce((sum, invoice) => {
    const total = calculateInvoiceTotals(invoice.items || [], invoice.discount, invoice.taxRate).total
    return sum + Math.round(total * 100)
  }, 0)
  return cents / 100
}
