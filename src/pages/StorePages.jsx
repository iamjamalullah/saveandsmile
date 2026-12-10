import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Star, Search, MessageCircle } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'

export function CategoriesPage() {
  const { categories } = useStore()
  return (
    <main className="ss-section">
      <div className="ss-container">
        <h1 className="ss-section-title" style={{ marginBottom: 22 }}>All Product Categories</h1>
        {categories.length > 0 ? (
          <div className="ss-cat-grid">
            {categories.map((cat) => (
              <Link key={cat.id} to={`/category/${cat.slug}`} className="ss-cat-card">
                <div className="ss-cat-img-wrap">
                  <img src={cat.imageUrl || '/images/logo.png'} alt={cat.name} />
                </div>
                <div className="ss-cat-name">{cat.name}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="ss-stage-card">
            <h2>No Categories Yet</h2>
            <p>Create categories in <Link to="/admina" style={{ color: '#015f63', fontWeight: 700 }}>Admin Console</Link>.</p>
          </div>
        )}
      </div>
    </main>
  )
}

export function WishlistPage() {
  const { products, wishlist } = useStore()
  const saved = products.filter((p) => wishlist.includes(p.id))
  return (
    <main className="ss-section">
      <div className="ss-container">
        <h1 className="ss-section-title" style={{ marginBottom: 22 }}>Your Wishlist ({saved.length})</h1>
        {saved.length > 0 ? (
          <div className="ss-prod-grid">
            {saved.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="ss-stage-card">
            <h2>Wishlist is Empty</h2>
            <p><Link to="/shop" style={{ color: '#015f63', fontWeight: 700 }}>Explore products</Link> and tap the heart icon to save favorites.</p>
          </div>
        )}
      </div>
    </main>
  )
}

export function WholesalePage() {
  return (
    <main className="ss-section">
      <div className="ss-container" style={{ maxWidth: 820 }}>
        <div className="ss-admin-card" style={{ padding: 32 }}>
          <h1 className="ss-section-title" style={{ marginBottom: 12 }}>Wholesale &amp; Bulk Buying</h1>
          <p style={{ color: '#475569', lineHeight: 1.65 }}>
            Save &amp; Smile supplies retail shopkeepers, e-commerce resellers, and corporate gift buyers across Pakistan at direct wholesale rates.
          </p>
          <a
            href="https://wa.me/923218273588?text=Assalam-o-Alaikum%2C%20I%20want%20wholesale%20rates%20from%20Save%20%26%20Smile"
            target="_blank"
            rel="noreferrer"
            className="ss-btn-primary"
            style={{ marginTop: 14 }}
          >
            <MessageCircle size={17} /> WhatsApp Wholesale Desk (0321-8273588)
          </a>
        </div>
      </div>
    </main>
  )
}

export function ReviewsPage() {
  const { reviews } = useStore()
  return (
    <main className="ss-section">
      <div className="ss-container">
        <h1 className="ss-section-title" style={{ marginBottom: 22 }}>Customer Reviews</h1>
        {reviews.length === 0 ? (
          <div className="ss-stage-card">No reviews submitted yet.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {reviews.map((r) => (
              <div key={r.id} className="ss-admin-card">
                <div style={{ display: 'flex', gap: 3, marginBottom: 8 }}>
                  {Array.from({ length: r.rating || 5 }).map((_, i) => <Star key={i} size={15} fill="#f59e0b" color="#f59e0b" />)}
                </div>
                <p style={{ margin: '0 0 10px', color: '#334155' }}>"{r.comment}"</p>
                <b style={{ color: '#015f63', fontSize: 13 }}>— {r.customerName}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

export function ContactPage() {
  return (
    <main className="ss-section">
      <div className="ss-container" style={{ maxWidth: 680 }}>
        <div className="ss-admin-card" style={{ padding: 32 }}>
          <h1 className="ss-section-title" style={{ marginBottom: 12 }}>Contact Save &amp; Smile</h1>
          <p style={{ color: '#475569', lineHeight: 1.6 }}>
            Need help with an order, bulk inquiry, or product question? Reach us directly:
          </p>
          <ul style={{ lineHeight: 2, color: '#0f172a' }}>
            <li><b>WhatsApp / Call:</b> 0321-8273588</li>
            <li><b>Email:</b> support@saveandsmile.pk</li>
            <li><b>Delivery:</b> Nationwide Cash on Delivery across Pakistan</li>
          </ul>
        </div>
      </div>
    </main>
  )
}

export function TrackOrderPage() {
  const [orderNum, setOrderNum] = useState('')
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')

  const handleTrack = async (e) => {
    e.preventDefault()
    setErr('')
    setResult(null)
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(orderNum.trim())}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Order not found')
      setResult(data)
    } catch (error) {
      setErr(error.message)
    }
  }

  return (
    <main className="ss-section">
      <div className="ss-container" style={{ maxWidth: 540 }}>
        <div className="ss-admin-card" style={{ padding: 28 }}>
          <h1 className="ss-section-title" style={{ marginBottom: 14 }}>Track Your Order</h1>
          <form onSubmit={handleTrack} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input type="text" className="ss-input" required placeholder="Enter Order # (e.g. SS-123456-789)" value={orderNum} onChange={(e) => setOrderNum(e.target.value)} />
            <button type="submit" className="ss-btn-primary"><Search size={16} /> Track</button>
          </form>
          {err && <div className="ss-alert-error">{err}</div>}
          {result && (
            <div className="ss-alert-success">
              <div><b>Order:</b> {result.order_number}</div>
              <div><b>Status:</b> {result.order_status}</div>
              <div><b>City:</b> {result.city}</div>
              <div><b>Total:</b> Rs. {Number(result.total).toLocaleString()}</div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export function CmsPolicyPage() {
  const { slug } = useParams()
  const [page, setPage] = useState(null)

  useEffect(() => {
    fetch(`/api/pages/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setPage)
  }, [slug])

  return (
    <main className="ss-section">
      <div className="ss-container" style={{ maxWidth: 820 }}>
        <div className="ss-admin-card" style={{ padding: 32 }}>
          <h1 className="ss-section-title" style={{ marginBottom: 14 }}>{page?.title || 'Save & Smile'}</h1>
          <p style={{ color: '#334155', lineHeight: 1.75, whiteSpace: 'pre-line' }}>
            {page?.content || 'Loading page content...'}
          </p>
        </div>
      </div>
    </main>
  )
}
