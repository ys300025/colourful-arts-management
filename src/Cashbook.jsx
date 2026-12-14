
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Cashbook() {
  const [entries, setEntries] = useState([])
  const [type, setType] = useState('Income')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10)
  )
  const [method, setMethod] = useState('Cash')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('')

  async function loadEntries() {
    const { data, error } = await supabase
      .from('cashbook')
      .select('*')
      .order('entry_date', { ascending: false })

    if (error) setMessage(error.message)
    else setEntries(data || [])
  }

  useEffect(() => {
    loadEntries()
  }, [])

  async function addEntry(e) {
    e.preventDefault()
    setMessage('')

    const { error } = await supabase.from('cashbook').insert([{
      entry_type: type,
      description,
      amount: Number(amount),
      entry_date: date,
      payment_method: method,
      notes
    }])

    if (error) {
      setMessage(error.message)
      return
    }

    setDescription('')
    setAmount('')
    setNotes('')
    setMessage('Entry saved successfully!')
    loadEntries()
  }

  async function deleteEntry(id) {
    if (!window.confirm('Delete this entry?')) return

    const { error } = await supabase
      .from('cashbook')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else loadEntries()
  }

  const income = entries
    .filter(e => e.entry_type === 'Income')
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const expenses = entries
    .filter(e => e.entry_type === 'Expense')
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const money = value =>
    '₹' + Number(value).toLocaleString('en-IN')

  return (
    <div className="module">
      <h2>Cashbook</h2>

      <div className="dashboard-cards">
        <div className="card">
          <h3>Total Income</h3>
          <h2>{money(income)}</h2>
        </div>
        <div className="card">
          <h3>Total Expenses</h3>
          <h2>{money(expenses)}</h2>
        </div>
        <div className="card">
          <h3>Balance</h3>
          <h2>{money(income - expenses)}</h2>
        </div>
      </div>

      <form onSubmit={addEntry}>
        <h3>Add Cashbook Entry</h3>

        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="Income">Income</option>
          <option value="Expense">Expense</option>
        </select>

        <input
          placeholder="Description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />

        <input
          type="number"
          placeholder="Amount"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          required
        />

        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          required
        />

        <select value={method} onChange={e => setMethod(e.target.value)}>
          <option>Cash</option>
          <option>UPI</option>
          <option>Bank Transfer</option>
          <option>Cheque</option>
          <option>Other</option>
        </select>

        <input
          placeholder="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />

        <button type="submit">Save Entry</button>
      </form>

      {message && <p>{message}</p>}

      <h3>Transaction History</h3>

      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Description</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.id}>
                <td>{entry.entry_date}</td>
                <td>{entry.entry_type}</td>
                <td>{entry.description}</td>
                <td>{entry.payment_method}</td>
                <td>{money(entry.amount)}</td>
                <td>
                  <button onClick={() => deleteEntry(entry.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr><td colSpan="6">No entries yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
