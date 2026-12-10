import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Tag, Truck } from 'lucide-react'
import { useStore } from '../context/StoreContext'

const PAKISTAN_CITIES = [
  'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad',
  'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad', 'Other',
]

export default function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, showToast } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('Lahore')
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery')
  const [couponCode, setCouponCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState(null)
  const [error, setError] = useState('')

  const shippingFee = cartSubtotal >= 3000 || cartSubtotal === 0 ? 0 : 200
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee)

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), subtotal: cartSubtotal }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Invalid coupon')
      setDiscountAmount(data.discount)
      setAppliedCoupon(data.code)
      showToast(`Coupon ${data.code} applied (-Rs. ${data.discount})!`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          customerEmail: email,
          city,
          address,
          paymentMethod,
          couponCode: appliedCoupon,
          discountAmount,
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            colorName: i.colorName || '',
            designName: i.designName || '',
            sizeName: i.sizeName || '',
            selectedImage: i.image || '',
            variantLabel: i.variantLabel,
            quantity: i.quantity,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Order placement failed')
      setConfirmedOrder(data)
      clearCart()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmedOrder) {
    return (
      <main className="ss-section">
        <div className="ss-container" style={{ maxWidth: 620 }}>
          <div className="ss-admin-card" style={{ textAlign: 'center', padding: 36 }}>
            <CheckCircle2 size={54} color="#7ba62d" style={{ marginBottom: 12 }} />
            <h1 style={{ margin: '0 0 8px', fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#015f63' }}>
              Order Confirmed!
            </h1>
            <p style={{ color: '#475569', marginBottom: 18 }}>
              Thank you <b>{confirmedOrder.customer_name}</b>! Your order number is:
            </p>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#015f63', background: '#ecfdf5', padding: '12px 20px', borderRadius: 12, display: 'inline-block', marginBottom: 20 }}>
              {confirmedOrder.order_number}
            </div>
            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24 }}>
              Total Payable ({confirmedOrder.payment_method}): <b>Rs. {Number(confirmedOrder.total).toLocaleString()}</b>
            </p>
            <Link to="/shop" className="ss-btn-primary">Continue Shopping</Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="ss-section">
      <div className="ss-container">
        <h1 className="ss-section-title" style={{ marginBottom: 24 }}>Checkout &amp; Delivery</h1>

        {cart.length === 0 ? (
          <div className="ss-stage-card">
            <h2>Your Cart is Empty</h2>
            <p><Link to="/shop" style={{ color: '#015f63', fontWeight: 700 }}>Browse products</Link> to proceed with checkout.</p>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, alignItems: 'start' }}>
            <div className="ss-admin-card">
              <h3><Truck size={18} /> Shipping Information</h3>
              {error && <div className="ss-alert-error">{error}</div>}

              <div className="ss-field">
                <label>Full Name *</label>
                <input type="text" className="ss-input" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="ss-field">
                <label>Phone / WhatsApp Number *</label>
                <input type="tel" className="ss-input" required placeholder="03XX-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="ss-field">
                <label>Email (Optional)</label>
                <input type="email" className="ss-input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="ss-field">
                <label>City *</label>
                <select className="ss-input" value={city} onChange={(e) => setCity(e.target.value)}>
                  {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="ss-field">
                <label>Complete Street Address *</label>
                <textarea className="ss-input" rows={3} required value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="ss-field">
                <label>Payment Method</label>
                <select className="ss-input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                </select>
              </div>
            </div>

            <div className="ss-admin-card">
              <h3>Order Summary</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {cart.map((item) => (
                  <div key={`${item.productId}-${item.variantId}-${item.variantLabel}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                    <div>
                      <span>{item.name} × {item.quantity}</span>
                      {item.variantLabel && <div style={{ fontSize: 11.5, color: '#64748b' }}>{item.variantLabel}</div>}
                    </div>
                    <b>PKR {(item.price * item.quantity).toLocaleString()}</b>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  className="ss-input"
                  placeholder="Coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <button type="button" className="ss-btn-outline" onClick={handleApplyCoupon}>
                  <Tag size={14} /> Apply
                </button>
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal</span><b>Rs. {cartSubtotal.toLocaleString()}</b>
                </div>
                {discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                    <span>Discount ({appliedCoupon})</span><b>- Rs. {discountAmount.toLocaleString()}</b>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Shipping</span><b>{shippingFee === 0 ? 'FREE' : `Rs. ${shippingFee}`}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, color: '#015f63', borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                  <b>Total</b><b>Rs. {grandTotal.toLocaleString()}</b>
                </div>
              </div>

              <button type="submit" className="ss-btn-primary" style={{ width: '100%', marginTop: 18 }} disabled={submitting}>
                {submitting ? 'Placing Order...' : 'Place Order (Cash on Delivery)'}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
