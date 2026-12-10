import { useEffect, useState } from 'react'
import { User, Package, LogOut } from 'lucide-react'

const CUST_TOKEN_KEY = 'ss_customer_token'

export default function AccountPage() {
  const [token, setToken] = useState(() => localStorage.getItem(CUST_TOKEN_KEY) || '')
  const [customer, setCustomer] = useState(null)
  const [orders, setOrders] = useState([])
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', city: 'Lahore', address: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    fetch('/api/customer/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setCustomer(d.customer)
        setOrders(d.orders || [])
      })
      .catch(() => {
        localStorage.removeItem(CUST_TOKEN_KEY)
        setToken('')
      })
  }, [token])

  const handleAuth = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const endpoint = mode === 'login' ? '/api/customer/login' : '/api/customer/register'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Authentication failed')
      localStorage.setItem(CUST_TOKEN_KEY, data.token)
      setToken(data.token)
      setCustomer(data.customer)
    } catch (err) {
      setError(err.message)
    }
  }

  if (customer) {
    return (
      <main className="ss-section">
        <div className="ss-container">
          <div className="ss-admin-header-row">
            <div>
              <h1 className="ss-section-title">Welcome, {customer.name}</h1>
              <p className="ss-section-sub">{customer.email} · {customer.city || 'Pakistan'}</p>
            </div>
            <button
              type="button"
              className="ss-btn-outline"
              onClick={() => {
                localStorage.removeItem(CUST_TOKEN_KEY)
                setToken('')
                setCustomer(null)
              }}
            >
              <LogOut size={15} /> Logout
            </button>
          </div>

          <div className="ss-admin-card">
            <h3><Package size={18} /> Order History ({orders.length})</h3>
            {orders.length === 0 ? (
              <p style={{ color: '#64748b' }}>You haven&apos;t placed any orders yet.</p>
            ) : (
              orders.map((o) => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <b>{o.order_number}</b>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>{new Date(o.created_at).toLocaleDateString()}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <b>Rs. {Number(o.total).toLocaleString()}</b>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#015f63' }}>{o.order_status}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="ss-section">
      <div className="ss-container" style={{ maxWidth: 460 }}>
        <div className="ss-admin-card" style={{ padding: 28 }}>
          <h3><User size={18} /> {mode === 'login' ? 'Customer Sign In' : 'Create Customer Account'}</h3>
          {error && <div className="ss-alert-error">{error}</div>}
          <form onSubmit={handleAuth}>
            {mode === 'register' && (
              <div className="ss-field">
                <label>Full Name</label>
                <input type="text" className="ss-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
            )}
            <div className="ss-field">
              <label>Email</label>
              <input type="email" className="ss-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            {mode === 'register' && (
              <div className="ss-field">
                <label>Phone</label>
                <input type="tel" className="ss-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            )}
            <div className="ss-field">
              <label>Password</label>
              <input type="password" className="ss-input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button type="submit" className="ss-btn-primary" style={{ width: '100%' }}>
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 14, fontSize: 13 }}>
            {mode === 'login' ? (
              <button type="button" onClick={() => setMode('register')} style={{ background: 'none', border: 'none', color: '#015f63', fontWeight: 700, cursor: 'pointer' }}>
                New to Save &amp; Smile? Create Account
              </button>
            ) : (
              <button type="button" onClick={() => setMode('login')} style={{ background: 'none', border: 'none', color: '#015f63', fontWeight: 700, cursor: 'pointer' }}>
                Already have an account? Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
