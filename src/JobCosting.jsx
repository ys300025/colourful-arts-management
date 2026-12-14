
import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

const categories = [
  'Material',
  'Printing',
  'Labour',
  'Machine',
  'Transport',
  'Installation',
  'Other'
]

const today = () => {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

const money = value =>
  '₹' + Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })

export default function JobCosting() {
  const [orders, setOrders] = useState([])
  const [costs, setCosts] = useState([])
  const [selectedOrder, setSelectedOrder] = useState('')
  const [category, setCategory] = useState('Material')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [costDate, setCostDate] = useState(today())
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function loadData() {
    setLoading(true)
    setMessage('')

    try {
      const [orderResult, costResult] = await Promise.all([
        supabase
          .from('orders')
          .select('id, job_name, total_amount, created_at')
          .order('created_at', { ascending: false }),

        supabase
          .from('job_costs')
          .select('*')
          .order('cost_date', { ascending: false })
      ])

      if (orderResult.error) throw orderResult.error
      if (costResult.error) throw costResult.error

      const orderData = orderResult.data || []
      setOrders(orderData)
      setCosts(costResult.data || [])

      if (orderData.length > 0) {
        setSelectedOrder(current =>
          current && orderData.some(order => String(order.id) === current)
            ? current
            : String(orderData[0].id)
        )
      } else {
        setSelectedOrder('')
      }
    } catch (error) {
      setMessage(error.message || 'Unable to load job costing.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const selectedJob = orders.find(
    order => String(order.id) === selectedOrder
  )

  const jobCosts = useMemo(
    () => costs.filter(cost => String(cost.order_id) === selectedOrder),
    [costs, selectedOrder]
  )

  const totalCost = jobCosts.reduce(
    (sum, cost) => sum + Number(cost.amount || 0), 0
  )

  const orderAmount = Number(selectedJob?.total_amount || 0)
  const profit = orderAmount - totalCost
  const profitPercent = orderAmount > 0
    ? (profit / orderAmount) * 100
    : 0

  async function saveCost(e) {
    e.preventDefault()

    if (!selectedOrder) {
      setMessage('Please select an order.')
      return
    }

    if (!amount || Number(amount) <= 0) {
      setMessage('Enter a valid cost amount.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase
        .from('job_costs')
        .insert({
          order_id: Number(selectedOrder),
          cost_category: category,
          description: description.trim(),
          amount: Number(amount),
          cost_date: costDate,
          notes: notes.trim()
        })

      if (error) throw error

      setDescription('')
      setAmount('')
      setNotes('')
      setCostDate(today())
      setCategory('Material')

      setMessage('Job cost saved successfully.')
      await loadData()
    } catch (error) {
      setMessage(error.message || 'Unable to save cost.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteCost(id) {
    if (!window.confirm('Delete this cost entry?')) return

    const { error } = await supabase
      .from('job_costs')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Cost entry deleted.')
      await loadData()
    }
  }

  const cardStyle = {
    background: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color, #e5e7eb)',
    borderRadius: 12,
    padding: 18
  }

  const inputStyle = {
    width: '100%',
    padding: 11,
    border: '1px solid #d1d5db',
    borderRadius: 7,
    boxSizing: 'border-box'
  }

  if (loading) {
    return <div style={{ padding: 25 }}>Loading job costing...</div>
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Job Costing & Actual Profit</h2>
      <p>Track the actual cost and profit of every customer order.</p>

      {message && (
        <p style={{
          padding: 12,
          background: '#eff6ff',
          borderRadius: 8,
          color: '#1d4ed8'
        }}>
          {message}
        </p>
      )}

      <section style={{ ...cardStyle, marginTop: 18 }}>
        <h3>Select Customer Order</h3>

        <select
          value={selectedOrder}
          onChange={e => setSelectedOrder(e.target.value)}
          style={inputStyle}
        >
          <option value="">Select an order</option>
          {orders.map(order => (
            <option key={order.id} value={String(order.id)}>
              #{order.id} - {order.job_name || 'Untitled Job'}
              {' - '}{money(order.total_amount)}
            </option>
          ))}
        </select>

        {orders.length === 0 && (
          <p>No orders found. Add an order first.</p>
        )}
      </section>

      {selectedJob && (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 14,
            marginTop: 18
          }}>
            <div style={cardStyle}>
              <small>Customer Order Amount</small>
              <h2>{money(orderAmount)}</h2>
            </div>

            <div style={cardStyle}>
              <small>Total Job Cost</small>
              <h2>{money(totalCost)}</h2>
            </div>

            <div style={cardStyle}>
              <small>Actual Profit / Loss</small>
              <h2 style={{
                color: profit >= 0 ? '#16a34a' : '#dc2626'
              }}>
                {money(profit)}
              </h2>
            </div>

            <div style={cardStyle}>
              <small>Profit Margin</small>
              <h2 style={{
                color: profit >= 0 ? '#16a34a' : '#dc2626'
              }}>
                {profitPercent.toFixed(2)}%
              </h2>
            </div>
          </div>

          <section style={{ ...cardStyle, marginTop: 20 }}>
            <h3>Add Job Cost</h3>

            <form onSubmit={saveCost}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 14
              }}>
                <label>
                  Cost Category *
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    style={inputStyle}
                  >
                    {categories.map(item => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Description
                  <input
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Example: 10 ft flex material"
                    style={inputStyle}
                  />
                </label>

                <label>
                  Cost Amount (₹) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    style={inputStyle}
                  />
                </label>

                <label>
                  Cost Date
                  <input
                    type="date"
                    required
                    value={costDate}
                    onChange={e => setCostDate(e.target.value)}
                    style={inputStyle}
                  />
                </label>

                <label style={{ gridColumn: '1 / -1' }}>
                  Notes
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Additional details"
                    style={{ ...inputStyle, minHeight: 70 }}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                style={{
                  marginTop: 15,
                  padding: '12px 24px',
                  background: '#2563eb',
                  color: '#fff',
                  border: 0,
                  borderRadius: 7,
                  cursor: 'pointer'
                }}
              >
                {saving ? 'Saving...' : 'Add Cost'}
              </button>
            </form>
          </section>

          <section style={{ ...cardStyle, marginTop: 20 }}>
            <h3>Cost Details</h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 650
              }}>
                <thead>
                  <tr>
                    {['Date', 'Category', 'Description', 'Amount', 'Action'].map(item => (
                      <th key={item} style={{
                        textAlign: 'left',
                        padding: 11,
                        borderBottom: '1px solid #ddd'
                      }}>
                        {item}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {jobCosts.map(cost => (
                    <tr key={cost.id}>
                      <td style={{ padding: 11 }}>{cost.cost_date}</td>
                      <td style={{ padding: 11 }}>{cost.cost_category}</td>
                      <td style={{ padding: 11 }}>
                        {cost.description || cost.notes || '-'}
                      </td>
                      <td style={{ padding: 11 }}>{money(cost.amount)}</td>
                      <td style={{ padding: 11 }}>
                        <button onClick={() => deleteCost(cost.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {jobCosts.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ padding: 15, textAlign: 'center' }}>
                        No costs added for this job yet.
                      </td>
                    </tr>
                  )}
                </tbody>

                <tfoot>
                  <tr>
                    <td colSpan="3" style={{ padding: 12 }}>
                      <strong>Total Job Cost</strong>
                    </td>
                    <td colSpan="2" style={{ padding: 12 }}>
                      <strong>{money(totalCost)}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
