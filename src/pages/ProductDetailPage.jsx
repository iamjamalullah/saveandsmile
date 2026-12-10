import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ShoppingCart, Zap, Heart, Star, Truck, RefreshCw, ShieldCheck, Ruler, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { resolveProductVariation } from '../utils/variations'
import ProductCard from '../components/ProductCard'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { products, addToCart, wishlist, toggleWishlist, addRecentlyViewed, showToast } = useStore()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImg, setActiveImg] = useState(0)
  const [colorId, setColorId] = useState(null)
  const [designId, setDesignId] = useState(null)
  const [sizeId, setSizeId] = useState(null)
  const [qty, setQty] = useState(1)
  const [showSizeGuide, setShowSizeGuide] = useState(false)
  const [reviews, setReviews] = useState([])
  const [revName, setRevName] = useState('')
  const [revRating, setRevRating] = useState(5)
  const [revComment, setRevComment] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/products/${slug}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return
        setProduct(data)
        setActiveImg(0)
        setColorId(null)
        setDesignId(null)
        setSizeId(null)
        if (data?.id) {
          addRecentlyViewed(data.id)
          fetch(`/api/reviews?productId=${data.id}`)
            .then((r) => (r.ok ? r.json() : []))
            .then((rv) => active && setReviews(Array.isArray(rv) ? rv : []))
        }
      })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [slug, addRecentlyViewed])

  if (loading) {
    return <main className="ss-section"><div className="ss-container"><div className="ss-stage-card">Loading product details...</div></div></main>
  }

  if (!product) {
    return (
      <main className="ss-section">
        <div className="ss-container">
          <div className="ss-stage-card"><h2>Product Not Found</h2><p>This product may have been removed or moved.</p></div>
        </div>
      </main>
    )
  }

  const resolved = resolveProductVariation(product, colorId, designId, sizeId)
  const images = resolved.images
  const colors = (product.colors || []).filter((c) => c.isActive !== false)
  const designs = (product.designs || []).filter((d) => d.isActive !== false)
  const sizes = resolved.availableSizes || []
  const canAdd = resolved.stock > 0 && (!sizes.length || (resolved.activeSize && resolved.activeSize.inStock))
  const isWishlisted = wishlist.includes(product.id)
  const related = products.filter((p) => p.id !== product.id).slice(0, 4)

  const handleAdd = (buyNow = false) => {
    if (!canAdd) return
    addToCart(product, qty, {
      variantId: resolved.matchedVariant?.id || null,
      sku: resolved.sku,
      colorName: resolved.activeColor?.name || '',
      designName: resolved.activeDesign?.name || '',
      sizeName: resolved.activeSize?.name || '',
      price: resolved.price,
      image: images[0],
    })
    if (buyNow) navigate('/checkout')
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, customerName: revName, rating: revRating, comment: revComment }),
      })
      const created = await res.json()
      if (!res.ok) throw new Error(created.error || 'Failed to submit review')
      setReviews((prev) => [created, ...prev])
      setRevName('')
      setRevComment('')
      showToast('Thank you for your review!')
    } catch (err) { showToast(err.message, 'error') }
  }

  return (
    <main className="ss-section">
      <div className="ss-container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 36, alignItems: 'start' }}>
          {/* Gallery */}
          <div>
            <div style={{ borderRadius: 14, overflow: 'hidden', background: '#f8fafc', border: '1px solid rgba(1,95,99,0.12)', aspectRatio: '3/4', marginBottom: 12 }}>
              <img src={images[activeImg] || images[0]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {images.map((img, idx) => (
                  <button key={idx} type="button" onClick={() => setActiveImg(idx)} style={{ width: 64, height: 84, padding: 0, borderRadius: 8, overflow: 'hidden', border: activeImg === idx ? '2.5px solid #015f63' : '1px solid #cbd5e1', cursor: 'pointer' }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="ss-admin-card" style={{ padding: 28 }}>
            <div className="ss-prod-cat">{product.collectionNames?.[0] || product.categoryNames?.[0] || product.brand}</div>
            <h1 style={{ margin: '0 0 10px', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '1.7rem', color: '#015f63' }}>
              {product.name}
            </h1>

            <div className="ss-prod-rating" style={{ marginBottom: 14 }}>
              <Star size={15} fill="#f59e0b" color="#f59e0b" />
              <b>{Number(product.rating || 5).toFixed(1)}</b>
              <span>({reviews.length || product.reviewCount || 0} reviews)</span>
              {resolved.sku && <span style={{ marginLeft: 12 }}>SKU: {resolved.sku}</span>}
              <span style={{ marginLeft: 'auto', fontWeight: 700, color: resolved.stock > 0 ? '#059669' : '#dc2626' }}>
                {resolved.stock > 0 ? `In Stock (${resolved.stock})` : 'Out of Stock'}
              </span>
            </div>

            <div className="ss-prod-price-row" style={{ marginBottom: 16 }}>
              <span className="ss-prod-price" style={{ fontSize: '1.65rem' }}>PKR {Number(resolved.price).toLocaleString()}</span>
              {resolved.compareAtPrice > resolved.price && (
                <span className="ss-prod-compare" style={{ fontSize: '1.05rem' }}>PKR {Number(resolved.compareAtPrice).toLocaleString()}</span>
              )}
            </div>

            <p style={{ fontSize: 14.5, lineHeight: 1.65, color: '#334155', marginBottom: 18 }}>
              {product.description || product.shortDescription}
            </p>

            {/* Design Selector */}
            {designs.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Design / Pattern: {resolved.activeDesign?.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {designs.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => { setDesignId(d.id); setActiveImg(0) }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 10,
                        border: resolved.activeDesign?.id === d.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                        background: resolved.activeDesign?.id === d.id ? '#ecfdf5' : '#ffffff', fontWeight: 600, fontSize: 12.5, cursor: 'pointer',
                      }}
                    >
                      {d.thumbnailUrl && <img src={d.thumbnailUrl} alt="" style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover' }} />}
                      <span>{d.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color Selector */}
            {colors.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Color: {resolved.activeColor?.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setColorId(c.id); setActiveImg(0) }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 12px', borderRadius: 99,
                        border: resolved.activeColor?.id === c.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                        background: '#ffffff', fontWeight: 600, fontSize: 12.5, cursor: 'pointer',
                      }}
                    >
                      <span style={{ width: 15, height: 15, borderRadius: '50%', background: c.hexCode, border: '1px solid rgba(0,0,0,0.2)' }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {sizes.length > 0 && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>Size: {resolved.activeSize?.name}</span>
                  {product.sizeGuideUrl && (
                    <button type="button" onClick={() => setShowSizeGuide(true)} style={{ background: 'none', border: 'none', color: '#015f63', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Ruler size={14} /> Size Guide
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {sizes.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      disabled={!sz.inStock}
                      onClick={() => setSizeId(sz.id)}
                      style={{
                        padding: '8px 14px', borderRadius: 10,
                        border: resolved.activeSize?.id === sz.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                        background: !sz.inStock ? '#f1f5f9' : resolved.activeSize?.id === sz.id ? '#ecfdf5' : '#ffffff',
                        color: !sz.inStock ? '#94a3b8' : '#0f172a',
                        textDecoration: !sz.inStock ? 'line-through' : 'none',
                        fontWeight: 700, cursor: sz.inStock ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {sz.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
              <input type="number" min={1} max={Math.max(1, resolved.stock)} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))} className="ss-input" style={{ width: 82 }} />
              <button type="button" className="ss-btn-primary" style={{ flex: 1 }} disabled={!canAdd} onClick={() => handleAdd(false)}>
                <ShoppingCart size={17} />
                <span>{canAdd ? 'Add to Cart' : 'Unavailable'}</span>
              </button>
              <button type="button" disabled={!canAdd} onClick={() => handleAdd(true)} style={{ padding: '11px 20px', borderRadius: 10, border: 'none', background: '#7ba62d', color: '#fff', fontWeight: 700, cursor: canAdd ? 'pointer' : 'not-allowed', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Zap size={16} /> Buy Now
              </button>
              <button type="button" className="ss-btn-outline" onClick={() => toggleWishlist(product.id)} aria-label="Wishlist">
                <Heart size={17} fill={isWishlisted ? '#e11d48' : 'none'} color={isWishlisted ? '#e11d48' : '#015f63'} />
              </button>
            </div>

            {product.fabricInfo && (
              <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 10, fontSize: 13, color: '#334155', marginBottom: 14 }}>
                <b>Fabric &amp; Material:</b> {product.fabricInfo}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, paddingTop: 16, borderTop: '1px solid #f1f5f9', fontSize: 12.5, color: '#475569' }}>
              <div><Truck size={15} color="#015f63" /> 2-5 Days COD</div>
              <div><RefreshCw size={15} color="#015f63" /> 7-Day Returns</div>
              <div><ShieldCheck size={15} color="#015f63" /> Quality Checked</div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section style={{ marginTop: 48 }}>
          <h2 className="ss-section-title" style={{ marginBottom: 18 }}>Customer Reviews ({reviews.length})</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20 }}>
            <div className="ss-admin-card">
              <h3>Write a Review</h3>
              <form onSubmit={handleReviewSubmit}>
                <div className="ss-field"><label>Your Name</label><input type="text" className="ss-input" required value={revName} onChange={(e) => setRevName(e.target.value)} /></div>
                <div className="ss-field"><label>Rating</label><select className="ss-input" value={revRating} onChange={(e) => setRevRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}</select></div>
                <div className="ss-field"><label>Comment</label><textarea className="ss-input" rows={3} required value={revComment} onChange={(e) => setRevComment(e.target.value)} /></div>
                <button type="submit" className="ss-btn-primary">Submit Review</button>
              </form>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {reviews.length === 0 ? <div className="ss-admin-card">No reviews yet.</div> : reviews.map((r) => (
                <div key={r.id} className="ss-admin-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><b>{r.customer_name || r.customerName}</b><span style={{ color: '#f59e0b', fontWeight: 700 }}>{'★'.repeat(r.rating || 5)}</span></div>
                  <p style={{ margin: 0, fontSize: 14, color: '#334155' }}>{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 className="ss-section-title" style={{ marginBottom: 18 }}>Related Products</h2>
            <div className="ss-prod-grid">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}
      </div>

      {showSizeGuide && product.sizeGuideUrl && (
        <div className="ss-modal-backdrop" onClick={() => setShowSizeGuide(false)}>
          <div className="ss-modal-card" style={{ maxWidth: 640, padding: 18 }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setShowSizeGuide(false)} style={{ position: 'absolute', top: 10, right: 10, borderRadius: '50%', width: 32, height: 32, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><X size={16} /></button>
            <h3 style={{ margin: '0 0 12px', color: '#015f63' }}>Size Guide</h3>
            <img src={product.sizeGuideUrl} alt="Size Guide" style={{ width: '100%', borderRadius: 10 }} />
          </div>
        </div>
      )}
    </main>
  )
}
