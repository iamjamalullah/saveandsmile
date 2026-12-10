import { useEffect, useState } from 'react'
import { X, ShoppingCart } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { resolveProductVariation } from '../utils/variations'

export default function QuickAddModal() {
  const { quickAddProduct, setQuickAddProduct, addToCart } = useStore()
  const [colorId, setColorId] = useState(null)
  const [designId, setDesignId] = useState(null)
  const [sizeId, setSizeId] = useState(null)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    if (quickAddProduct) {
      setColorId(quickAddProduct.initialColorId || null)
      setDesignId(quickAddProduct.initialDesignId || null)
      setSizeId(null)
      setQty(1)
    }
  }, [quickAddProduct])

  if (!quickAddProduct?.product) return null

  const p = quickAddProduct.product
  const resolved = resolveProductVariation(p, colorId, designId, sizeId)
  const colors = (p.colors || []).filter((c) => c.isActive !== false)
  const designs = (p.designs || []).filter((d) => d.isActive !== false)
  const sizes = resolved.availableSizes || []

  const canAdd = resolved.stock > 0 && (!sizes.length || (resolved.activeSize && resolved.activeSize.inStock))

  const handleConfirm = () => {
    if (!canAdd) return
    addToCart(p, qty, {
      variantId: resolved.matchedVariant?.id || null,
      sku: resolved.sku,
      colorName: resolved.activeColor?.name || '',
      designName: resolved.activeDesign?.name || '',
      sizeName: resolved.activeSize?.name || '',
      price: resolved.price,
      image: resolved.images[0],
    })
    setQuickAddProduct(null)
  }

  return (
    <div className="ss-modal-backdrop" onClick={() => setQuickAddProduct(null)} role="dialog" aria-modal="true">
      <div className="ss-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, padding: 24 }}>
        <button
          type="button"
          onClick={() => setQuickAddProduct(null)}
          aria-label="Close"
          style={{ position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: '50%', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
        >
          <X size={17} />
        </button>

        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
          <img src={resolved.images[0]} alt={p.name} style={{ width: 82, height: 108, objectFit: 'cover', borderRadius: 12, background: '#f8fafc' }} />
          <div>
            <h3 style={{ margin: '0 0 4px', fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#015f63', fontSize: 16 }}>{p.name}</h3>
            <div style={{ fontWeight: 800, fontSize: 17, color: '#0f172a' }}>PKR {Number(resolved.price).toLocaleString()}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: resolved.stock > 0 ? '#059669' : '#dc2626', marginTop: 4 }}>
              {resolved.stock > 0 ? `In Stock (${resolved.stock} available)` : 'Out of Stock'}
              {resolved.sku && <span style={{ color: '#64748b', marginLeft: 8 }}>SKU: {resolved.sku}</span>}
            </div>
          </div>
        </div>

        {designs.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Design: {resolved.activeDesign?.name}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {designs.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDesignId(d.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: resolved.activeDesign?.id === d.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                    background: resolved.activeDesign?.id === d.id ? '#ecfdf5' : '#fff',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {colors.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Color: {resolved.activeColor?.name}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {colors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 99,
                    border: resolved.activeColor?.id === c.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                    background: '#fff',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ width: 14, height: 14, borderRadius: '50%', background: c.hexCode, border: '1px solid rgba(0,0,0,0.2)' }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {sizes.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Size: {resolved.activeSize?.name}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {sizes.map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  disabled={!sz.inStock}
                  onClick={() => setSizeId(sz.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: resolved.activeSize?.id === sz.id ? '2px solid #015f63' : '1px solid #cbd5e1',
                    background: !sz.inStock ? '#f1f5f9' : resolved.activeSize?.id === sz.id ? '#ecfdf5' : '#fff',
                    color: !sz.inStock ? '#94a3b8' : '#0f172a',
                    textDecoration: !sz.inStock ? 'line-through' : 'none',
                    fontWeight: 700,
                    fontSize: 12.5,
                    cursor: sz.inStock ? 'pointer' : 'not-allowed',
                  }}
                >
                  {sz.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <input type="number" min={1} max={Math.max(1, resolved.stock)} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))} className="ss-input" style={{ width: 76 }} />
          <button type="button" className="ss-btn-primary" style={{ flex: 1 }} disabled={!canAdd} onClick={handleConfirm}>
            <ShoppingCart size={16} />
            <span>{canAdd ? 'Add Selected to Cart' : 'Unavailable'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
