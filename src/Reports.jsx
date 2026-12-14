
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Reports() {
  const [data, setData] = useState({
    customers: [],
    vendors: [],
    orders: [],
    expenses: [],
    customerPayments: [],
    vendorPayments: [],
    cashbook: []
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadReports() {
    setLoading(true)
    setMessage('')

    const tables = [
      'customers',
      'vendors',
      'orders',
      'expenses',
      'customer_payments',
      'vendor_payments',
      'cashbook'
    ]

    const results = await Promise.all(
      tables.map(table => supabase.from(table).select('*'))
    )

    const failed = results.find(result => result.error)

    if (failed) {
      setMessage(failed.error.message)
      setLoading(false)
      return
    }

    setData({
      customers: results[0].data || [],
      vendors: results[1].data || [],
      orders: results[2].data || [],
      expenses: results[3].data || [],
      customerPayments: results[4].data || [],
      vendorPayments: results[5].data || [],
      cashbook: results[6].data || []
    })

    setLoading(false)
  }

  useEffect(() => {
    loadReports()
  }, [])

  const sum = (items, field) =>
    items.reduce((total, item) => total + Number(item[field] || 0), 0)

  const sales = sum(data.orders, 'total_amount')
  const orderPaid = sum(data.orders, 'paid_amount')
  const customerReceived = sum(data.customerPayments, 'amount')
  const customerOpening = sum(data.customers, 'opening_balance')

  const customerPending = Math.max(
    0,
    customerOpening + sales - orderPaid - customerReceived
  )

  const vendorOpening = sum(data.vendors, 'opening_balance')
  const vendorPaid = sum(data.vendorPayments, 'amount')
  const vendorPending = Math.max(0, vendorOpening - vendorPaid)

  const expenseTotal = sum(data.expenses, 'amount')

  const cashIncome = sum(
    data.cashbook.filter(item => item.entry_type === 'Income'),
    'amount'
  )

  const cashExpense = sum(
    data.cashbook.filter(item => item.entry_type === 'Expense'),
    'amount'
  )

  const money = value =>
    '₹' + Number(value).toLocaleString('en-IN')

  const cards = [
    ['Total Orders', data.orders.length],
    ['Total Sales', money(sales)],
    ['Customer Pending', money(customerPending)],
    ['Vendor Pending', money(vendorPending)],
    ['Total Expenses', money(expenseTotal)],
    ['Customer Payments', money(customerReceived)],
    ['Vendor Payments', money(vendorPaid)],
    ['Cashbook Balance', money(cashIncome - cashExpense)]
  ]

  return (
    <div className="module">
      <h2>Business Reports</h2>

      {message && <p className="message">{message}</p>}

      {loading ? (
        <p>Loading reports...</p>
      ) : (
        <>
          <div className="dashboard-cards">
            {cards.map(([title, value]) => (
              <div className="card" key={title}>
                <h3>{title}</h3>
                <h2>{value}</h2>
              </div>
            ))}
          </div>

          <h3>Business Overview</h3>
          <p>Total Customers: {data.customers.length}</p>
          <p>Total Vendors: {data.vendors.length}</p>
          <p>Total Orders: {data.orders.length}</p>
          <p>Cashbook Income: {money(cashIncome)}</p>
          <p>Cashbook Expenses: {money(cashExpense)}</p>
        </>
      )}

      <button onClick={loadReports}>Refresh Reports</button>
    </div>
  )
}
