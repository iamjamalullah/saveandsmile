import { Link } from 'react-router-dom'
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react'
import { useStore } from '../context/StoreContext'

const FREE_SHIPPING_THRESHOLD = 3000

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
  } = useStore()

  if (!cartDrawerOpen) return null

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal)
  const progressPct = Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100))

  return (
    <>
      <div className="ss-cart-backdrop" onClick={() => setCartDrawerOpen(false)} />
      <aside className="ss-cart-drawer" aria-label="Shopping cart drawer">
        <div
          style={{
            padding: '16px 20px',
            background: 'linear-gradient(135deg, #01464a, #015f63)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={20} />
            <b style={{ fontSize: 15.5 }}>Your Cart ({cartCount})</b>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.25)',
              background: 'rgba(255,255,255,0.1)',
              color: '#fff',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Free Shipping Bar */}
        <div style={{ padding: '12px 20px', background: '#f2f8f8', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#015f63', marginBottom: 6 }}>
            {remainingForFree === 0
              ? '🎉 You unlocked FREE Nationwide Delivery!'
              : `Add Rs. ${remainingForFree.toLocaleString()} more for FREE Delivery`}
          </div>
          <div style={{ height: 6, borderRadius: 99, background: '#cbd5e1', overflow: 'hidden' }}>
            <div style={{ width: `${progressPct}%`, height: '100%', background: '#7ba62d', transition: 'width 0.3s ease' }} />
          </div>
        </div>

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 16px', color: '#64748b' }}>
              <ShoppingBag size={42} style={{ opacity: 0.35, marginBottom: 12 }} />
              <p style={{ margin: '0 0 14px', fontWeight: 600 }}>Your shopping cart is empty.</p>
              <Link
                to="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="ss-btn-primary"
                style={{ display: 'inline-flex' }}
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantLabel}`}
                  style={{
                    display: 'flex',
                    gap: 12,
                    paddingBottom: 14,
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <img
                    src={item.image || '/images/logo.png'}
                    alt={item.name}
                    style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover', background: '#f8fafc' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{item.name}</div>
                    {item.variantLabel && (
                      <div style={{ fontSize: 12, color: '#64748b' }}>{item.variantLabel}</div>
                    )}
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#015f63', margin: '4px 0 8px' }}>
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity - 1)}
                        style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity + 1)}
                        style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantLabel)}
                        aria-label="Remove item"
                        style={{ marginLeft: 'auto', border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div style={{ padding: 18, borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 15 }}>
              <span style={{ color: '#475569', fontWeight: 600 }}>Subtotal</span>
              <b style={{ color: '#015f63' }}>Rs. {cartSubtotal.toLocaleString()}</b>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="ss-btn-outline"
                style={{ justifyContent: 'center' }}
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="ss-btn-primary"
              >
                <span>Checkout</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
