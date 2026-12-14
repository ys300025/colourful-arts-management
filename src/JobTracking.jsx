
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function JobTracking() {
  const [orders, setOrders] = useState([])
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    order_id: '',
    department: 'Laser Cutting',
    material: '',
    production_cost: '',
    job_status: 'Pending',
    start_date: new Date().toISOString().slice(0, 10),
    delivery_date: '',
    notes: ''
  })

  async function loadData() {
    const [orderResult, jobResult] = await Promise.all([
      supabase.from('orders')
        .select('id, job_name, customers(name)')
        .order('created_at', { ascending: false }),
      supabase.from('job_tracking')
        .select('*, orders(job_name, customers(name))')
        .order('created_at', { ascending: false })
    ])

    if (orderResult.error || jobResult.error) {
      setMessage(orderResult.error?.message || jobResult.error?.message)
      return
    }

    setOrders(orderResult.data || [])
    setJobs(jobResult.data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  async function saveJob(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase
      .from('job_tracking')
      .insert({
        ...form,
        production_cost: Number(form.production_cost || 0)
      })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Production job added successfully!')
      setForm({
        order_id: '',
        department: 'Laser Cutting',
        material: '',
        production_cost: '',
        job_status: 'Pending',
        start_date: new Date().toISOString().slice(0, 10),
        delivery_date: '',
        notes: ''
      })
      await loadData()
    }

    setLoading(false)
  }

  async function updateStatus(id, status) {
    const { error } = await supabase
      .from('job_tracking')
      .update({ job_status: status })
      .eq('id', id)

    if (error) setMessage(error.message)
    else await loadData()
  }

  const money = value =>
    '₹' + Number(value || 0).toLocaleString('en-IN')

  return (
    <div className="module">
      <h2>Production & Job Tracking</h2>

      <form onSubmit={saveJob}>
        <label>Select Customer Order</label>
        <select
          value={form.order_id}
          onChange={e => setForm({...form, order_id: e.target.value})}
          required
        >
          <option value="">Select Order</option>
          {orders.map(order => (
            <option key={order.id} value={order.id}>
              {order.job_name} - {order.customers?.name || 'Customer'}
            </option>
          ))}
        </select>

        <label>Department</label>
        <select
          value={form.department}
          onChange={e => setForm({...form, department: e.target.value})}
        >
          <option>Laser Cutting</option>
          <option>CNC Cutting</option>
          <option>Flex Printing</option>
          <option>LED Board</option>
          <option>Acrylic Work</option>
          <option>Fabrication</option>
          <option>Other</option>
        </select>

        <label>Material Used</label>
        <input
          value={form.material}
          onChange={e => setForm({...form, material: e.target.value})}
          placeholder="Acrylic, ACP, flex, etc."
        />

        <label>Production Cost (₹)</label>
        <input
          type="number"
          min="0"
          value={form.production_cost}
          onChange={e => setForm({...form, production_cost: e.target.value})}
        />

        <label>Job Status</label>
        <select
          value={form.job_status}
          onChange={e => setForm({...form, job_status: e.target.value})}
        >
          <option>Pending</option>
          <option>In Progress</option>
          <option>Completed</option>
          <option>Delivered</option>
        </select>

        <label>Start Date</label>
        <input
          type="date"
          value={form.start_date}
          onChange={e => setForm({...form, start_date: e.target.value})}
        />

        <label>Delivery Date</label>
        <input
          type="date"
          value={form.delivery_date}
          onChange={e => setForm({...form, delivery_date: e.target.value})}
        />

        <label>Notes</label>
        <textarea
          value={form.notes}
          onChange={e => setForm({...form, notes: e.target.value})}
          placeholder="Production instructions..."
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Add Production Job'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}

      <h3>Production Jobs</h3>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Department</th>
              <th>Material</th>
              <th>Cost</th>
              <th>Status</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map(job => (
              <tr key={job.id}>
                <td>{job.orders?.job_name || 'Order'}</td>
                <td>{job.department}</td>
                <td>{job.material}</td>
                <td>{money(job.production_cost)}</td>
                <td>{job.job_status}</td>
                <td>
                  <select
                    value={job.job_status}
                    onChange={e => updateStatus(job.id, e.target.value)}
                  >
                    <option>Pending</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                    <option>Delivered</option>
                  </select>
                </td>
              </tr>
            ))}
            {jobs.length === 0 && (
              <tr><td colSpan="6">No production jobs yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
