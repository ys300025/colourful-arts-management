
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

import Dashboard from './Dashboard'
import Orders from './Orders'
import JobTracking from './JobTracking'
import JobCosting from './JobCosting'
import CustomerPayments from './CustomerPayments'
import CustomerOutstanding from './CustomerOutstanding'
import CustomerFollowups from './CustomerFollowups'
import VendorPayments from './VendorPayments'
import VendorPurchases from './VendorPurchases'
import Expenses from './Expenses'
import Cashbook from './Cashbook'
import Reports from './Reports'
import ProfitLoss from './ProfitLoss'
import Settings from './Settings'

import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [active, setActive] = useState('Dashboard')

  const [customers, setCustomers] = useState([])
  const [vendors, setVendors] = useState([])

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [balance, setBalance] = useState('0')
  const [editingId, setEditingId] = useState(null)

  const [vendorName, setVendorName] = useState('')
  const [vendorPhone, setVendorPhone] = useState('')
  const [vendorAddress, setVendorAddress] = useState('')
  const [vendorBalance, setVendorBalance] = useState('0')
  const [editingVendorId, setEditingVendorId] = useState(null)

  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // AUTHENTICATION
  useEffect(() => {
    let mounted = true

    async function checkSession() {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (!mounted) return

        if (error) setMessage(error.message)
        setUser(data?.session?.user ?? null)
      } catch (error) {
        if (mounted) setMessage(error.message || 'Unable to connect.')
      } finally {
        if (mounted) setChecking(false)
      }
    }

    checkSession()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) setUser(session?.user ?? null)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // LOAD CUSTOMERS
  async function loadCustomers() {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setCustomers(data || [])
  }

  // LOAD VENDORS
  async function loadVendors() {
    const { data, error } = await supabase
      .from('vendors')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setVendors(data || [])
  }

  useEffect(() => {
    if (user) {
      loadCustomers()
      loadVendors()
    } else {
      setCustomers([])
      setVendors([])
    }
  }, [user])

  // LOGIN
  async function login(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) setMessage(error.message)
    } catch (error) {
      setMessage(error.message || 'Login failed.')
    } finally {
      setBusy(false)
    }
  }

  // LOGOUT
  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
    } else {
      setCustomers([])
      setVendors([])
      setActive('Dashboard')
      setMessage('')
    }
  }

  // CUSTOMER FORM
  function clearCustomerForm() {
    setName('')
    setPhone('')
    setAddress('')
    setBalance('0')
    setEditingId(null)
  }

  function editCustomer(customer) {
    setEditingId(customer.id)
    setName(customer.name || '')
    setPhone(customer.phone || '')
    setAddress(customer.address || '')
    setBalance(String(customer.opening_balance || 0))
  }

  async function saveCustomer(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    const customer = {
      name,
      phone,
      address,
      opening_balance: Number(balance) || 0
    }

    try {
      const result = editingId
        ? await supabase.from('customers').update(customer).eq('id', editingId)
        : await supabase.from('customers').insert(customer)

      if (result.error) {
        setMessage(result.error.message)
        return
      }

      clearCustomerForm()
      setMessage('Customer saved successfully.')
      await loadCustomers()
    } catch (error) {
      setMessage(error.message || 'Unable to save customer.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteCustomer(id) {
    if (!window.confirm('Delete this customer?')) return

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      setMessage('Customer deleted.')
      loadCustomers()
    }
  }

  // VENDOR FORM
  function clearVendorForm() {
    setVendorName('')
    setVendorPhone('')
    setVendorAddress('')
    setVendorBalance('0')
    setEditingVendorId(null)
  }

  function editVendor(vendor) {
    setEditingVendorId(vendor.id)
    setVendorName(vendor.name || '')
    setVendorPhone(vendor.phone || '')
    setVendorAddress(vendor.address || '')
    setVendorBalance(String(vendor.opening_balance || 0))
  }

  async function saveVendor(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    const vendor = {
      name: vendorName,
      phone: vendorPhone,
      address: vendorAddress,
      opening_balance: Number(vendorBalance) || 0
    }

    try {
      const result = editingVendorId
        ? await supabase.from('vendors').update(vendor).eq('id', editingVendorId)
        : await supabase.from('vendors').insert(vendor)

      if (result.error) {
        setMessage(result.error.message)
        return
      }

      clearVendorForm()
      setMessage('Vendor saved successfully.')
      await loadVendors()
    } catch (error) {
      setMessage(error.message || 'Unable to save vendor.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteVendor(id) {
    if (!window.confirm('Delete this vendor?')) return

    const { error } = await supabase
      .from('vendors')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      setMessage('Vendor deleted.')
      loadVendors()
    }
  }

  // LOADING SCREEN
  if (checking) {
    return <div className="login-page">Loading...</div>
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-logo">
            <img src="/colourful%20logo%20e.png" alt="Colourful Arts Logo" />
          </div>

          <h1>COLOURFUL ARTS</h1>
          <p>Business Management System</p>

          <h2>Owner Login</h2>

          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="Enter your email"
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            placeholder="Enter your password"
          />

          {message && <p className="message">{message}</p>}

          <button className="primary-btn" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign In'}
          </button>

          <small>Authorized owner access only</small>
        </form>
      </div>
    )
  }

  // SIDEBAR MENU
  const menu = [
    'Dashboard',
    'Customers',
    'Vendors',
    'Orders',
    'Production',
    'Job Costing',
    'Customer Payments',
    'Customer Outstanding',
    'Customer Follow-ups',
    'Vendor Purchases',
    'Vendor Payments',
    'Expenses',
    'Cashbook',
    'Profit & Loss',
    'Reports',
    'Settings'
  ]

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">
            <img src="/colourful%20logo%20e.png" alt="Colourful Arts Logo" />
          </div>
          <div>
            <h2>COLOURFUL ARTS</h2>
            <small>BUSINESS MANAGER</small>
          </div>
        </div>

        <p className="menu-title">MAIN MENU</p>

        <nav>
          {menu.map(item => (
            <button
              key={item}
              className={active === item ? 'selected' : ''}
              onClick={() => {
                setActive(item)
                setMessage('')
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <strong>Business Owner</strong>
          <small>{user.email}</small>
          <button onClick={logout}>Sign Out</button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main">
        <header className="topbar">
          <div>
            <h1>{active}</h1>
            <p>COLOURFUL ARTS Business Management</p>
          </div>

          <span className="status">● Secure Session</span>
        </header>

        {message && <p className="message">{message}</p>}

        {/* DASHBOARD */}
        {active === 'Dashboard' && <Dashboard />}

        {/* CUSTOMERS */}
        {active === 'Customers' && (
          <section className="customer-page">
            <div className="section-heading">
              <div>
                <h2>Customer Management</h2>
                <p>Add and manage your customer records.</p>
              </div>
              <strong>Total: {customers.length}</strong>
            </div>

            <form className="customer-form" onSubmit={saveCustomer}>
              <h3>{editingId ? 'Edit Customer' : 'Add New Customer'}</h3>

              <label>Customer Name *</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                required
                placeholder="Enter customer name"
              />

              <label>Phone Number</label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Enter phone number"
              />

              <label>Address</label>
              <input
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Enter address"
              />

              <label>Opening Balance (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={balance}
                onChange={e => setBalance(e.target.value)}
              />

              <button className="primary-btn" disabled={busy}>
                {busy ? 'Saving...' : editingId ? 'Update Customer' : 'Save Customer'}
              </button>

              {editingId && (
                <button type="button" onClick={clearCustomerForm}>
                  Cancel Edit
                </button>
              )}
            </form>

            <div className="customer-table">
              <h3>Customer List</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Address</th>
                      <th>Opening Balance</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customers.map(customer => (
                      <tr key={customer.id}>
                        <td>{customer.name}</td>
                        <td>{customer.phone || '-'}</td>
                        <td>{customer.address || '-'}</td>
                        <td>
                          ₹{Number(customer.opening_balance || 0).toLocaleString('en-IN')}
                        </td>
                        <td>
  <button
    type="button"
    onClick={() => {
      const phoneNumber = String(customer.phone || '').replace(/\D/g, '')
      if (!phoneNumber) {
        alert('Customer phone number is missing.')
        return
      }

      const mobile = phoneNumber.length === 10
        ? '91' + phoneNumber
        : phoneNumber

      const message = `Hello ${customer.name}, greetings from Colourful Arts! How can we help you?`

      window.open(
        `https://wa.me/${mobile}?text=${encodeURIComponent(message)}`,
        '_blank'
      )
    }}
    style={{ background: '#25D366', color: '#fff' }}
  >
    WhatsApp
  </button>

  <button onClick={() => editCustomer(customer)}>Edit</button>
  <button onClick={() => deleteCustomer(customer.id)}>Delete</button>
</td>
                      </tr>
                    ))}

                    {customers.length === 0 && (
                      <tr>
                        <td colSpan="5">No customers added yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* VENDORS */}
        {active === 'Vendors' && (
          <section className="customer-page">
            <div className="section-heading">
              <div>
                <h2>Vendor Management</h2>
                <p>Add and manage your suppliers and vendors.</p>
              </div>
              <strong>Total: {vendors.length}</strong>
            </div>

            <form className="customer-form" onSubmit={saveVendor}>
              <h3>{editingVendorId ? 'Edit Vendor' : 'Add New Vendor'}</h3>

              <label>Vendor Name *</label>
              <input
                value={vendorName}
                onChange={e => setVendorName(e.target.value)}
                required
                placeholder="Enter vendor name"
              />

              <label>Phone Number</label>
              <input
                value={vendorPhone}
                onChange={e => setVendorPhone(e.target.value)}
                placeholder="Enter phone number"
              />

              <label>Address</label>
              <input
                value={vendorAddress}
                onChange={e => setVendorAddress(e.target.value)}
                placeholder="Enter vendor address"
              />

              <label>Opening Balance (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={vendorBalance}
                onChange={e => setVendorBalance(e.target.value)}
              />

              <button className="primary-btn" disabled={busy}>
                {busy ? 'Saving...' : editingVendorId ? 'Update Vendor' : 'Save Vendor'}
              </button>

              {editingVendorId && (
                <button type="button" onClick={clearVendorForm}>
                  Cancel Edit
                </button>
              )}
            </form>

            <div className="customer-table">
              <h3>Vendor List</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Address</th>
                      <th>Opening Balance</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {vendors.map(vendor => (
                      <tr key={vendor.id}>
                        <td>{vendor.name}</td>
                        <td>{vendor.phone || '-'}</td>
                        <td>{vendor.address || '-'}</td>
                        <td>
                          ₹{Number(vendor.opening_balance || 0).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <button onClick={() => editVendor(vendor)}>Edit</button>
                          <button onClick={() => deleteVendor(vendor.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}

                    {vendors.length === 0 && (
                      <tr>
                        <td colSpan="5">No vendors added yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ORDERS */}
        {active === 'Orders' && <Orders customers={customers} />}

        {/* PRODUCTION */}
        {active === 'Production' && <JobTracking />}

        {/* JOB COSTING */}
        {active === 'Job Costing' && <JobCosting />}

        {/* CUSTOMER PAYMENTS */}
        {active === 'Customer Payments' && <CustomerPayments />}

        {/* CUSTOMER OUTSTANDING */}
        {active === 'Customer Outstanding' && <CustomerOutstanding />}

        {/* CUSTOMER FOLLOW-UPS */}
        {active === 'Customer Follow-ups' && <CustomerFollowups />}

        {/* VENDOR PURCHASES */}
        {active === 'Vendor Purchases' && <VendorPurchases />}

        {/* VENDOR PAYMENTS */}
        {active === 'Vendor Payments' && <VendorPayments />}

        {/* EXPENSES */}
        {active === 'Expenses' && <Expenses />}

        {/* CASHBOOK */}
        {active === 'Cashbook' && <Cashbook />}

        {/* PROFIT & LOSS */}
        {active === 'Profit & Loss' && <ProfitLoss />}

        {/* REPORTS */}
        {active === 'Reports' && <Reports />}

        {/* SETTINGS */}
        {active === 'Settings' && <Settings />}

      </main>
    </div>
  )
}

export default App
