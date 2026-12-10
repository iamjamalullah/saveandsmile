import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X, ShoppingCart, Star, ExternalLink } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { resolveProductVariation } from '../utils/variations'

export default function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore()
  const [colorId, setColorId] = useState(null)
  const [designId, setDesignId] = useState(null)
  const [sizeId, setSizeId] = useState(null)
  const [activeImg, setActiveImg] = useState(0)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setColorId(null)
    setDesignId(null)
    setSizeId(null)
    setActiveImg(0)
    setQty(1)
  }, [quickViewProduct])

  if (!quickViewProduct) return null

  const p = quickViewProduct
  const resolved = resolveProductVariation(p, colorId, designId, sizeId)
  const colors = (p.colors || []).filter((c) => c.isActive !== false)
  const designs = (p.designs || []).filter((d) => d.isActive !== false)
  const sizes = resolved.availableSizes || []
  const canAdd = resolved.stock > 0 && (!sizes.length || (resolved.activeSize && resolved.activeSize.inStock))

  return (
    <div className="ss-modal-backdrop" onClick={() => setQuickViewProduct(null)} role="dialog" aria-modal="true" aria-label={p.name}>
      <div className="ss-modal-card" onClick={(e) => e.stopPropagation()} style={{ padding: 24 }}>
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          style={{ position: 'absolute', top: 14, right: 14, width: 36, height: 36, borderRadius: '50%', border: '1px solid #e2e8f0', background: '#ffffff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, alignItems: 'start' }}>
          <div>
            <div style={{ borderRadius: 16, overflow: 'hidden', background: '#f8fafc', aspectRatio: '3/4' }}>
              <img src={resolved.images[activeImg] || resolved.images[0]} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            {resolved.images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {resolved.images.map((im, i) => (
                  <button key={i} type="button" onClick={() => setActiveImg(i)} style={{ width: 52, height: 68, padding: 0, borderRadius: 8, overflow: 'hidden', border: activeImg === i ? '2px solid #015f63' : '1px solid #cbd5e1', cursor: 'pointer' }}>
                    <img src={im} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="ss-prod-cat">{p.collectionNames?.[0] || p.categoryNames?.[0] || p.brand}</div>
            <h2 style={{ margin: '0 0 8px', fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#015f63' }}>{p.name}</h2>

            <div className="ss-prod-rating" style={{ marginBottom: 12 }}>
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <b>{Number(p.rating || 5).toFixed(1)}</b>
              <span>({p.reviewCount || 0} reviews)</span>
              {resolved.sku && <span style={{ marginLeft: 10 }}>SKU: {resolved.sku}</span>}
            </div>

            <div className="ss-prod-price-row" style={{ marginBottom: 12 }}>
              <span className="ss-prod-price" style={{ fontSize: '1.45rem' }}>PKR {Number(resolved.price).toLocaleString()}</span>
              {resolved.compareAtPrice > resolved.price && (
                <span className="ss-prod-compare">PKR {Number(resolved.compareAtPrice).toLocaleString()}</span>
              )}
            </div>

            <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 14 }}>
              {p.shortDescription || p.description || 'Premium quality with Cash on Delivery nationwide.'}
            </p>

            {designs.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Design: {resolved.activeDesign?.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {designs.map((d) => (
                    <button key={d.id} type="button" onClick={() => { setDesignId(d.id); setActiveImg(0) }} style={{ padding: '5px 10px', borderRadius: 8, border: resolved.activeDesign?.id === d.id ? '2px solid #015f63' : '1px solid #cbd5e1', background: resolved.activeDesign?.id === d.id ? '#ecfdf5' : '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {colors.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Color: {resolved.activeColor?.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {colors.map((c) => (
                    <button key={c.id} type="button" title={c.name} onClick={() => { setColorId(c.id); setActiveImg(0) }} className={`ss-lux-swatch ${resolved.activeColor?.id === c.id ? 'is-active' : ''}`} style={{ backgroundColor: c.hexCode }} />
                  ))}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Size: {resolved.activeSize?.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {sizes.map((sz) => (
                    <button key={sz.id} type="button" disabled={!sz.inStock} onClick={() => setSizeId(sz.id)} style={{ padding: '6px 12px', borderRadius: 8, border: resolved.activeSize?.id === sz.id ? '2px solid #015f63' : '1px solid #cbd5e1', background: !sz.inStock ? '#f1f5f9' : resolved.activeSize?.id === sz.id ? '#ecfdf5' : '#fff', color: !sz.inStock ? '#94a3b8' : '#0f172a', textDecoration: !sz.inStock ? 'line-through' : 'none', fontWeight: 700, fontSize: 12, cursor: sz.inStock ? 'pointer' : 'not-allowed' }}>
                      {sz.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
              <input type="number" min={1} max={Math.max(1, resolved.stock)} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))} className="ss-input" style={{ width: 76 }} />
              <button
                type="button"
                className="ss-prod-atc-btn"
                disabled={!canAdd}
                onClick={() => {
                  addToCart(p, qty, {
                    variantId: resolved.matchedVariant?.id || null,
                    sku: resolved.sku,
                    colorName: resolved.activeColor?.name || '',
                    designName: resolved.activeDesign?.name || '',
                    sizeName: resolved.activeSize?.name || '',
                    price: resolved.price,
                    image: resolved.images[0],
                  })
                  setQuickViewProduct(null)
                }}
              >
                <ShoppingCart size={16} />
                <span>{canAdd ? 'Add to Cart' : 'Out of Stock'}</span>
              </button>
            </div>

            <Link to={`/product/${p.slug}`} onClick={() => setQuickViewProduct(null)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: '#015f63' }}>
              View Full Product Details <ExternalLink size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
