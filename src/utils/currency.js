export function formatRupees(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)
}

export function formatRupeesForPdf(amount) {
  return `INR ${(Number(amount) || 0).toFixed(2)}`
}
