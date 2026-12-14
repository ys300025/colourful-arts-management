
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const money = value =>
  '₹' + Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })

const cardStyle = {
  background: '#fff',
  padding: '22px',
  borderRadius: '14px',
  border: '1px solid #e5e7eb',
  minWidth: 0
}

function Dashboard() {
  const [data, setData] = useState({
    customers: [],
    vendors: [],
    orders: [],
    expenses: [],
    customerPayments: [],
    vendorPayments: []
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        supabase.from('customers').select('*'),
        supabase.from('vendors').select('*'),
        supabase.from('orders').select('*'),
        supabase.from('expenses').select('*'),
        supabase.from('customer_payments').select('*'),
        supabase.from('vendor_payments').select('*')
      ])

      const failed = results.find(result => result.error)

      if (failed) throw failed.error

      setData({
        customers: results[0].data || [],
        vendors: results[1].data || [],
        orders: results[2].data || [],
        expenses: results[3].data || [],
        customerPayments: results[4].data || [],
        vendorPayments: results[5].data || []
      })
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const totalSales = data.orders.reduce(
    (sum, item) => sum + Number(item.total_amount || 0), 0
  )

  const orderPaid = data.orders.reduce(
    (sum, item) => sum + Number(item.paid_amount || 0), 0
  )

  const customerReceived = data.customerPayments.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )

  const totalCollections = orderPaid + customerReceived

  const customerOpening = data.customers.reduce(
    (sum, item) => sum + Number(item.opening_balance || 0), 0
  )

  const customerPending =
    customerOpening + totalSales - totalCollections

  const vendorOpening = data.vendors.reduce(
    (sum, item) => sum + Number(item.opening_balance || 0), 0
  )

  const vendorPaid = data.vendorPayments.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )

  const vendorPending = vendorOpening - vendorPaid

  const expenseTotal = data.expenses.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - index))

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString('en-IN', { month: 'short' }),
      year: date.getFullYear(),
      month: date.getMonth(),
      total: 0
    }
  })

  data.orders.forEach(order => {
    const date = new Date(order.created_at)

    if (Number.isNaN(date.getTime())) return

    const month = months.find(item =>
      item.year === date.getFullYear() &&
      item.month === date.getMonth()
    )

    if (month) month.total += Number(order.total_amount || 0)
  })

  const maxSales = Math.max(...months.map(item => item.total), 1)

  const recentOrders = [...data.orders]
    .sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 5)

  const recentPayments = [...data.customerPayments]
    .sort((a, b) =>
      new Date(b.payment_date) - new Date(a.payment_date)
    )
    .slice(0, 5)

  const cards = [
    { title: 'Total Customers', value: data.customers.length, icon: '👥' },
    { title: 'Total Vendors', value: data.vendors.length, icon: '🏭' },
    { title: 'Total Orders', value: data.orders.length, icon: '📋' },
    { title: 'Total Sales', value: money(totalSales), icon: '📈' },
    { title: 'Customer Collections', value: money(totalCollections), icon: '💰' },
    { title: 'Customer Pending', value: money(customerPending), icon: '⏳' },
    { title: 'Vendor Outstanding', value: money(vendorPending), icon: '🏢' },
    { title: 'Total Expenses', value: money(expenseTotal), icon: '💳' }
  ]

  if (loading) {
    return <div style={{ padding: 30 }}>Loading dashboard...</div>
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div>
          <h2 style={{ margin: 0 }}>Business Overview</h2>
          <p style={{ color: '#64748b' }}>
            Welcome to COLOURFUL ARTS
          </p>
        </div>

        <button
          onClick={loadDashboard}
          style={{
            padding: '11px 18px',
            border: 0,
            borderRadius: 8,
            background: '#172554',
            color: '#fff',
            cursor: 'pointer'
          }}
        >
          ↻ Refresh Data
        </button>
      </div>

      {error && (
        <div style={{
          padding: 15,
          background: '#fee2e2',
          color: '#991b1b',
          borderRadius: 8
        }}>
          {error}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: 15
      }}>
        {cards.map(card => (
          <div key={card.title} style={cardStyle}>
            <div style={{ fontSize: 25 }}>{card.icon}</div>
            <p style={{ color: '#64748b', marginBottom: 8 }}>
              {card.title}
            </p>
            <h2 style={{ margin: 0, color: '#172554', fontSize: 23 }}>
              {card.value}
            </h2>
          </div>
        ))}
      </div>

      <div style={{
        background: '#fff',
        padding: 22,
        border: '1px solid #e5e7eb',
        borderRadius: 14
      }}>
        <h3>Monthly Sales</h3>

        <div style={{
          display: 'flex',
          alignItems: 'end',
          gap: 12,
          height: 190,
          marginTop: 25
        }}>
          {months.map(month => (
            <div key={month.key} style={{
              flex: 1,
              minWidth: 0,
              textAlign: 'center',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'end',
              gap: 8
            }}>
              <small style={{ fontSize: 10, color: '#64748b' }}>
                {money(month.total)}
              </small>

              <div style={{
                width: '100%',
                maxWidth: 55,
                margin: '0 auto',
                height: `${Math.max(month.total / maxSales * 120, 4)}px`,
                background: '#2563eb',
                borderRadius: '6px 6px 0 0'
              }} />

              <small style={{ color: '#64748b' }}>
                {month.label}
              </small>
            </div>
          ))}
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 18
      }}>

        <div style={cardStyle}>
          <h3>Recent Orders</h3>

          {recentOrders.length === 0 && <p>No orders yet.</p>}

          {recentOrders.map(order => (
            <div key={order.id} style={{
              padding: '12px 0',
              borderBottom: '1px solid #eee'
            }}>
              <strong>{order.job_name || 'Order'}</strong>
              <div style={{ color: '#64748b', fontSize: 13 }}>
                {order.status || 'Pending'} · {money(order.total_amount)}
              </div>
            </div>
          ))}
        </div>

        <div style={cardStyle}>
          <h3>Recent Customer Payments</h3>

          {recentPayments.length === 0 && <p>No payments yet.</p>}

          {recentPayments.map(payment => (
            <div key={payment.id} style={{
              padding: '12px 0',
              borderBottom: '1px solid #eee'
            }}>
              <strong>{money(payment.amount)}</strong>
              <div style={{ color: '#64748b', fontSize: 13 }}>
                {payment.payment_method || 'Payment'} · {payment.payment_date || ''}
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}

export default Dashboard
