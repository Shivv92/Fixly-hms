import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSettings } from '../context/useAppSettings.js'
import '../styles/billing.css'
import { formatRupees, formatRupeesForPdf } from '../utils/currency.js'
import { calculateInvoiceTotals, sumInvoiceTotals, validateInvoice } from '../utils/billing.js'
import { isDoctorRecord, isInvoiceRecord, isPatientRecord, readRecordArray, writeRecordArray } from '../data/recordStorage.js'

const invoiceStorageKey = 'fixly-hms-invoices'
const patientStorageKey = 'fixly-hms-patients'
const doctorStorageKey = 'fixly-hms-doctors'
const localToday = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const newInvoiceId = () => `INV-${localToday().replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
const currentTimestamp = () => new Date().toISOString()
const newItem = () => ({ description: '', quantity: '1', rate: '', kind: 'other' })
const emptyForm = (patientId = '', defaultTaxRate = '0') => ({
  patientId,
  doctorId: '',
  doctorName: '',
  invoiceDate: localToday(),
  dueDate: '',
  discount: '0',
  taxRate: defaultTaxRate,
  status: 'Unpaid',
  notes: '',
  items: [newItem()],
})

function validConsultationFee(value) {
  if (value === '' || value === null || value === undefined || (typeof value === 'string' && !value.trim())) return false
  const fee = Number(value)
  const cents = Math.round(fee * 100)
  return Number.isFinite(fee)
    && fee >= 0
    && Number.isSafeInteger(cents)
    && Math.abs(fee * 100 - cents) < 1e-7
}

function doctorNeedsFeeReview(doctor) {
  return doctor.feeReviewRequired || doctor.feeCurrency !== 'INR' || !validConsultationFee(doctor.fees)
}

function localDate(date) {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

function invoiceFileName(invoice) {
  const id = String(invoice.id).replace(/[^a-z0-9_-]/gi, '-')
  const patient = String(invoice.patientName).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
  return `${id}-${patient || 'patient'}.pdf`
}

async function buildInvoicePdf(invoice, settings) {
  const { jsPDF } = await import('jspdf')
  const document = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = document.internal.pageSize.getWidth()
  const pageHeight = document.internal.pageSize.getHeight()
  const margin = 16
  const right = pageWidth - margin
  let y = 22

  const drawTableHeader = () => {
    document.setFillColor(232, 247, 245)
    document.rect(margin, y, pageWidth - margin * 2, 9, 'F')
    document.setFont('helvetica', 'bold')
    document.setFontSize(9)
    document.setTextColor(34, 69, 78)
    document.text('Description', margin + 3, y + 6)
    document.text('Qty', 130, y + 6, { align: 'right' })
    document.text('Rate', 160, y + 6, { align: 'right' })
    document.text('Amount', right - 3, y + 6, { align: 'right' })
    y += 12
  }

  const drawTotals = () => {
    const totals = calculateInvoiceTotals(invoice.items, invoice.discount, invoice.taxRate)
    const labelX = right - 63
    const amountX = right
    const rows = [
      ['Subtotal', totals.subtotal],
      ['Discount', -totals.discount],
      [`Tax (${Number(invoice.taxRate) || 0}%)`, totals.tax],
    ]
    document.setFont('helvetica', 'normal')
    document.setFontSize(9)
    document.setTextColor(76, 97, 106)
    rows.forEach(([label, amount]) => {
      y += 6
      document.text(label, labelX, y)
      document.text(formatRupeesForPdf(amount), amountX, y, { align: 'right' })
    })
    y += 4
    document.setDrawColor(154, 190, 188)
    document.line(labelX, y, right, y)
    y += 8
    document.setFont('helvetica', 'bold')
    document.setFontSize(12)
    document.setTextColor(21, 94, 91)
    document.text('Total due', labelX, y)
    document.text(formatRupeesForPdf(totals.total), amountX, y, { align: 'right' })
  }

  document.setFont('helvetica', 'bold')
  document.setFontSize(20)
  document.setTextColor(19, 84, 89)
  const hospitalName = settings.hospitalName || 'Fixly Hospital'
  const titleX = margin + (settings.hospitalLogo ? 18 : 0)
  if (settings.hospitalLogo) document.addImage(settings.hospitalLogo, 'PNG', margin, y - 11, 14, 14)
  const titleLines = document.splitTextToSize(hospitalName, right - titleX - 40)
  document.text(titleLines, titleX, y)
  document.setFont('helvetica', 'normal')
  document.setFontSize(9)
  document.setTextColor(91, 112, 121)
  document.text('PATIENT INVOICE', right, y, { align: 'right' })
  y += Math.max(9, titleLines.length * 7, settings.hospitalLogo ? 14 : 0)
  document.setFontSize(9)
  document.setFont('helvetica', 'normal')
  const hospitalDetails = [settings.address, settings.phone && `Phone: ${settings.phone}`, settings.email && `Email: ${settings.email}`].filter(Boolean)
  hospitalDetails.forEach((detail) => {
    const lines = document.splitTextToSize(detail, pageWidth - margin * 2)
    document.text(lines, margin, y)
    y += lines.length * 4
  })
  y += hospitalDetails.length ? 3 : 0
  document.text(`Invoice: ${invoice.id}`, margin, y)
  document.text(`Status: ${invoice.status}`, right, y, { align: 'right' })
  y += 5
  document.text(`Invoice date: ${localDate(invoice.invoiceDate)}`, margin, y)
  document.text(`Due date: ${localDate(invoice.dueDate)}`, right, y, { align: 'right' })
  y += 10
  document.setDrawColor(219, 232, 231)
  document.line(margin, y, right, y)
  y += 8

  document.setFont('helvetica', 'bold')
  document.setFontSize(10)
  document.setTextColor(37, 61, 71)
  document.text('Bill to', margin, y)
  y += 6
  document.setFont('helvetica', 'normal')
  document.setFontSize(9)
  document.setTextColor(76, 97, 106)
  document.text(invoice.patientName, margin, y)
  y += 5
  document.text(`Patient ID: ${invoice.patientId}`, margin, y)
  y += 5
  if (invoice.doctorName) {
    document.text(`Consulting doctor: ${invoice.doctorName}`, margin, y)
    y += 5
  }
  if (invoice.phone) {
    document.text(`Phone: ${invoice.phone}`, margin, y)
    y += 5
  }
  if (invoice.email) {
    document.text(`Email: ${invoice.email}`, margin, y)
    y += 5
  }
  if (invoice.address) {
    const addressLines = document.splitTextToSize(`Address: ${invoice.address}`, pageWidth - margin * 2)
    document.text(addressLines, margin, y)
    y += addressLines.length * 4
  }
  y += 5
  drawTableHeader()

  document.setFont('helvetica', 'normal')
  document.setFontSize(9)
  document.setTextColor(61, 79, 87)
  invoice.items.forEach((item) => {
    const descriptionLines = document.splitTextToSize(item.description, 88)
    const rowHeight = Math.max(8, descriptionLines.length * 4.5)
    if (y + rowHeight > pageHeight - 22) {
      document.addPage()
      y = 18
      drawTableHeader()
      document.setFont('helvetica', 'normal')
      document.setFontSize(9)
      document.setTextColor(61, 79, 87)
    }
    document.text(descriptionLines, margin + 3, y + 4)
    document.text(String(item.quantity), 130, y + 4, { align: 'right' })
    document.text(formatRupeesForPdf(item.rate), 160, y + 4, { align: 'right' })
    document.text(formatRupeesForPdf(Number(item.quantity) * Number(item.rate)), right - 3, y + 4, { align: 'right' })
    y += rowHeight
    document.setDrawColor(233, 239, 239)
    document.line(margin, y, right, y)
    y += 2
  })

  if (y + 45 > pageHeight - 12) {
    document.addPage()
    y = 18
  }
  drawTotals()
  if (invoice.notes) {
    y += 13
    if (y > pageHeight - 18) {
      document.addPage()
      y = 18
    }
    document.setFont('helvetica', 'bold')
    document.setFontSize(9)
    document.setTextColor(37, 61, 71)
    document.text('Notes', margin, y)
    y += 5
    document.setFont('helvetica', 'normal')
    document.setTextColor(76, 97, 106)
    document.text(document.splitTextToSize(invoice.notes, pageWidth - margin * 2), margin, y)
  }
  document.setFontSize(8)
  document.setTextColor(130, 146, 151)
  const footer = settings.invoiceFooter || `Generated by ${settings.hospitalName || 'Fixly Hospital'}. Please contact the hospital for billing questions.`
  const footerLines = document.splitTextToSize(footer, pageWidth - margin * 2)
  document.text(footerLines, margin, pageHeight - 10 - (footerLines.length - 1) * 4)
  return document.output('blob')
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function BillingPage() {
  const { settings } = useAppSettings()
  const [patientCollection] = useState(() => readRecordArray(patientStorageKey, [], isPatientRecord))
  const [doctorCollection] = useState(() => readRecordArray(doctorStorageKey, [], isDoctorRecord))
  const [initialInvoices] = useState(() => readRecordArray(invoiceStorageKey, [], isInvoiceRecord))
  const [patients] = useState(patientCollection.records)
  const doctors = useMemo(() => doctorCollection.error
    ? []
    : doctorCollection.records.map((doctor) => ({ ...doctor, feeReviewRequired: doctorNeedsFeeReview(doctor) })), [doctorCollection])
  const [invoices, setInvoices] = useState(() => initialInvoices.records.map((invoice) => {
    const previousCurrency = invoice.currency && invoice.currency !== 'INR' ? invoice.currency : invoice.previousCurrency
    return {
      ...invoice,
      currency: 'INR',
      ...(previousCurrency && previousCurrency !== 'INR' ? { previousCurrency, currencyReviewRequired: true } : {}),
    }
  }))
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [patientSearch, setPatientSearch] = useState('')
  const [showPatientResults, setShowPatientResults] = useState(false)
  const [form, setForm] = useState(() => emptyForm(patients[0]?.id || '', settings.defaultTaxRate))
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState([patientCollection.error, initialInvoices.error].filter(Boolean).join(' '))

  const filteredInvoices = useMemo(() => invoices
    .filter((invoice) => `${invoice.id} ${invoice.patientName} ${invoice.patientId} ${invoice.doctorName || ''}`.toLowerCase().includes(query.toLowerCase()))
    .filter((invoice) => statusFilter === 'All' || invoice.status === statusFilter)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [invoices, query, statusFilter])
  const invoiceSummary = useMemo(() => {
    const paidInvoices = []
    const outstandingInvoices = []
    const currencyReviewInvoices = []
    for (const invoice of invoices) {
      if (invoice.currencyReviewRequired) currencyReviewInvoices.push(invoice)
      else if (invoice.status === 'Paid') paidInvoices.push(invoice)
      else outstandingInvoices.push(invoice)
    }
    return {
      paidInvoices,
      outstandingInvoices,
      currencyReviewInvoices,
      paidTotal: sumInvoiceTotals(paidInvoices),
      outstandingTotal: sumInvoiceTotals(outstandingInvoices),
    }
  }, [invoices])
  const { paidInvoices, outstandingInvoices, currencyReviewInvoices, paidTotal, outstandingTotal } = invoiceSummary
  const patientsWithSearchMatch = useMemo(() => patients
    .filter((patient) => `${patient.name} ${patient.id} ${patient.phone || ''}`.toLowerCase().includes(patientSearch.trim().toLowerCase()))
    .slice(0, 8), [patients, patientSearch])
  const selectedPatient = useMemo(() => patients.find((patient) => patient.id === form.patientId), [patients, form.patientId])
  const reviewableDoctors = useMemo(() => doctors.filter((doctor) => doctor.feeReviewRequired), [doctors])
  const totals = calculateInvoiceTotals(form.items, form.discount, form.taxRate)
  const discountDisplay = totals.discount > 0 ? `−${formatRupees(totals.discount)}` : formatRupees(0)

  const persistInvoices = async (nextInvoices) => {
    if (patientCollection.error || initialInvoices.error) {
      setError([patientCollection.error, initialInvoices.error].filter(Boolean).join(' '))
      return false
    }
    try {
      await writeRecordArray(invoiceStorageKey, nextInvoices)
      setInvoices(nextInvoices)
      setError('')
      return true
    } catch (storageError) {
      console.error('Unable to save invoices to local storage.', storageError)
      setError('Could not save this invoice in this browser. Check available storage and try again.')
      return false
    }
  }

  const openNewInvoice = () => {
    setError('')
    setFeedback('')
    setEditingId('')
    setPatientSearch('')
    setShowPatientResults(false)
    setForm(emptyForm(patients[0]?.id || '', settings.defaultTaxRate))
    setDialogOpen(true)
  }

  const openEditInvoice = (invoice) => {
    setError('')
    setFeedback('')
    setEditingId(invoice.id)
    setPatientSearch('')
    setShowPatientResults(false)
    setForm({
      patientId: invoice.patientId,
      doctorId: invoice.doctorId || '',
      doctorName: invoice.doctorName || '',
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || '',
      discount: String(invoice.discount || 0),
      taxRate: String(invoice.taxRate || 0),
      status: invoice.status,
      notes: invoice.notes || '',
      items: invoice.items.map((item) => ({ description: item.description, quantity: String(item.quantity), rate: String(item.rate), kind: item.kind || 'other' })),
    })
    setDialogOpen(true)
  }

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const updateDoctor = (event) => {
    const doctorId = event.target.value
    if (!doctorId) {
      setForm((current) => {
        const items = current.items.filter((item) => item.kind !== 'consultation')
        return {
          ...current,
          doctorId: '',
          doctorName: '',
          items: items.length ? items : [newItem()],
        }
      })
      setError('')
      return
    }

    const doctor = doctors.find((item) => item.id === doctorId)
    if (!doctor || doctor.feeReviewRequired) {
      setError('Edit this doctor profile and save a valid consultation fee in rupees before selecting them.')
      return
    }

    setForm((current) => {
      const consultationItem = {
        description: `Consultation - ${doctor.name}`,
        quantity: '1',
        rate: String(doctor.fees),
        kind: 'consultation',
      }
      const oldIndex = current.items.findIndex((item) => item.kind === 'consultation')
      let items = current.items.filter((item) => item.kind !== 'consultation')
      if (oldIndex < 0 && items.length === 1 && !items[0].description.trim() && items[0].rate === '') {
        items = []
      }
      items.splice(oldIndex < 0 ? items.length : Math.min(oldIndex, items.length), 0, consultationItem)
      return { ...current, doctorId: doctor.id, doctorName: doctor.name, items }
    })
    setError('')
  }
  const updateItem = (index, event) => setForm((current) => ({
    ...current,
    items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [event.target.name]: event.target.value } : item),
  }))
  const addItem = () => setForm((current) => ({ ...current, items: [...current.items, newItem()] }))
  const removeItem = (index) => setForm((current) => ({
    ...current,
    items: current.items.length === 1
      ? current.items
      : current.items.filter((_, itemIndex) => itemIndex !== index),
  }))

  const saveInvoice = async (event) => {
    event.preventDefault()
    const patient = patients.find((item) => item.id === form.patientId)
    if (!patient) {
      setError('Select a patient before saving the invoice.')
      return
    }
    const currentInvoice = invoices.find((invoice) => invoice.id === editingId)
    const doctor = doctors.find((item) => item.id === form.doctorId)
    const preservingSavedDoctor = Boolean(currentInvoice && form.doctorId && form.doctorId === currentInvoice.doctorId)
    if (form.doctorId && !doctor && !preservingSavedDoctor) {
      setError('Select a doctor from the saved doctor list, or clear the doctor field.')
      return
    }
    if (doctor?.feeReviewRequired && !preservingSavedDoctor) {
      setError('Edit this doctor profile and save a valid consultation fee in rupees before using it on an invoice.')
      return
    }
    if (doctor && !doctor.feeReviewRequired && !preservingSavedDoctor) {
      const consultationItem = form.items.find((item) => item.kind === 'consultation')
      if (!consultationItem || Number(consultationItem.quantity) !== 1 || Number(consultationItem.rate) !== Number(doctor.fees)) {
        setError('The consultation line must match the selected doctor’s saved fee. Re-select the doctor to refresh it.')
        return
      }
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.invoiceDate) || (form.dueDate && form.dueDate < form.invoiceDate)) {
      setError('Enter a valid invoice date and a due date that is not before the invoice date.')
      return
    }
    const validationError = validateInvoice(form.items, form.discount, form.taxRate)
    if (validationError) {
      setError(validationError)
      return
    }
    const invoiceItems = form.items.map((item) => ({
      description: item.description.trim(),
      quantity: Number(item.quantity),
      rate: Number(item.rate),
      ...(item.kind === 'consultation' ? { kind: 'consultation' } : {}),
    }))
    const invoiceTotals = calculateInvoiceTotals(invoiceItems, form.discount, form.taxRate)
    const invoice = {
      id: editingId || newInvoiceId(),
      patientId: patient.id,
      patientName: patient.name,
      doctorId: doctor?.id || (preservingSavedDoctor ? currentInvoice.doctorId : ''),
      doctorName: doctor?.name || (preservingSavedDoctor ? currentInvoice.doctorName : ''),
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      invoiceDate: form.invoiceDate,
      dueDate: form.dueDate,
      currency: 'INR',
      items: invoiceItems,
      discount: invoiceTotals.discount,
      taxRate: Number(form.taxRate) || 0,
      tax: invoiceTotals.tax,
      subtotal: invoiceTotals.subtotal,
      total: invoiceTotals.total,
      status: form.status,
      notes: form.notes.trim(),
      createdAt: currentInvoice?.createdAt || currentTimestamp(),
      updatedAt: currentTimestamp(),
    }
    const nextInvoices = editingId
      ? invoices.map((item) => item.id === editingId ? invoice : item)
      : [invoice, ...invoices]
    if (await persistInvoices(nextInvoices)) {
      setDialogOpen(false)
      setFeedback(`${editingId ? 'Invoice updated' : 'Invoice created'}: ${invoice.id}`)
    }
  }

  const setPaid = async (invoice) => {
    const nextInvoices = invoices.map((item) => item.id === invoice.id ? { ...item, status: 'Paid', paidAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : item)
    if (await persistInvoices(nextInvoices)) setFeedback(`${invoice.id} marked as paid.`)
  }

  const downloadInvoice = async (invoice) => {
    if (invoice.currencyReviewRequired) {
      setError(`This older invoice was in ${invoice.previousCurrency}. Edit and confirm its amount in rupees before downloading.`)
      return
    }
    try {
      downloadBlob(await buildInvoicePdf(invoice, settings), invoiceFileName(invoice))
      setFeedback(`${invoice.id} PDF downloaded.`)
      setError('')
    } catch (pdfError) {
      console.error('Unable to generate the invoice PDF.', pdfError)
      setError('The PDF could not be generated. Please try again.')
    }
  }

  const shareInvoice = async (invoice) => {
    if (invoice.currencyReviewRequired) {
      setError(`This older invoice was in ${invoice.previousCurrency}. Edit and confirm its amount in rupees before sharing.`)
      return
    }
    try {
      const file = new File([await buildInvoicePdf(invoice, settings)], invoiceFileName(invoice), { type: 'application/pdf' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${settings.hospitalName} · Invoice ${invoice.id}`, text: `${settings.hospitalName}\nInvoice for ${invoice.patientName}${invoice.doctorName ? ` · ${invoice.doctorName}` : ''}` })
        setFeedback(`${invoice.id} shared.`)
      } else {
        downloadBlob(file, file.name)
        setFeedback('PDF downloaded. Attach it in WhatsApp, email, or another sharing app.')
      }
      setError('')
    } catch (shareError) {
      if (shareError?.name === 'AbortError') return
      console.error('Unable to share the invoice PDF.', shareError)
      setError('The PDF could not be shared. Use Download PDF and attach it in your sharing app.')
    }
  }

  return <section className="billing-page">
    <div className="page-heading">
      <div><p className="eyebrow">PATIENT BILLING</p><h1>Billing</h1><p>Create itemized invoices and share patient-ready PDF bills.</p></div>
      <button className="primary-button" onClick={openNewInvoice} disabled={patients.length === 0}>+ Create invoice</button>
    </div>
    <div className="billing-notice"><strong>Private & backend-free:</strong> Invoices are saved in this browser only. Enter your actual service charges; PDFs are generated on your device.</div>
    {error && !dialogOpen && <div className="billing-message error" role="alert">{error}</div>}
    {feedback && !error && <div className="billing-message" role="status">{feedback}</div>}
    {doctorCollection.error && <div className="billing-message error" role="alert">{doctorCollection.error} Doctor selection is unavailable; you can still create an invoice for other charges.</div>}
    {currencyReviewInvoices.length > 0 && <div className="billing-message error" role="alert">Older invoices entered in {Array.from(new Set(currencyReviewInvoices.map((invoice) => invoice.previousCurrency))).join(', ')} are now displayed in rupees without exchange conversion. Edit and confirm each amount before sharing its PDF.</div>}
    {patients.length === 0 && <div className="billing-message error">No patient records found. <Link to="/patients">Add a patient</Link> before creating an invoice.</div>}
    <div className="billing-summary">
      <article className="panel billing-stat"><span>Total invoices</span><strong>{invoices.length}</strong><small>Saved in this browser</small></article>
      <article className="panel billing-stat"><span>Paid</span><strong>{formatRupees(paidTotal)}</strong><small>{paidInvoices.length} invoices</small></article>
      <article className="panel billing-stat"><span>Outstanding</span><strong>{formatRupees(outstandingTotal)}</strong><small>{outstandingInvoices.length} unpaid</small></article>
    </div>
    <article className="panel invoice-directory">
      <div className="directory-toolbar billing-toolbar">
        <div className="directory-count"><strong>Invoices</strong><span>{invoices.length} saved bills</span></div>
        <div className="billing-filters">
          <label className="directory-search"><span>⌕</span><input aria-label="Search invoices" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search patient or invoice..." /></label>
          <select aria-label="Filter invoices by payment status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Unpaid</option><option>Paid</option></select>
        </div>
      </div>
      <div className="table-wrap">
        <table className="invoice-table">
          <thead><tr><th>Invoice</th><th>Patient</th><th>Doctor</th><th>Invoice date</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filteredInvoices.map((invoice) => <tr key={invoice.id}>
            <td><strong>{invoice.id}</strong></td>
            <td><div className="invoice-patient"><strong>{invoice.patientName}</strong><small>{invoice.patientId}</small></div></td>
            <td>{invoice.doctorName || '—'}</td>
            <td>{localDate(invoice.invoiceDate)}</td>
            <td><strong>{invoice.currencyReviewRequired ? 'Review INR amount' : formatRupees(calculateInvoiceTotals(invoice.items, invoice.discount, invoice.taxRate).total)}</strong></td>
            <td><span className={`invoice-status ${invoice.status.toLowerCase()}`}>{invoice.status}</span></td>
            <td><div className="invoice-actions">
              <button onClick={() => downloadInvoice(invoice)} disabled={invoice.currencyReviewRequired} title={invoice.currencyReviewRequired ? 'Review and save the rupee amount before export' : ''}>Download PDF</button>
              <button onClick={() => shareInvoice(invoice)} disabled={invoice.currencyReviewRequired} title={invoice.currencyReviewRequired ? 'Review and save the rupee amount before sharing' : ''}>Share</button>
              <button onClick={() => openEditInvoice(invoice)}>Edit</button>
              {invoice.status !== 'Paid' && <button className="mark-paid" onClick={() => setPaid(invoice)} disabled={invoice.currencyReviewRequired} title={invoice.currencyReviewRequired ? 'Review the rupee amount first' : ''}>Mark paid</button>}
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
      {filteredInvoices.length === 0 && <div className="invoice-empty">{invoices.length ? 'No invoices match your search or filter.' : 'No invoices yet. Create an invoice to get started.'}</div>}
    </article>
    {dialogOpen && <div className="billing-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false) }}>
      <form className="billing-dialog" role="dialog" aria-modal="true" onSubmit={saveInvoice} aria-labelledby="billing-dialog-title">
        <div className="billing-dialog-heading"><div><p className="eyebrow">PATIENT INVOICE</p><h2 id="billing-dialog-title">{editingId ? 'Edit invoice' : 'Create invoice'}</h2><p>Itemize each service, medicine, test, or other charge.</p></div><button type="button" className="billing-close" aria-label="Close invoice form" onClick={() => setDialogOpen(false)}>×</button></div>
        {error && <div className="billing-message error" role="alert">{error}</div>}
        <div className="billing-form-grid">
          <div className="billing-wide billing-patient-picker">
            <label htmlFor="billing-patient-search">Search patient by name or ID</label>
            <input id="billing-patient-search" value={patientSearch} onFocus={() => setShowPatientResults(true)} onChange={(event) => { setPatientSearch(event.target.value); setShowPatientResults(true); setForm((current) => ({ ...current, patientId: '' })) }} placeholder="Type a patient name or ID..." autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showPatientResults} aria-controls="billing-patient-results" required={!form.patientId} />
            {showPatientResults && <div id="billing-patient-results" className="billing-patient-results" role="listbox">
              {patientsWithSearchMatch.map((patient) => <button type="button" role="option" aria-selected={patient.id === form.patientId} key={patient.id} onClick={() => { setForm((current) => ({ ...current, patientId: patient.id })); setPatientSearch(''); setShowPatientResults(false) }}><strong>{patient.name}</strong><span>{patient.id}{patient.phone ? ` · ${patient.phone}` : ''}</span></button>)}
              {patientsWithSearchMatch.length === 0 && <p>No matching patient. <Link to="/patients">Add a patient record</Link>.</p>}
            </div>}
            <p className="billing-selected-patient">{selectedPatient ? <>Selected: <strong>{selectedPatient.name} · {selectedPatient.id}</strong></> : 'Choose a patient from the search results.'}</p>
          </div>
          <label>Invoice date<input name="invoiceDate" type="date" value={form.invoiceDate} onChange={updateForm} required /></label>
          <label>Due date<input name="dueDate" type="date" value={form.dueDate} onChange={updateForm} /></label>
          <label>Payment status<select name="status" value={form.status} onChange={updateForm}><option>Unpaid</option><option>Paid</option></select></label>
          <label className="billing-doctor-picker">Consulting doctor (optional)
            <select name="doctorId" value={form.doctorId} onChange={updateDoctor}>
              <option value="">No doctor / other charges only</option>
              {form.doctorId && !doctors.some((doctor) => doctor.id === form.doctorId) && <option value={form.doctorId}>{form.doctorName || 'Saved doctor'} (saved on this invoice)</option>}
              {doctors.map((doctor) => <option value={doctor.id} key={doctor.id} disabled={doctor.feeReviewRequired}>{doctor.name}{doctor.feeReviewRequired ? ' — fee needs review' : ` — ${formatRupees(doctor.fees)}`}</option>)}
            </select>
          </label>
        </div>
        {(reviewableDoctors.length > 0 || doctorCollection.error) && <p className="billing-doctor-note">{doctorCollection.error ? 'Doctor records could not be verified. Other invoice charges can still be saved.' : `${reviewableDoctors.length} doctor fee(s) need review in Doctor Management before they can be added to a new invoice. Saved sample amounts are not converted.`}</p>}
        {invoices.find((invoice) => invoice.id === editingId)?.currencyReviewRequired && <div className="billing-message error">This invoice was entered in {invoices.find((invoice) => invoice.id === editingId).previousCurrency}. Update or confirm the rates in rupees before saving.</div>}
        <div className="billing-items-heading"><div><h3>Bill items</h3><p>{form.doctorId ? 'Consultation is auto-filled from the selected doctor. Add any other charges here.' : 'Enter the actual charges for this patient.'}</p></div><button type="button" className="billing-add-item" onClick={addItem}>+ Add item</button></div>
        <div className="billing-line-items">
          {form.items.map((item, index) => <div className="billing-line-item" key={index}>
            <label className="line-description">Description<input name="description" value={item.description} onChange={(event) => updateItem(index, event)} placeholder="Consultation, lab test, medicine..." readOnly={item.kind === 'consultation'} required /></label>
            <label>Qty<input name="quantity" type="number" min="1" step="1" value={item.quantity} onChange={(event) => updateItem(index, event)} readOnly={item.kind === 'consultation'} required /></label>
            <label>Rate (₹)<input name="rate" type="number" min="0" step="0.01" value={item.rate} onChange={(event) => updateItem(index, event)} placeholder="0.00" readOnly={item.kind === 'consultation'} required /></label>
            <strong className="line-total">{formatRupees(calculateInvoiceTotals([item], 0, 0).subtotal)}</strong>
            <button type="button" className="remove-line" aria-label={`Remove ${item.description || 'bill item'}`} onClick={() => removeItem(index)} disabled={form.items.length === 1 || item.kind === 'consultation'}>×</button>
          </div>)}
        </div>
        <div className="billing-adjustments">
          <label>Discount amount (₹)<input name="discount" type="number" min="0" max={totals.subtotal} step="0.01" value={form.discount} onChange={updateForm} /></label>
          <label>Tax rate (%)<input name="taxRate" type="number" min="0" max="100" step="0.01" value={form.taxRate} onChange={updateForm} /></label>
          <div className="billing-total-box"><p><span>Subtotal</span><strong>{formatRupees(totals.subtotal)}</strong></p><p><span>Discount</span><strong>{discountDisplay}</strong></p><p><span>Tax</span><strong>{formatRupees(totals.tax)}</strong></p><p className="grand-total"><span>Total due</span><strong>{formatRupees(totals.total)}</strong></p></div>
        </div>
        <label className="billing-notes">Notes (optional)<textarea name="notes" value={form.notes} onChange={updateForm} rows="2" placeholder="Payment instructions or other details for the patient" /></label>
        <div className="billing-dialog-actions"><button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button type="submit" className="primary-button">{editingId ? 'Save changes' : 'Save invoice'}</button></div>
      </form>
    </div>}
  </section>
}

export default BillingPage
