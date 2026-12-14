
import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

export default function CustomerFollowups() {
  const today = new Date().toLocaleDateString('en-CA')

  const [customers, setCustomers] = useState([])
  const [followups, setFollowups] = useState([])
  const [balances, setBalances] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    customer_id: '',
    follow_up_date: today,
    promised_date: '',
    notes: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [
        customerResult,
        orderResult,
        paymentResult,
        followupResult
      ] = await Promise.all([
        supabase.from('customers').select('*').order('name'),
        supabase.from('orders').select('customer_id,total_amount,paid_amount'),
        supabase.from('customer_payments').select('customer_id,amount'),
        supabase.from('customer_followups').select('*').order('follow_up_date', { ascending: true })
      ])

      if (customerResult.error) throw customerResult.error
      if (orderResult.error) throw orderResult.error
      if (paymentResult.error) throw paymentResult.error
      if (followupResult.error) throw followupResult.error

      const customerList = customerResult.data || []
      const orderList = orderResult.data || []
      const paymentList = paymentResult.data || []

      const balanceMap = {}

      customerList.forEach(customer => {
        const id = String(customer.id)

        const orderTotal = orderList
          .filter(order => String(order.customer_id) === id)
          .reduce((sum, order) => sum + Number(order.total_amount || 0), 0)

        const orderPaid = orderList
          .filter(order => String(order.customer_id) === id)
          .reduce((sum, order) => sum + Number(order.paid_amount || 0), 0)

        const extraPayments = paymentList
          .filter(payment => String(payment.customer_id) === id)
          .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

        balanceMap[id] =
          Number(customer.opening_balance || 0) +
          orderTotal - orderPaid - extraPayments
      })

      setCustomers(customerList)
      setBalances(balanceMap)
      setFollowups(followupResult.data || [])

      if (!form.customer_id && customerList.length) {
        setForm(current => ({
          ...current,
          customer_id: String(customerList[0].id)
        }))
      }
    } catch (err) {
      setError(err.message || 'Unable to load follow-up data.')
    } finally {
      setLoading(false)
    }
  }

  const filteredFollowups = useMemo(() => {
    return followups.filter(item => {
      const customer = customers.find(
        c => String(c.id) === String(item.customer_id)
      )

      const name = customer?.name || item.customer_name || ''
      const phone = customer?.phone || ''

      const matchesSearch =
        `${name} ${phone}`.toLowerCase().includes(search.toLowerCase())

      const matchesFilter =
        filter === 'All' || item.status === filter

      return matchesSearch && matchesFilter
    })
  }, [followups, customers, search, filter])

  const pendingCount = followups.filter(
    item => item.status === 'Pending'
  ).length

  const overdueCount = followups.filter(
    item => item.status === 'Pending' && item.follow_up_date < today
  ).length

  const money = value =>
    '₹' + Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })

  async function addFollowup(e) {
    e.preventDefault()
    setError('')

    if (!form.customer_id) {
      setError('Please select a customer.')
      return
    }

    const customer = customers.find(
      c => String(c.id) === String(form.customer_id)
    )

    if (!customer) {
      setError('Customer not found.')
      return
    }

    setSaving(true)

    const { error: insertError } = await supabase
      .from('customer_followups')
      .insert({
        customer_id: String(customer.id),
        customer_name: customer.name,
        amount_due: balances[String(customer.id)] || 0,
        follow_up_date: form.follow_up_date,
        promised_date: form.promised_date || null,
        notes: form.notes.trim(),
        status: 'Pending'
      })

    setSaving(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

    setForm(current => ({
      ...current,
      promised_date: '',
      notes: ''
    }))

    await loadData()
  }

  async function markCompleted(id) {
    const { error: updateError } = await supabase
      .from('customer_followups')
      .update({ status: 'Completed' })
      .eq('id', id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    await loadData()
  }

  async function deleteFollowup(id) {
    if (!window.confirm('Delete this follow-up record?')) return

    const { error: deleteError } = await supabase
      .from('customer_followups')
      .delete()
      .eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await loadData()
  }

  function customerDetails(item) {
    return customers.find(
      c => String(c.id) === String(item.customer_id)
    )
  }

  const cardStyle = {
    background: 'var(--card, #fff)',
    border: '1px solid var(--border, #e5e7eb)',
    borderRadius: 12,
    padding: 16
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #d1d5db',
    borderRadius: 8,
    fontSize: 14,
    boxSizing: 'border-box'
  }

  const buttonStyle = {
    padding: '10px 16px',
    border: 0,
    borderRadius: 8,
    background: '#2563eb',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 600
  }

  if (loading) {
    return <div style={{ padding: 24 }}>Loading customer follow-ups...</div>
  }

  return (
    <div style={{ padding: 20, color: 'var(--text, #111827)' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 20
      }}>
        <div>
          <h2 style={{ margin: 0 }}>Customer Follow-ups</h2>
          <p style={{ color: '#6b7280', margin: '6px 0 0' }}>
            Track payment reminders and promised payment dates.
          </p>
        </div>
        <button style={buttonStyle} onClick={loadData}>
          Refresh
        </button>
      </div>

      {error && (
        <div style={{
          background: '#fee2e2',
          color: '#991b1b',
          padding: 12,
          borderRadius: 8,
          marginBottom: 16
        }}>
          {error}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))',
        gap: 12,
        marginBottom: 20
      }}>
        <div style={cardStyle}>
          <div style={{ color: '#6b7280', fontSize: 13 }}>Total Follow-ups</div>
          <h2 style={{ margin: '8px 0 0' }}>{followups.length}</h2>
        </div>
        <div style={cardStyle}>
          <div style={{ color: '#6b7280', fontSize: 13 }}>Pending</div>
          <h2 style={{ margin: '8px 0 0', color: '#d97706' }}>{pendingCount}</h2>
        </div>
        <div style={cardStyle}>
          <div style={{ color: '#6b7280', fontSize: 13 }}>Overdue Follow-ups</div>
          <h2 style={{ margin: '8px 0 0', color: '#dc2626' }}>{overdueCount}</h2>
        </div>
      </div>

      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Add New Follow-up</h3>

        <form onSubmit={addFollowup}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))',
            gap: 14
          }}>
            <label>
              <div style={{ marginBottom: 6, fontSize: 13 }}>Customer</div>
              <select
                style={inputStyle}
                value={form.customer_id}
                onChange={e => setForm({ ...form, customer_id: e.target.value })}
                required
              >
                <option value="">Select customer</option>
                {customers.map(customer => (
                  <option key={customer.id} value={String(customer.id)}>
                    {customer.name} — {money(balances[String(customer.id)] || 0)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <div style={{ marginBottom: 6, fontSize: 13 }}>Follow-up Date</div>
              <input
                type="date"
                style={inputStyle}
                value={form.follow_up_date}
                onChange={e => setForm({ ...form, follow_up_date: e.target.value })}
                required
              />
            </label>

            <label>
              <div style={{ marginBottom: 6, fontSize: 13 }}>Promised Payment Date</div>
              <input
                type="date"
                style={inputStyle}
                value={form.promised_date}
                onChange={e => setForm({ ...form, promised_date: e.target.value })}
              />
            </label>
          </div>

          {form.customer_id && (
            <p style={{ margin: '12px 0', fontWeight: 600 }}>
              Current outstanding: {money(balances[form.customer_id] || 0)}
            </p>
          )}

          <label>
            <div style={{ marginBottom: 6, fontSize: 13 }}>Follow-up Notes</div>
            <textarea
              style={{ ...inputStyle, minHeight: 85, resize: 'vertical' }}
              placeholder="Example: Customer promised to pay on Friday."
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          <button
            type="submit"
            style={{ ...buttonStyle, marginTop: 14 }}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Follow-up'}
          </button>
        </form>
      </div>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Follow-up History</h3>

        <div style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 16
        }}>
          <input
            style={{ ...inputStyle, flex: '1 1 220px' }}
            placeholder="Search customer or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            style={{ ...inputStyle, width: 170 }}
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>Completed</option>
          </select>
        </div>

        {filteredFollowups.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No follow-up records found.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: 760
            }}>
              <thead>
                <tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
                  {['Customer', 'Outstanding', 'Follow-up Date', 'Promised Date', 'Notes', 'Status', 'Actions'].map(label => (
                    <th key={label} style={{ padding: 11, fontSize: 13 }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredFollowups.map(item => {
                  const customer = customerDetails(item)
                  const overdue =
                    item.status === 'Pending' && item.follow_up_date < today

                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: 11 }}>
                        <strong>{customer?.name || item.customer_name || 'Customer'}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {customer?.phone || ''}
                        </div>
                      </td>
                      <td style={{ padding: 11 }}>
                        {money(balances[String(item.customer_id)] ?? item.amount_due)}
                      </td>
                      <td style={{ padding: 11 }}>
                        {item.follow_up_date}
                        {overdue && (
                          <div style={{ color: '#dc2626', fontSize: 12 }}>Overdue</div>
                        )}
                      </td>
                      <td style={{ padding: 11 }}>{item.promised_date || '—'}</td>
                      <td style={{ padding: 11, maxWidth: 220, whiteSpace: 'pre-wrap' }}>
                        {item.notes || '—'}
                      </td>
                      <td style={{ padding: 11 }}>
                        <span style={{
                          color: item.status === 'Completed' ? '#15803d' : '#b45309',
                          fontWeight: 600
                        }}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{ padding: 11 }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {item.status === 'Pending' && (
                            <button
                              onClick={() => markCompleted(item.id)}
                              style={{
                                ...buttonStyle,
                                background: '#15803d',
                                padding: '7px 9px',
                                fontSize: 12
                              }}
                            >
                              Complete
                            </button>
                          )}
                          <button
                            onClick={() => deleteFollowup(item.id)}
                            style={{
                              ...buttonStyle,
                              background: '#dc2626',
                              padding: '7px 9px',
                              fontSize: 12
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
