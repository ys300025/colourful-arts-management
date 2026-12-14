
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function VendorPayments() {
  const [vendors, setVendors] = useState([])
  const [payments, setPayments] = useState([])
  const [bills, setBills] = useState([])

  const [vendorId, setVendorId] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadData() {
    const [vendorResult, paymentResult, billResult] = await Promise.all([
      supabase.from('vendors').select('*'),
      supabase.from('vendor_payments').select('*').order('payment_date', { ascending: false }),
      supabase.from('vendor_bills').select('*')
    ])

    const error = vendorResult.error || paymentResult.error || billResult.error

    if (error) {
      setMessage(error.message)
      return
    }

    setVendors(vendorResult.data || [])
    setPayments(paymentResult.data || [])
    setBills(billResult.data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  function money(value) {
    return '₹' + Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  function vendorBalance(vendor) {
    const purchaseTotal = bills
      .filter(bill => String(bill.vendor_id) === String(vendor.id))
      .reduce((sum, bill) => sum + Number(bill.amount || 0), 0)

    const totalPaid = payments
      .filter(payment => String(payment.vendor_id) === String(vendor.id))
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    return Number(vendor.opening_balance || 0) + purchaseTotal - totalPaid
  }

  const selectedVendor = vendors.find(vendor => String(vendor.id) === String(vendorId))
  const pendingBalance = selectedVendor ? vendorBalance(selectedVendor) : 0

  const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const totalPurchases = bills.reduce((sum, bill) => sum + Number(bill.amount || 0), 0)
  const totalPending = vendors.reduce((sum, vendor) => sum + vendorBalance(vendor), 0)

  async function savePayment(e) {
    e.preventDefault()

    if (!vendorId) {
      setMessage('Please select a vendor.')
      return
    }

    if (Number(amount) <= 0) {
      setMessage('Enter a valid payment amount.')
      return
    }

    setBusy(true)
    setMessage('')

    const { error } = await supabase.from('vendor_payments').insert({
      vendor_id: Number(vendorId),
      amount: Number(amount),
      payment_method: paymentMethod,
      payment_date: paymentDate,
      notes: notes.trim() || null
    })

    setBusy(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setAmount('')
    setNotes('')
    setMessage('Vendor payment saved successfully.')
    await loadData()
  }

  return (
    <section className="customer-page">
      <div className="section-heading">
        <div>
          <h2>Vendor Payments</h2>
          <p>Record payments and track vendor balances.</p>
        </div>
        <strong>{payments.length} Payments</strong>
      </div>

      <div className="section-heading">
        <div>
          <h3>Total Purchases</h3>
          <h2>{money(totalPurchases)}</h2>
        </div>
        <div>
          <h3>Total Paid</h3>
          <h2>{money(totalPaid)}</h2>
        </div>
        <div>
          <h3>Total Outstanding</h3>
          <h2>{money(totalPending)}</h2>
        </div>
      </div>

      <form className="customer-form" onSubmit={savePayment}>
        <h3>Record New Vendor Payment</h3>

        <label>Select Vendor *</label>
        <select value={vendorId} onChange={e => setVendorId(e.target.value)} required>
          <option value="">Choose vendor</option>
          {vendors.map(vendor => (
            <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
          ))}
        </select>

        {selectedVendor && (
          <div className="message">
            Current outstanding balance: <strong>{money(pendingBalance)}</strong>
            {pendingBalance < 0 && ' (Advance paid)'}
          </div>
        )}

        <label>Payment Amount (₹) *</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          required
          placeholder="Enter amount paid"
        />

        <label>Payment Date *</label>
        <input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} required />

        <label>Payment Method</label>
        <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Bank">Bank Transfer</option>
          <option value="Cheque">Cheque</option>
        </select>

        <label>Notes</label>
        <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional payment details" />

        <button className="primary-btn" disabled={busy}>
          {busy ? 'Saving...' : 'Save Vendor Payment'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}

      <div className="customer-table">
        <h3>Vendor Outstanding Balances</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Phone</th>
                <th>Opening Balance</th>
                <th>Purchases</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map(vendor => {
                const purchaseTotal = bills
                  .filter(bill => String(bill.vendor_id) === String(vendor.id))
                  .reduce((sum, bill) => sum + Number(bill.amount || 0), 0)

                const paid = payments
                  .filter(payment => String(payment.vendor_id) === String(vendor.id))
                  .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

                const balance = vendorBalance(vendor)

                return (
                  <tr key={vendor.id}>
                    <td>{vendor.name}</td>
                    <td>{vendor.phone || '-'}</td>
                    <td>{money(vendor.opening_balance)}</td>
                    <td>{money(purchaseTotal)}</td>
                    <td>{money(paid)}</td>
                    <td>{money(Math.abs(balance))}</td>
                    <td>{balance > 0 ? 'Payable' : balance < 0 ? 'Advance' : 'Clear'}</td>
                  </tr>
                )
              })}
              {vendors.length === 0 && <tr><td colSpan="7">No vendors found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="customer-table">
        <h3>Vendor Payment History</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => {
                const vendor = vendors.find(item => String(item.id) === String(payment.vendor_id))
                return (
                  <tr key={payment.id}>
                    <td>{payment.payment_date}</td>
                    <td>{vendor?.name || 'Unknown'}</td>
                    <td>{money(payment.amount)}</td>
                    <td>{payment.payment_method || '-'}</td>
                    <td>{payment.notes || '-'}</td>
                  </tr>
                )
              })}
              {payments.length === 0 && <tr><td colSpan="5">No payments recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
