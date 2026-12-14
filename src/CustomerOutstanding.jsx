
import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

export default function CustomerOutstanding() {
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadData() {
    setLoading(true)
    setMessage('')

    const [customerResult, orderResult, paymentResult] =
      await Promise.all([
        supabase.from('customers').select('*'),
        supabase.from('orders').select('*'),
        supabase.from('customer_payments').select('*')
      ])

    const error =
      customerResult.error ||
      orderResult.error ||
      paymentResult.error

    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    setCustomers(customerResult.data || [])
    setOrders(orderResult.data || [])
    setPayments(paymentResult.data || [])
    setLoading(false)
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

  const report = useMemo(() => {
    return customers.map(customer => {
      const customerOrders = orders.filter(
        order => order.customer_id === customer.id
      )

      const customerPayments = payments.filter(
        payment => payment.customer_id === customer.id
      )

      const orderTotal = customerOrders.reduce(
        (sum, order) =>
          sum + Number(order.total_amount || 0),
        0
      )

      const advanceReceived = customerOrders.reduce(
        (sum, order) =>
          sum + Number(order.paid_amount || 0),
        0
      )

      const additionalPayments = customerPayments.reduce(
        (sum, payment) =>
          sum + Number(payment.amount || 0),
        0
      )

      const openingBalance = Number(
        customer.opening_balance || 0
      )

      const balance =
        openingBalance +
        orderTotal -
        advanceReceived -
        additionalPayments

      return {
        ...customer,
        orderCount: customerOrders.length,
        openingBalance,
        orderTotal,
        advanceReceived,
        additionalPayments,
        balance
      }
    })
  }, [customers, orders, payments])

  const filteredReport = report.filter(customer =>
    `${customer.name} ${customer.phone || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const totalPending = report.reduce(
    (sum, customer) =>
      sum + Math.max(0, customer.balance),
    0
  )

  const totalCredit = report.reduce(
    (sum, customer) =>
      sum + Math.max(0, -customer.balance),
    0
  )

  const totalOrders = report.reduce(
    (sum, customer) => sum + customer.orderTotal,
    0
  )

  const totalReceived = report.reduce(
    (sum, customer) =>
      sum + customer.advanceReceived +
      customer.additionalPayments,
    0
  )

  return (
    <section className="customer-page">
      <div className="section-heading">
        <div>
          <h2>Customer Outstanding Report</h2>
          <p>Complete customer balance and collection summary.</p>
        </div>

        <button type="button" onClick={loadData}>
          Refresh Report
        </button>
      </div>

      <div className="section-heading">
        <div>
          <h3>Total Order Value</h3>
          <h2>{money(totalOrders)}</h2>
        </div>

        <div>
          <h3>Total Received</h3>
          <h2>{money(totalReceived)}</h2>
        </div>

        <div>
          <h3>Total Pending</h3>
          <h2>{money(totalPending)}</h2>
        </div>

        <div>
          <h3>Customer Credit</h3>
          <h2>{money(totalCredit)}</h2>
        </div>
      </div>

      {message && <p className="message">{message}</p>}

      <div className="customer-table">
        <h3>Customer-wise Outstanding</h3>

        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search customer name or phone..."
        />

        {loading ? (
          <p>Loading customer balances...</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Orders</th>
                  <th>Opening Balance</th>
                  <th>Order Value</th>
                  <th>Advance</th>
                  <th>Extra Payments</th>
                  <th>Final Balance</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredReport.map(customer => (
                  <tr key={customer.id}>
                    <td>{customer.name}</td>
                    <td>{customer.phone || '-'}</td>
                    <td>{customer.orderCount}</td>
                    <td>{money(customer.openingBalance)}</td>
                    <td>{money(customer.orderTotal)}</td>
                    <td>{money(customer.advanceReceived)}</td>
                    <td>{money(customer.additionalPayments)}</td>
                    <td>{money(Math.abs(customer.balance))}</td>
                    <td>
                      {customer.balance > 0
                        ? 'Pending'
                        : customer.balance < 0
                          ? 'Advance Credit'
                          : 'Clear'}
                    </td>
                  </tr>
                ))}

                {filteredReport.length === 0 && (
                  <tr>
                    <td colSpan="9">No customers found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p>
        Calculation: Opening Balance + Order Value -
        Advance Received - Additional Payments.
      </p>

      <p>
        Important: Additional payments must not also be
        included in the order's paid amount.
      </p>
    </section>
  )
}
