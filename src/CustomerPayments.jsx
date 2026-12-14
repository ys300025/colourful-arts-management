
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function CustomerPayments() {
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])

  const [customerId, setCustomerId] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(
    new Date().getFullYear() + '-' +
    String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
    String(new Date().getDate()).padStart(2, '0')
  )
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [notes, setNotes] = useState('')

  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadData() {
    const [customerResult, orderResult, paymentResult] =
      await Promise.all([
        supabase.from('customers').select('*'),
        supabase.from('orders').select('*'),
        supabase.from('customer_payments')
          .select('*')
          .order('payment_date', { ascending: false })
      ])

    const error =
      customerResult.error ||
      orderResult.error ||
      paymentResult.error

    if (error) {
      setMessage(error.message)
      return
    }

    setCustomers(customerResult.data || [])
    setOrders(orderResult.data || [])
    setPayments(paymentResult.data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  function customerBalance(customer) {
    const orderTotal = orders
      .filter(order => order.customer_id === customer.id)
      .reduce((sum, order) => {
        return sum +
          Number(order.total_amount || 0) -
          Number(order.paid_amount || 0)
      }, 0)

    const paymentTotal = payments
      .filter(payment => payment.customer_id === customer.id)
      .reduce((sum, payment) => {
        return sum + Number(payment.amount || 0)
      }, 0)

    return Number(customer.opening_balance || 0) +
      orderTotal - paymentTotal
  }

  const selectedCustomer = customers.find(
    customer => customer.id === customerId
  )

  const pendingBalance = selectedCustomer
    ? customerBalance(selectedCustomer)
    : 0

  async function savePayment(e) {
    e.preventDefault()

    if (!customerId) {
      setMessage('Please select a customer.')
      return
    }

    if (Number(amount) <= 0) {
      setMessage('Enter a valid payment amount.')
      return
    }

    setBusy(true)
    setMessage('')

    const { error } = await supabase
      .from('customer_payments')
      .insert({
        customer_id: customerId,
        amount: Number(amount),
        payment_method: paymentMethod,
        payment_date: paymentDate,
        notes
      })

    setBusy(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setAmount('')
    setNotes('')
    setMessage('Customer payment saved successfully.')

    await loadData()
  }

  function money(value) {
    return '₹' + Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  const totalReceived = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  )

  const totalPending = customers.reduce(
    (sum, customer) => sum + customerBalance(customer),
    0
  )

  return (
    <section className="customer-page">
      <div className="section-heading">
        <div>
          <h2>Customer Payments</h2>
          <p>Record and track customer payments.</p>
        </div>
        <strong>{payments.length} Payments</strong>
      </div>

      <div className="section-heading">
        <div>
          <h3>Total Received</h3>
          <h2>{money(totalReceived)}</h2>
        </div>
        <div>
          <h3>Total Pending</h3>
          <h2>{money(totalPending)}</h2>
        </div>
      </div>

      <form className="customer-form" onSubmit={savePayment}>
        <h3>Record New Payment</h3>

        <label>Select Customer *</label>
        <select
          value={customerId}
          onChange={e => setCustomerId(e.target.value)}
          required
        >
          <option value="">Choose customer</option>
          {customers.map(customer => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>

        {selectedCustomer && (
          <div className="message">
            Current pending balance: <strong>{money(pendingBalance)}</strong>
            {pendingBalance < 0 && ' (Customer has advance credit)'}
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
          placeholder="Enter amount received"
        />

        <label>Payment Date *</label>
        <input
          type="date"
          value={paymentDate}
          onChange={e => setPaymentDate(e.target.value)}
          required
        />

        <label>Payment Method</label>
        <select
          value={paymentMethod}
          onChange={e => setPaymentMethod(e.target.value)}
        >
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Bank">Bank Transfer</option>
          <option value="Cheque">Cheque</option>
        </select>

        <label>Notes</label>
        <input
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Optional payment details"
        />

        <button className="primary-btn" disabled={busy}>
          {busy ? 'Saving...' : 'Save Payment'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}

      <div className="customer-table">
        <h3>Customer Outstanding Balances</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Pending Balance</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(customer => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.phone || '-'}</td>
                  <td>{money(customerBalance(customer))}</td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan="3">No customers found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="customer-table">
        <h3>Payment History</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => {
                const customer = customers.find(
                  item => item.id === payment.customer_id
                )

                return (
                  <tr key={payment.id}>
                    <td>{payment.payment_date}</td>
                    <td>{customer?.name || 'Unknown'}</td>
                    <td>{money(payment.amount)}</td>
                    <td>{payment.payment_method || '-'}</td>
                    <td>{payment.notes || '-'}</td>
                  </tr>
                )
              })}
              {payments.length === 0 && (
                <tr>
                  <td colSpan="5">No payments recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
