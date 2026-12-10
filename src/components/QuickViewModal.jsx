import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, ShoppingCart, Star, ExternalLink } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export default function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore()
  const [selectedVariant, setSelectedVariant] = useState('')
  const [qty, setQty] = useState(1)

  if (!quickViewProduct) return null

  const p = quickViewProduct
  const variantLabel = selectedVariant || p.variants?.[0]?.label || ''

  return (
    <div
      className="ss-modal-backdrop"
      onClick={() => setQuickViewProduct(null)}
      role="dialog"
      aria-modal="true"
      aria-label={p.name}
    >
      <div className="ss-modal-card" onClick={(e) => e.stopPropagation()} style={{ padding: 24 }}>
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, alignItems: 'center' }}>
          <div style={{ borderRadius: 16, overflow: 'hidden', background: '#f8fafc', aspectRatio: '1/1' }}>
            <img
              src={p.images?.[0] || '/images/logo.png'}
              alt={p.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div>
            <div className="ss-prod-cat">{p.categoryNames?.[0] || p.brand}</div>
            <h2 style={{ margin: '0 0 8px', fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#015f63' }}>{p.name}</h2>

            <div className="ss-prod-rating" style={{ marginBottom: 14 }}>
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <b>{Number(p.rating || 5).toFixed(1)}</b>
              <span>({p.reviewCount || 0} reviews)</span>
            </div>

            <div className="ss-prod-price-row" style={{ marginBottom: 14 }}>
              <span className="ss-prod-price" style={{ fontSize: '1.45rem' }}>
                Rs. {Number(p.price).toLocaleString()}
              </span>
              {p.compareAtPrice > p.price && (
                <span className="ss-prod-compare">Rs. {Number(p.compareAtPrice).toLocaleString()}</span>
              )}
            </div>

            <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.55, marginBottom: 16 }}>
              {p.shortDescription || p.description || 'Premium quality product with Cash on Delivery nationwide.'}
            </p>

            {Array.isArray(p.variants) && p.variants.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Select Option:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {p.variants.map((v, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedVariant(v.label)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: variantLabel === v.label ? '2px solid #015f63' : '1px solid #cbd5e1',
                        background: variantLabel === v.label ? '#ecfdf5' : '#ffffff',
                        fontWeight: 600,
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
              <input
                type="number"
                min={1}
                max={Math.max(1, p.stock)}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))}
                className="ss-input"
                style={{ width: 76 }}
              />
              <button
                type="button"
                className="ss-prod-atc-btn"
                disabled={p.stock <= 0}
                onClick={() => {
                  addToCart(p, qty, variantLabel)
                  setQuickViewProduct(null)
                }}
              >
                <ShoppingCart size={16} />
                <span>{p.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>
            </div>

            <Link
              to={`/product/${p.slug}`}
              onClick={() => setQuickViewProduct(null)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: '#015f63' }}
            >
              View Full Product Details <ExternalLink size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
