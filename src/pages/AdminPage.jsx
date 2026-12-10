import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Save,
  LogOut,
  Palette,
  Megaphone,
  LayoutGrid,
  Navigation,
  ExternalLink,
  RotateCcw,
} from 'lucide-react'
import { DEFAULT_SITE_SETTINGS, useSiteSettings } from '../context/SiteSettingsContext'
import '../styles/admin.css'

const TOKEN_KEY = 'ss_admin_token'

export default function AdminPage() {
  const { settings, refreshSettings } = useSiteSettings()
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(Boolean(localStorage.getItem(TOKEN_KEY)))

  // Login form state
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  // Settings form state
  const [form, setForm] = useState(DEFAULT_SITE_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    setForm(settings)
  }, [settings])

  useEffect(() => {
    if (!token) {
      setCheckingAuth(false)
      return
    }
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Session expired')
        return res.json()
      })
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY)
        setToken('')
        setUser(null)
      })
      .finally(() => setCheckingAuth(false))
  }, [token])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      localStorage.setItem(TOKEN_KEY, data.token)
      setToken(data.token)
      setUser(data.user)
      setPassword('')
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setUser(null)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaveMsg('')
    setSaveError('')
    try {
      const res = await fetch('/api/site-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save settings')
      await refreshSettings()
      setSaveMsg('Header & Theme settings saved to PostgreSQL successfully!')
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const updateNavLink = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      navLinks: prev.navLinks.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }))
  }

  if (checkingAuth) {
    return (
      <div className="ss-admin-login-wrap">
        <div className="ss-admin-login-card" style={{ textAlign: 'center' }}>
          <p style={{ margin: 0, color: '#015f63', fontWeight: 600 }}>Verifying Admin Session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="ss-admin-login-wrap">
        <div className="ss-admin-login-card">
          <div className="ss-admin-login-logo">
            <img src="/images/logo.png" alt="Save & Smile" />
          </div>
          <h1>Admin Console</h1>
          <p className="ss-admin-login-sub">Sign in to manage Save &amp; Smile storefront &amp; database</p>

          {loginError && <div className="ss-alert-error">{loginError}</div>}

          <form onSubmit={handleLogin}>
            <div className="ss-field">
              <label htmlFor="admin-user">Username or Email</label>
              <input
                id="admin-user"
                type="text"
                className="ss-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="ss-field">
              <label htmlFor="admin-pass">Password</label>
              <input
                id="admin-pass"
                type="password"
                className="ss-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
              />
            </div>

            <button type="submit" className="ss-btn-primary" style={{ width: '100%' }} disabled={loggingIn}>
              {loggingIn ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Link to="/" style={{ fontSize: 13, color: '#015f63', fontWeight: 600 }}>
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="ss-admin-shell">
      <header className="ss-admin-topbar">
        <div className="ss-admin-brand">
          <div className="ss-admin-brand-pill">
            <img src={form.logoUrl || '/images/logo.png'} alt="Save & Smile" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Save &amp; Smile — Admin Controller</div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Signed in as {user.username}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link to="/" className="ss-btn-outline" style={{ textDecoration: 'none' }}>
            <ExternalLink size={15} />
            View Storefront
          </Link>
          <button type="button" className="ss-btn-outline" onClick={handleLogout}>
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </header>

      <main className="ss-admin-main">
        <form onSubmit={handleSave}>
          <div className="ss-admin-header-row">
            <div>
              <h2>Header, Announcement &amp; Theme Controller</h2>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#475569' }}>
                Everything here saves directly to Supabase PostgreSQL and updates the live storefront Header.
              </p>
            </div>
            <button type="submit" className="ss-btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving to Database...' : 'Save & Publish Changes'}
            </button>
          </div>

          {saveMsg && <div className="ss-alert-success">{saveMsg}</div>}
          {saveError && <div className="ss-alert-error">{saveError}</div>}

          <div className="ss-admin-grid">
            {/* Brand & Theme Colors */}
            <section className="ss-admin-card">
              <h3>
                <Palette size={18} />
                Brand &amp; Theme Colors
              </h3>

              <div className="ss-field">
                <label>Brand Name</label>
                <input
                  type="text"
                  className="ss-input"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                />
              </div>

              <div className="ss-field">
                <label>Logo URL</label>
                <input
                  type="text"
                  className="ss-input"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                />
              </div>

              <div className="ss-color-row" style={{ marginBottom: 12 }}>
                <div className="ss-color-box">
                  <span>Primary Teal</span>
                  <input
                    type="color"
                    value={form.themePrimary}
                    onChange={(e) => setForm({ ...form, themePrimary: e.target.value })}
                  />
                </div>
                <div className="ss-color-box">
                  <span>Turquoise</span>
                  <input
                    type="color"
                    value={form.themeSecondary}
                    onChange={(e) => setForm({ ...form, themeSecondary: e.target.value })}
                  />
                </div>
                <div className="ss-color-box">
                  <span>Lime Accent</span>
                  <input
                    type="color"
                    value={form.themeAccent}
                    onChange={(e) => setForm({ ...form, themeAccent: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="button"
                className="ss-btn-outline"
                onClick={() =>
                  setForm({
                    ...form,
                    themePrimary: '#015f63',
                    themeSecondary: '#0bb5a6',
                    themeAccent: '#7ba62d',
                  })
                }
              >
                <RotateCcw size={14} />
                Reset to Official Logo Colors
              </button>
            </section>

            {/* Announcement Bar */}
            <section className="ss-admin-card">
              <h3>
                <Megaphone size={18} />
                Top Announcement Bar
              </h3>

              <div className="ss-toggle-row" style={{ marginBottom: 12 }}>
                <span>Show Announcement Ticker</span>
                <input
                  type="checkbox"
                  checked={Boolean(form.announcementEnabled)}
                  onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
                />
              </div>

              <div className="ss-field">
                <label>Announcement Text</label>
                <input
                  type="text"
                  className="ss-input"
                  value={form.announcementText}
                  onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                />
              </div>

              <div className="ss-field">
                <label>WhatsApp / Support Phone</label>
                <input
                  type="text"
                  className="ss-input"
                  value={form.announcementPhone}
                  onChange={(e) => setForm({ ...form, announcementPhone: e.target.value })}
                />
              </div>

              <div className="ss-field" style={{ marginBottom: 0 }}>
                <label>Click Destination URL</label>
                <input
                  type="text"
                  className="ss-input"
                  value={form.announcementLink}
                  onChange={(e) => setForm({ ...form, announcementLink: e.target.value })}
                />
              </div>
            </section>

            {/* Header Icons Visibility */}
            <section className="ss-admin-card">
              <h3>
                <LayoutGrid size={18} />
                Header Action Icons
              </h3>

              {[
                ['showSearch', 'Search Button & Search Bar'],
                ['showPhone', 'Phone / Call Button'],
                ['showWishlist', 'Wishlist Heart Icon'],
                ['showAccount', 'My Account Icon'],
                ['showCart', 'Shopping Cart Icon'],
              ].map(([key, label]) => (
                <label key={key} className="ss-toggle-row" style={{ cursor: 'pointer' }}>
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(form[key])}
                    onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  />
                </label>
              ))}
            </section>

            {/* Navigation Menu Links */}
            <section className="ss-admin-card">
              <h3>
                <Navigation size={18} />
                Navigation Menu Links
              </h3>

              {(form.navLinks || []).map((item, idx) => (
                <div className="ss-nav-editor-row" key={idx}>
                  <input
                    type="text"
                    className="ss-input"
                    value={item.label}
                    onChange={(e) => updateNavLink(idx, 'label', e.target.value)}
                    placeholder="Menu label"
                  />
                  <input
                    type="text"
                    className="ss-input"
                    value={item.to}
                    onChange={(e) => updateNavLink(idx, 'to', e.target.value)}
                    placeholder="/path"
                  />
                  <input
                    type="checkbox"
                    title="Show link"
                    checked={item.enabled !== false}
                    onChange={(e) => updateNavLink(idx, 'enabled', e.target.checked)}
                  />
                </div>
              ))}
            </section>
          </div>
        </form>
      </main>
    </div>
  )
}
