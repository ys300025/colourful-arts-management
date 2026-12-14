
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const money = value =>
  '₹' + Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })

const today = new Date().toISOString().slice(0, 10)
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  .toISOString().slice(0, 10)

export default function ProfitLoss() {
  const [fromDate, setFromDate] = useState(monthStart)
  const [toDate, setToDate] = useState(today)
  const [orders, setOrders] = useState([])
  const [purchases, setPurchases] = useState([])
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadReport() {
    setLoading(true)
    setError('')

    try {
      const [ordersResult, purchasesResult, expensesResult] =
        await Promise.all([
          supabase
            .from('orders')
            .select('id, job_name, total_amount, created_at')
            .gte('created_at', `${fromDate}T00:00:00`)
            .lte('created_at', `${toDate}T23:59:59`),

          supabase
            .from('vendor_bills')
            .select('id, bill_number, description, amount, bill_date')
            .gte('bill_date', fromDate)
            .lte('bill_date', toDate),

          supabase
            .from('expenses')
            .select('id, title, category, amount, expense_date')
            .gte('expense_date', fromDate)
            .lte('expense_date', toDate)
        ])

      if (ordersResult.error) throw ordersResult.error
      if (purchasesResult.error) throw purchasesResult.error
      if (expensesResult.error) throw expensesResult.error

      setOrders(ordersResult.data || [])
      setPurchases(purchasesResult.data || [])
      setExpenses(expensesResult.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load profit and loss report.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReport()
  }, [])

  const sales = orders.reduce(
    (sum, item) => sum + Number(item.total_amount || 0), 0
  )
  const purchaseTotal = purchases.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )
  const expenseTotal = expenses.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )
  const totalCosts = purchaseTotal + expenseTotal
  const profit = sales - totalCosts

  const cardStyle = {
    background: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color, #e5e7eb)',
    borderRadius: 12,
    padding: 18,
    minWidth: 0
  }

  const headingStyle = {
    fontSize: 13,
    color: 'var(--muted, #6b7280)',
    marginBottom: 8
  }

  const valueStyle = {
    fontSize: 25,
    fontWeight: 700
  }

  function DetailTable({ title, rows, columns, total }) {
    return (
      <section style={{ ...cardStyle, marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 420 }}>
            <thead>
              <tr>
                {columns.map(col => (
                  <th key={col.label} style={{
                    textAlign: 'left',
                    padding: 10,
                    borderBottom: '1px solid var(--border-color, #ddd)'
                  }}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} style={{ padding: 14, textAlign: 'center' }}>
                    No records for this period
                  </td>
                </tr>
              ) : rows.map((row, index) => (
                <tr key={row.id || index}>
                  {columns.map(col => (
                    <td key={col.label} style={{
                      padding: 10,
                      borderBottom: '1px solid var(--border-color, #eee)'
                    }}>
                      {col.render ? col.render(row) : row[col.key] || '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={columns.length - 1} style={{ padding: 12, fontWeight: 700 }}>
                  Total
                </td>
                <td style={{ padding: 12, fontWeight: 700 }}>{money(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    )
  }

  return (
    <div style={{ padding: 20, color: 'var(--text-color, inherit)' }}>
      <h2 style={{ marginTop: 0 }}>Profit & Loss Report</h2>
      <p style={{ color: 'var(--muted, #6b7280)' }}>
        Business sales, purchases, expenses and estimated profit.
      </p>

      <div style={{
        ...cardStyle,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'end',
        gap: 14
      }}>
        <label>
          <div style={headingStyle}>From date</div>
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            style={{ padding: 10, borderRadius: 7, border: '1px solid #ccc' }}
          />
        </label>

        <label>
          <div style={headingStyle}>To date</div>
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            style={{ padding: 10, borderRadius: 7, border: '1px solid #ccc' }}
          />
        </label>

        <button
          onClick={loadReport}
          disabled={loading || !fromDate || !toDate || fromDate > toDate}
          style={{
            padding: '11px 20px',
            border: 0,
            borderRadius: 7,
            background: '#2563eb',
            color: '#fff',
            cursor: 'pointer'
          }}
        >
          {loading ? 'Loading...' : 'Generate Report'}
        </button>
      </div>

      {error && (
        <p style={{ color: '#dc2626', marginTop: 15 }}>
          Error: {error}
        </p>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: 14,
        marginTop: 20
      }}>
        <div style={cardStyle}>
          <div style={headingStyle}>Total Sales</div>
          <div style={valueStyle}>{money(sales)}</div>
          <small>{orders.length} orders</small>
        </div>

        <div style={cardStyle}>
          <div style={headingStyle}>Vendor Purchases</div>
          <div style={valueStyle}>{money(purchaseTotal)}</div>
          <small>{purchases.length} purchase bills</small>
        </div>

        <div style={cardStyle}>
          <div style={headingStyle}>Other Expenses</div>
          <div style={valueStyle}>{money(expenseTotal)}</div>
          <small>{expenses.length} expense entries</small>
        </div>

        <div style={{
          ...cardStyle,
          border: `1px solid ${profit >= 0 ? '#16a34a' : '#dc2626'}`
        }}>
          <div style={headingStyle}>Net Profit / Loss</div>
          <div style={{
            ...valueStyle,
            color: profit >= 0 ? '#16a34a' : '#dc2626'
          }}>
            {money(profit)}
          </div>
          <small>{profit >= 0 ? 'Profit' : 'Loss'}</small>
        </div>
      </div>

      <section style={{ ...cardStyle, marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>Profit & Loss Summary</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
          <span>Total Sales</span><strong>{money(sales)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
          <span>Less: Vendor Purchases</span><strong>{money(purchaseTotal)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
          <span>Less: Other Expenses</span><strong>{money(expenseTotal)}</strong>
        </div>
        <hr />
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '10px 0',
          fontSize: 18
        }}>
          <strong>Net {profit >= 0 ? 'Profit' : 'Loss'}</strong>
          <strong style={{ color: profit >= 0 ? '#16a34a' : '#dc2626' }}>
            {money(Math.abs(profit))}
          </strong>
        </div>
      </section>

      <DetailTable
        title="Sales Details"
        rows={orders}
        columns={[
          { label: 'Date', key: 'created_at', render: row => row.created_at ? new Date(row.created_at).toLocaleDateString('en-IN') : '-' },
          { label: 'Job Name', key: 'job_name' },
          { label: 'Amount', key: 'total_amount', render: row => money(row.total_amount) }
        ]}
        total={sales}
      />

      <DetailTable
        title="Vendor Purchase Details"
        rows={purchases}
        columns={[
          { label: 'Date', key: 'bill_date' },
          { label: 'Bill Number', key: 'bill_number' },
          { label: 'Description', key: 'description' },
          { label: 'Amount', key: 'amount', render: row => money(row.amount) }
        ]}
        total={purchaseTotal}
      />

      <DetailTable
        title="Other Expense Details"
        rows={expenses}
        columns={[
          { label: 'Date', key: 'expense_date' },
          { label: 'Title', key: 'title' },
          { label: 'Category', key: 'category' },
          { label: 'Amount', key: 'amount', render: row => money(row.amount) }
        ]}
        total={expenseTotal}
      />
    </div>
  )
}
