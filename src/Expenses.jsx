
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Expenses() {
  const [expenses, setExpenses] = useState([])
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Material')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(
    new Date().toLocaleDateString('en-CA')
  )
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadExpenses() {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('expense_date', { ascending: false })

    if (error) setMessage(error.message)
    else setExpenses(data || [])
  }

  useEffect(() => {
    loadExpenses()
  }, [])

  function money(value) {
    return '₹' + Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  )

  async function saveExpense(e) {
    e.preventDefault()

    if (Number(amount) <= 0) {
      setMessage('Enter a valid expense amount.')
      return
    }

    setBusy(true)
    setMessage('')

    const { error } = await supabase
      .from('expenses')
      .insert({
        title,
        category,
        amount: Number(amount),
        expense_date: expenseDate
      })

    setBusy(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setTitle('')
    setAmount('')
    setCategory('Material')
    setMessage('Expense saved successfully.')

    await loadExpenses()
  }

  async function deleteExpense(id) {
    if (!window.confirm('Delete this expense?')) return

    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      setMessage('Expense deleted.')
      await loadExpenses()
    }
  }

  return (
    <section className="customer-page">
      <div className="section-heading">
        <div>
          <h2>Expenses Management</h2>
          <p>Record and manage business expenses.</p>
        </div>
        <strong>{expenses.length} Entries</strong>
      </div>

      <div className="section-heading">
        <div>
          <h3>Total Business Expenses</h3>
          <h2>{money(totalExpenses)}</h2>
        </div>
      </div>

      <form className="customer-form" onSubmit={saveExpense}>
        <h3>Add New Expense</h3>

        <label>Expense Name *</label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
          placeholder="Example: Vinyl, Electricity, Transport"
        />

        <label>Category</label>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="Material">Material</option>
          <option value="Electricity">Electricity</option>
          <option value="Rent">Rent</option>
          <option value="Transport">Transport</option>
          <option value="Salary">Salary</option>
          <option value="Maintenance">Machine Maintenance</option>
          <option value="Food">Food</option>
          <option value="Other">Other</option>
        </select>

        <label>Amount (₹) *</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          required
          placeholder="Enter expense amount"
        />

        <label>Expense Date *</label>
        <input
          type="date"
          value={expenseDate}
          onChange={e => setExpenseDate(e.target.value)}
          required
        />

        <button className="primary-btn" disabled={busy}>
          {busy ? 'Saving...' : 'Save Expense'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}

      <div className="customer-table">
        <h3>Expense History</h3>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Expense</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {expenses.map(expense => (
                <tr key={expense.id}>
                  <td>{expense.expense_date}</td>
                  <td>{expense.title}</td>
                  <td>{expense.category}</td>
                  <td>{money(expense.amount)}</td>
                  <td>
                    <button onClick={() => deleteExpense(expense.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {expenses.length === 0 && (
                <tr>
                  <td colSpan="5">No expenses recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
