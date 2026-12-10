import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Save, LogOut, Palette, Megaphone, LayoutGrid, Navigation, ExternalLink, RotateCcw,
  BarChart3, Image as ImageIcon, Layers, Package, ShoppingBag, Tag, Users, FileText, Trash2, Plus, Upload,
} from 'lucide-react'
import { DEFAULT_SITE_SETTINGS, useSiteSettings } from '../context/SiteSettingsContext'
import { useStore } from '../context/StoreContext'
import { uploadWebpToBackend } from '../utils/webp'
import '../styles/admin.css'

const TOKEN_KEY = 'ss_admin_token'

export default function AdminPage() {
  const { settings, refreshSettings } = useSiteSettings()
  const { refreshStorefront } = useStore()
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(Boolean(localStorage.getItem(TOKEN_KEY)))

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [activeTab, setActiveTab] = useState('analytics')
  const [msg, setMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')

  // Data states
  const [analytics, setAnalytics] = useState(null)
  const [slides, setSlides] = useState([])
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [coupons, setCoupons] = useState([])
  const [customers, setCustomers] = useState([])

  // Forms
  const [siteForm, setSiteForm] = useState(DEFAULT_SITE_SETTINGS)
  const [slideForm, setSlideForm] = useState({
    label: '', title: '', subtitle: '', primaryCtaText: 'Shop Now', primaryCtaUrl: '/shop',
    secondaryCtaText: '', secondaryCtaUrl: '/categories', desktopImage: '', tabletImage: '', mobileImage: '',
    durationMs: 5200, sortOrder: 0, isActive: true,
  })
  const [catForm, setCatForm] = useState({ name: '', parentId: '', description: '', imageUrl: '', isFeatured: true })
  const [prodForm, setProdForm] = useState({
    name: '', sku: '', brand: 'Save & Smile', price: '', compareAtPrice: '', stock: 10,
    shortDescription: '', description: '', images: [], categoryIds: [], variantsText: '',
    isFeatured: true, isTrending: false, isBestseller: false, isNew: true, isFlashSale: false,
  })
  const [editingProdId, setEditingProdId] = useState(null)
  const [couponForm, setCouponForm] = useState({ code: '', discountType: 'percent', discountValue: 10, minOrder: 0 })
  const [uploading, setUploading] = useState(false)

  useEffect(() => { setSiteForm(settings) }, [settings])

  const notify = (text, isErr = false) => {
    if (isErr) { setErrMsg(text); setMsg('') }
    else { setMsg(text); setErrMsg('') }
  }

  const authFetch = useCallback(async (url, opts = {}) => {
    const res = await fetch(url, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(opts.headers || {}),
      },
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Request failed')
    return data
  }, [token])

  const loadAllAdminData = useCallback(async () => {
    if (!token) return
    try {
      const [an, sl, ca, pr, or, cp, cu] = await Promise.all([
        authFetch('/api/admin/analytics'),
        authFetch('/api/hero-slides'),
        authFetch('/api/categories'),
        authFetch('/api/products?includeInactive=true'),
        authFetch('/api/orders'),
        authFetch('/api/coupons'),
        authFetch('/api/customers'),
      ])
      setAnalytics(an)
      setSlides(sl)
      setCategories(ca)
      setProducts(pr)
      setOrders(or)
      setCoupons(cp)
      setCustomers(cu)
    } catch (e) {
      notify(e.message, true)
    }
  }, [token, authFetch])

  useEffect(() => {
    if (!token) { setCheckingAuth(false); return }
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setUser(d.user)
        loadAllAdminData()
      })
      .catch(() => { localStorage.removeItem(TOKEN_KEY); setToken(''); setUser(null) })
      .finally(() => setCheckingAuth(false))
  }, [token, loadAllAdminData])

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

  const handleWebpUpload = async (file, folder, onSuccess) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadWebpToBackend(file, folder, token)
      onSuccess(url)
      notify('Image converted to WebP and uploaded to Supabase Storage!')
    } catch (err) {
      notify(err.message, true)
    } finally {
      setUploading(false)
    }
  }

  const handleSaveSiteSettings = async (e) => {
    e.preventDefault()
    try {
      await authFetch('/api/site-settings', { method: 'PUT', body: JSON.stringify(siteForm) })
      await refreshSettings()
      notify('Header & Theme settings saved to PostgreSQL successfully!')
    } catch (err) { notify(err.message, true) }
  }

  const handleAddSlide = async (e) => {
    e.preventDefault()
    try {
      await authFetch('/api/hero-slides', { method: 'POST', body: JSON.stringify(slideForm) })
      setSlideForm({ label: '', title: '', subtitle: '', primaryCtaText: 'Shop Now', primaryCtaUrl: '/shop', secondaryCtaText: '', secondaryCtaUrl: '/categories', desktopImage: '', tabletImage: '', mobileImage: '', durationMs: 5200, sortOrder: 0, isActive: true })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify('Hero slide published!')
    } catch (err) { notify(err.message, true) }
  }

  const handleDeleteSlide = async (id) => {
    try {
      await authFetch(`/api/hero-slides/${id}`, { method: 'DELETE' })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify('Hero slide and media deleted.')
    } catch (err) { notify(err.message, true) }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    try {
      await authFetch('/api/categories', { method: 'POST', body: JSON.stringify({ ...catForm, parentId: catForm.parentId || null }) })
      setCatForm({ name: '', parentId: '', description: '', imageUrl: '', isFeatured: true })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify('Category added!')
    } catch (err) { notify(err.message, true) }
  }

  const handleDeleteCategory = async (id) => {
    try {
      await authFetch(`/api/categories/${id}`, { method: 'DELETE' })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify('Category deleted.')
    } catch (err) { notify(err.message, true) }
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    try {
      const variants = prodForm.variantsText
        ? prodForm.variantsText.split(',').map((s) => ({ label: s.trim() })).filter((v) => v.label)
        : []
      const payload = { ...prodForm, variants }
      if (editingProdId) {
        await authFetch(`/api/products/${editingProdId}`, { method: 'PUT', body: JSON.stringify(payload) })
        notify('Product updated!')
      } else {
        await authFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) })
        notify('Product published!')
      }
      setEditingProdId(null)
      setProdForm({ name: '', sku: '', brand: 'Save & Smile', price: '', compareAtPrice: '', stock: 10, shortDescription: '', description: '', images: [], categoryIds: [], variantsText: '', isFeatured: true, isTrending: false, isBestseller: false, isNew: true, isFlashSale: false })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
    } catch (err) { notify(err.message, true) }
  }

  const handleDeleteProduct = async (id) => {
    try {
      await authFetch(`/api/products/${id}`, { method: 'DELETE' })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify('Product and media deleted permanently.')
    } catch (err) { notify(err.message, true) }
  }

  const handleOrderStatus = async (id, orderStatus) => {
    try {
      await authFetch(`/api/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ orderStatus }) })
      await Promise.all([loadAllAdminData(), refreshStorefront()])
      notify(`Order #${id} updated to ${orderStatus}`)
    } catch (err) { notify(err.message, true) }
  }

  const handleAddCoupon = async (e) => {
    e.preventDefault()
    try {
      await authFetch('/api/coupons', { method: 'POST', body: JSON.stringify(couponForm) })
      setCouponForm({ code: '', discountType: 'percent', discountValue: 10, minOrder: 0 })
      await loadAllAdminData()
      notify('Coupon created!')
    } catch (err) { notify(err.message, true) }
  }

  if (checkingAuth) {
    return <div className="ss-admin-login-wrap"><div className="ss-admin-login-card" style={{ textAlign: 'center' }}>Verifying Admin Session...</div></div>
  }

  if (!user) {
    return (
      <div className="ss-admin-login-wrap">
        <div className="ss-admin-login-card">
          <div className="ss-admin-login-logo"><img src="/images/logo.png" alt="Save & Smile" /></div>
          <h1>Admin Console</h1>
          <p className="ss-admin-login-sub">Sign in to manage Save &amp; Smile storefront &amp; database</p>
          {loginError && <div className="ss-alert-error">{loginError}</div>}
          <form onSubmit={handleLogin}>
            <div className="ss-field">
              <label htmlFor="admin-user">Username or Email</label>
              <input id="admin-user" type="text" className="ss-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="ss-field">
              <label htmlFor="admin-pass">Password</label>
              <input id="admin-pass" type="password" className="ss-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter admin password" required />
            </div>
            <button type="submit" className="ss-btn-primary" style={{ width: '100%' }} disabled={loggingIn}>
              {loggingIn ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Link to="/" style={{ fontSize: 13, color: '#015f63', fontWeight: 600 }}>← Return to Storefront</Link>
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'hero', label: `Hero Slides (${slides.length})`, icon: ImageIcon },
    { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
    { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
    { id: 'header', label: 'Header & Theme', icon: Palette },
  ]

  return (
    <div className="ss-admin-shell">
      <header className="ss-admin-topbar">
        <div className="ss-admin-brand">
          <div className="ss-admin-brand-pill"><img src={siteForm.logoUrl || '/images/logo.png'} alt="Save & Smile" /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Save &amp; Smile — Enterprise Admin</div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>{user.username} ({user.role})</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/" className="ss-btn-outline" style={{ textDecoration: 'none' }}><ExternalLink size={15} /> Storefront</Link>
          <button type="button" className="ss-btn-outline" onClick={() => { localStorage.removeItem(TOKEN_KEY); setToken(''); setUser(null) }}><LogOut size={15} /> Logout</button>
        </div>
      </header>

      <main className="ss-admin-main">
        {/* Tab Navigation */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {tabs.map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={active ? 'ss-btn-primary' : 'ss-btn-outline'}
                style={{ padding: '9px 14px', fontSize: 13 }}
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {msg && <div className="ss-alert-success">{msg}</div>}
        {errMsg && <div className="ss-alert-error">{errMsg}</div>}

        {/* 1. ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="ss-admin-grid">
            <div className="ss-admin-card"><h3>Total Revenue</h3><div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#015f63' }}>Rs. {Number(analytics?.totalRevenue || 0).toLocaleString()}</div></div>
            <div className="ss-admin-card"><h3>Total Products</h3><div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#015f63' }}>{analytics?.totalProducts ?? 0}</div></div>
            <div className="ss-admin-card"><h3>Registered Customers</h3><div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#015f63' }}>{analytics?.totalCustomers ?? 0}</div></div>
            <div className="ss-admin-card">
              <h3>Low Stock Alerts</h3>
              {(analytics?.lowStockProducts || []).length === 0 ? <p style={{ color: '#64748b' }}>All stock levels healthy.</p> : analytics.lowStockProducts.map((p) => (
                <div key={p.id} className="ss-toggle-row"><span>{p.name}</span><b style={{ color: '#dc2626' }}>{p.stock} left</b></div>
              ))}
            </div>
          </div>
        )}

        {/* 2. HERO SLIDES */}
        {activeTab === 'hero' && (
          <div className="ss-admin-grid">
            <form className="ss-admin-card" onSubmit={handleAddSlide}>
              <h3><Plus size={17} /> Add Animated Hero Slide</h3>
              <div className="ss-field"><label>Eyebrow Label</label><input className="ss-input" value={slideForm.label} onChange={(e) => setSlideForm({ ...slideForm, label: e.target.value })} placeholder="NEW COLLECTION" /></div>
              <div className="ss-field"><label>Main Heading *</label><input className="ss-input" required value={slideForm.title} onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })} /></div>
              <div className="ss-field"><label>Subheading</label><input className="ss-input" value={slideForm.subtitle} onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })} /></div>
              <div className="ss-field"><label>Primary CTA Text &amp; URL</label><div style={{ display: 'flex', gap: 8 }}><input className="ss-input" value={slideForm.primaryCtaText} onChange={(e) => setSlideForm({ ...slideForm, primaryCtaText: e.target.value })} /><input className="ss-input" value={slideForm.primaryCtaUrl} onChange={(e) => setSlideForm({ ...slideForm, primaryCtaUrl: e.target.value })} /></div></div>
              <div className="ss-field">
                <label>Desktop Image (Auto WebP)</label>
                <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleWebpUpload(e.target.files[0], 'hero', (url) => setSlideForm((p) => ({ ...p, desktopImage: url })))} />
                {slideForm.desktopImage && <img src={slideForm.desktopImage} alt="" style={{ height: 60, marginTop: 6, borderRadius: 8 }} />}
              </div>
              <div className="ss-field">
                <label>Mobile Image (Optional WebP)</label>
                <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleWebpUpload(e.target.files[0], 'hero', (url) => setSlideForm((p) => ({ ...p, mobileImage: url })))} />
              </div>
              <button type="submit" className="ss-btn-primary" disabled={uploading}>Publish Hero Slide</button>
            </form>

            <div className="ss-admin-card">
              <h3>Active Hero Slides ({slides.length})</h3>
              {slides.map((s) => (
                <div key={s.id} className="ss-toggle-row">
                  <div><b>{s.title}</b><div style={{ fontSize: 12, color: '#64748b' }}>{s.label}</div></div>
                  <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDeleteSlide(s.id)}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="ss-admin-grid">
            <form className="ss-admin-card" onSubmit={handleAddCategory}>
              <h3><Plus size={17} /> Add Category</h3>
              <div className="ss-field"><label>Category Name *</label><input className="ss-input" required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} /></div>
              <div className="ss-field">
                <label>Parent Category (Optional)</label>
                <select className="ss-input" value={catForm.parentId} onChange={(e) => setCatForm({ ...catForm, parentId: e.target.value })}>
                  <option value="">None (Main Category)</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="ss-field"><label>Description</label><input className="ss-input" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} /></div>
              <div className="ss-field">
                <label>Category Image (Auto WebP)</label>
                <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleWebpUpload(e.target.files[0], 'categories', (url) => setCatForm((p) => ({ ...p, imageUrl: url })))} />
              </div>
              <button type="submit" className="ss-btn-primary" disabled={uploading}>Save Category</button>
            </form>

            <div className="ss-admin-card">
              <h3>All Categories ({categories.length})</h3>
              {categories.map((c) => (
                <div key={c.id} className="ss-toggle-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {c.imageUrl && <img src={c.imageUrl} alt="" style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover' }} />}
                    <span><b>{c.name}</b> <small style={{ color: '#64748b' }}>/{c.slug}</small></span>
                  </div>
                  <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDeleteCategory(c.id)}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. PRODUCTS */}
        {activeTab === 'products' && (
          <div className="ss-admin-grid">
            <form className="ss-admin-card" onSubmit={handleSaveProduct}>
              <h3><Plus size={17} /> {editingProdId ? 'Edit Product' : 'Add New Product'}</h3>
              <div className="ss-field"><label>Product Name *</label><input className="ss-input" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div className="ss-field"><label>Price (PKR) *</label><input type="number" className="ss-input" required value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} /></div>
                <div className="ss-field"><label>Old Price</label><input type="number" className="ss-input" value={prodForm.compareAtPrice} onChange={(e) => setProdForm({ ...prodForm, compareAtPrice: e.target.value })} /></div>
                <div className="ss-field"><label>Stock</label><input type="number" className="ss-input" required value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })} /></div>
              </div>
              <div className="ss-field"><label>SKU</label><input className="ss-input" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} /></div>
              <div className="ss-field"><label>Short Description</label><input className="ss-input" value={prodForm.shortDescription} onChange={(e) => setProdForm({ ...prodForm, shortDescription: e.target.value })} /></div>
              <div className="ss-field"><label>Variants (comma-separated, e.g. Black, White)</label><input className="ss-input" value={prodForm.variantsText} onChange={(e) => setProdForm({ ...prodForm, variantsText: e.target.value })} /></div>
              <div className="ss-field">
                <label>Categories (Multi-select)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {categories.map((c) => (
                    <label key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={prodForm.categoryIds.includes(c.id)}
                        onChange={(e) => setProdForm((p) => ({
                          ...p,
                          categoryIds: e.target.checked ? [...p.categoryIds, c.id] : p.categoryIds.filter((id) => id !== c.id),
                        }))}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="ss-field">
                <label>Homepage Badges</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5 }}>
                  {[['isNew', 'New Arrival'], ['isTrending', 'Trending'], ['isBestseller', 'Best Seller'], ['isFlashSale', 'Flash Sale'], ['isFeatured', 'Featured']].map(([k, lbl]) => (
                    <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <input type="checkbox" checked={Boolean(prodForm[k])} onChange={(e) => setProdForm({ ...prodForm, [k]: e.target.checked })} /> {lbl}
                    </label>
                  ))}
                </div>
              </div>
              <div className="ss-field">
                <label><Upload size={13} /> Upload Product Images (Auto WebP)</label>
                <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleWebpUpload(e.target.files[0], 'products', (url) => setProdForm((p) => ({ ...p, images: [...p.images, url] })))} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                  {prodForm.images.map((im, i) => <img key={i} src={im} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover' }} />)}
                </div>
              </div>
              <button type="submit" className="ss-btn-primary" disabled={uploading}>{editingProdId ? 'Update Product' : 'Publish Product'}</button>
            </form>

            <div className="ss-admin-card">
              <h3>Products Catalog ({products.length})</h3>
              {products.map((p) => (
                <div key={p.id} className="ss-toggle-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {p.images?.[0] && <img src={p.images[0]} alt="" style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover' }} />}
                    <div><b>{p.name}</b><div style={{ fontSize: 12, color: '#64748b' }}>Rs. {p.price} · Stock: {p.stock}</div></div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="ss-btn-outline" onClick={() => { setEditingProdId(p.id); setProdForm({ ...p, variantsText: (p.variants || []).map((v) => v.label).join(', ') }) }}>Edit</button>
                    <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDeleteProduct(p.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. ORDERS */}
        {activeTab === 'orders' && (
          <div className="ss-admin-card">
            <h3>Customer Orders ({orders.length})</h3>
            {orders.length === 0 ? <p style={{ color: '#64748b' }}>No orders placed yet.</p> : orders.map((o) => (
              <div key={o.id} style={{ padding: '14px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <b>{o.order_number}</b> — {o.customer_name} ({o.customer_phone})
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>{o.city}: {o.address}</div>
                  <div style={{ fontSize: 12.5, color: '#015f63', fontWeight: 700 }}>Total: Rs. {Number(o.total).toLocaleString()}</div>
                </div>
                <select className="ss-input" style={{ width: 170 }} value={o.order_status} onChange={(e) => handleOrderStatus(o.id, e.target.value)}>
                  {['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* 6. COUPONS */}
        {activeTab === 'coupons' && (
          <div className="ss-admin-grid">
            <form className="ss-admin-card" onSubmit={handleAddCoupon}>
              <h3><Plus size={17} /> Create Coupon</h3>
              <div className="ss-field"><label>Code *</label><input className="ss-input" required value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="SAVE10" /></div>
              <div className="ss-field"><label>Type</label><select className="ss-input" value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}><option value="percent">Percentage (%)</option><option value="fixed">Fixed (PKR)</option></select></div>
              <div className="ss-field"><label>Value</label><input type="number" className="ss-input" required value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} /></div>
              <button type="submit" className="ss-btn-primary">Create Coupon</button>
            </form>
            <div className="ss-admin-card">
              <h3>Active Coupons</h3>
              {coupons.map((c) => <div key={c.id} className="ss-toggle-row"><b>{c.code}</b><span>{c.discount_value}{c.discount_type === 'percent' ? '%' : ' PKR'}</span></div>)}
            </div>
          </div>
        )}

        {/* 7. CUSTOMERS */}
        {activeTab === 'customers' && (
          <div className="ss-admin-card">
            <h3>Registered Customers ({customers.length})</h3>
            {customers.map((c) => <div key={c.id} className="ss-toggle-row"><span><b>{c.name}</b> ({c.email})</span><span>{c.city}</span></div>)}
          </div>
        )}

        {/* 8. HEADER & THEME CONTROLLER (Preserved) */}
        {activeTab === 'header' && (
          <form onSubmit={handleSaveSiteSettings}>
            <div className="ss-admin-header-row">
              <h2>Header, Announcement &amp; Theme Controller</h2>
              <button type="submit" className="ss-btn-primary"><Save size={16} /> Save &amp; Publish Changes</button>
            </div>
            <div className="ss-admin-grid">
              <section className="ss-admin-card">
                <h3><Palette size={18} /> Brand &amp; Theme Colors</h3>
                <div className="ss-field"><label>Brand Name</label><input type="text" className="ss-input" value={siteForm.brandName} onChange={(e) => setSiteForm({ ...siteForm, brandName: e.target.value })} /></div>
                <div className="ss-field"><label>Logo URL</label><input type="text" className="ss-input" value={siteForm.logoUrl} onChange={(e) => setSiteForm({ ...siteForm, logoUrl: e.target.value })} /></div>
                <div className="ss-color-row" style={{ marginBottom: 12 }}>
                  <div className="ss-color-box"><span>Primary Teal</span><input type="color" value={siteForm.themePrimary} onChange={(e) => setSiteForm({ ...siteForm, themePrimary: e.target.value })} /></div>
                  <div className="ss-color-box"><span>Turquoise</span><input type="color" value={siteForm.themeSecondary} onChange={(e) => setSiteForm({ ...siteForm, themeSecondary: e.target.value })} /></div>
                  <div className="ss-color-box"><span>Lime Accent</span><input type="color" value={siteForm.themeAccent} onChange={(e) => setSiteForm({ ...siteForm, themeAccent: e.target.value })} /></div>
                </div>
                <button type="button" className="ss-btn-outline" onClick={() => setSiteForm({ ...siteForm, themePrimary: '#015f63', themeSecondary: '#0bb5a6', themeAccent: '#7ba62d' })}><RotateCcw size={14} /> Reset Logo Colors</button>
              </section>

              <section className="ss-admin-card">
                <h3><Megaphone size={18} /> Top Announcement Bar</h3>
                <div className="ss-toggle-row" style={{ marginBottom: 12 }}><span>Show Ticker</span><input type="checkbox" checked={Boolean(siteForm.announcementEnabled)} onChange={(e) => setSiteForm({ ...siteForm, announcementEnabled: e.target.checked })} /></div>
                <div className="ss-field"><label>Text</label><input type="text" className="ss-input" value={siteForm.announcementText} onChange={(e) => setSiteForm({ ...siteForm, announcementText: e.target.value })} /></div>
                <div className="ss-field"><label>Phone</label><input type="text" className="ss-input" value={siteForm.announcementPhone} onChange={(e) => setSiteForm({ ...siteForm, announcementPhone: e.target.value })} /></div>
                <div className="ss-field"><label>URL</label><input type="text" className="ss-input" value={siteForm.announcementLink} onChange={(e) => setSiteForm({ ...siteForm, announcementLink: e.target.value })} /></div>
              </section>

              <section className="ss-admin-card">
                <h3><LayoutGrid size={18} /> Header Action Icons</h3>
                {[['showSearch', 'Search'], ['showPhone', 'Phone'], ['showWishlist', 'Wishlist'], ['showAccount', 'Account'], ['showCart', 'Cart']].map(([k, lbl]) => (
                  <label key={k} className="ss-toggle-row"><span>{lbl}</span><input type="checkbox" checked={Boolean(siteForm[k])} onChange={(e) => setSiteForm({ ...siteForm, [k]: e.target.checked })} /></label>
                ))}
              </section>

              <section className="ss-admin-card">
                <h3><Navigation size={18} /> Navigation Menu Links</h3>
                {(siteForm.navLinks || []).map((item, idx) => (
                  <div className="ss-nav-editor-row" key={idx}>
                    <input type="text" className="ss-input" value={item.label} onChange={(e) => setSiteForm((p) => ({ ...p, navLinks: p.navLinks.map((n, i) => i === idx ? { ...n, label: e.target.value } : n) }))} />
                    <input type="text" className="ss-input" value={item.to} onChange={(e) => setSiteForm((p) => ({ ...p, navLinks: p.navLinks.map((n, i) => i === idx ? { ...n, to: e.target.value } : n) }))} />
                    <input type="checkbox" checked={item.enabled !== false} onChange={(e) => setSiteForm((p) => ({ ...p, navLinks: p.navLinks.map((n, i) => i === idx ? { ...n, enabled: e.target.checked } : n) }))} />
                  </div>
                ))}
              </section>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
