
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Orders({ customers }) {
  const [orders, setOrders] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [jobName, setJobName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [makingCharge, setMakingCharge] = useState('0')
  const [totalAmount, setTotalAmount] = useState('0')
  const [paidAmount, setPaidAmount] = useState('0')
  const [status, setStatus] = useState('Pending')
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*, customers(name)')
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setOrders(data || [])
  }

  useEffect(() => {
    loadOrders()
  }, [])

  function clearForm() {
    setCustomerId('')
    setJobName('')
    setQuantity('1')
    setMakingCharge('0')
    setTotalAmount('0')
    setPaidAmount('0')
    setStatus('Pending')
    setEditingId(null)
  }

  async function saveOrder(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    const order = {
      customer_id: customerId,
      job_name: jobName,
      quantity: Number(quantity),
      making_charge: Number(makingCharge),
      total_amount: Number(totalAmount),
      paid_amount: Number(paidAmount),
      status
    }

    const result = editingId
      ? await supabase.from('orders').update(order).eq('id', editingId)
      : await supabase.from('orders').insert(order)

    setBusy(false)

    if (result.error) {
      setMessage(result.error.message)
      return
    }

    clearForm()
    setMessage('Order saved successfully.')
    loadOrders()
  }

  function editOrder(order) {
    setEditingId(order.id)
    setCustomerId(order.customer_id || '')
    setJobName(order.job_name || '')
    setQuantity(String(order.quantity || 1))
    setMakingCharge(String(order.making_charge || 0))
    setTotalAmount(String(order.total_amount || 0))
    setPaidAmount(String(order.paid_amount || 0))
    setStatus(order.status || 'Pending')
  }

  async function deleteOrder(id) {
    if (!window.confirm('Delete this order?')) return

    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      setMessage('Order deleted.')
      loadOrders()
    }
  }

  const pendingTotal = orders.reduce(
    (sum, order) =>
      sum + Number(order.total_amount || 0) - Number(order.paid_amount || 0),
    0
  )

  return (
    <section className="customer-page">
      <div className="section-heading">
        <div>
          <h2>Order Management</h2>
          <p>Create orders and track customer jobs.</p>
        </div>
        <strong>Total Orders: {orders.length}</strong>
      </div>

      <div className="customer-table">
        <h3>Outstanding Order Amount</h3>
        <h2>₹{pendingTotal.toLocaleString('en-IN')}</h2>
      </div>

      <form className="customer-form" onSubmit={saveOrder}>
        <h3>{editingId ? 'Edit Order' : 'Create New Order'}</h3>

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

        <label>Job Name *</label>
        <input
          value={jobName}
          onChange={e => setJobName(e.target.value)}
          placeholder="Flex printing / LED board / Acrylic letters"
          required
        />

        <label>Quantity</label>
        <input
          type="number"
          min="1"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
          required
        />

        <label>Making Charge (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={makingCharge}
          onChange={e => setMakingCharge(e.target.value)}
        />

        <label>Total Order Amount (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={totalAmount}
          onChange={e => setTotalAmount(e.target.value)}
          required
        />

        <label>Advance / Paid Amount (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={paidAmount}
          onChange={e => setPaidAmount(e.target.value)}
        />

        <label>Job Status</label>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option>Pending</option>
          <option>Designing</option>
          <option>Production</option>
          <option>Ready</option>
          <option>Delivered</option>
        </select>

        <p>
          Pending Balance: ₹
          {Math.max(0, Number(totalAmount || 0) - Number(paidAmount || 0))
            .toLocaleString('en-IN')}
        </p>

        <button className="primary-btn" disabled={busy}>
          {busy ? 'Saving...' : editingId ? 'Update Order' : 'Save Order'}
        </button>

        {editingId && (
          <button type="button" onClick={clearForm}>
            Cancel Edit
          </button>
        )}
      </form>

      {message && <p className="message">{message}</p>}

      <div className="customer-table">
        <h3>All Orders</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Job</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id}>
                  <td>{order.customers?.name || 'Customer'}</td>
                  <td>{order.job_name}</td>
                  <td>{order.quantity}</td>
                  <td>₹{Number(order.total_amount || 0).toLocaleString('en-IN')}</td>
                  <td>₹{Number(order.paid_amount || 0).toLocaleString('en-IN')}</td>
                  <td>
                    ₹{(Number(order.total_amount || 0) -
                      Number(order.paid_amount || 0)).toLocaleString('en-IN')}
                  </td>
                  <td>{order.status}</td>
                  <td>
                    <button type="button" onClick={() => editOrder(order)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => deleteOrder(order.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="8">No orders added yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
