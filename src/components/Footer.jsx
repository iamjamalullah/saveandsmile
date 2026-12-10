import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Send, MapPin, Phone, Mail } from 'lucide-react'
import { useSiteSettings } from '../context/SiteSettingsContext'

export default function Footer() {
  const { settings } = useSiteSettings()
  const footer = settings.footer || {}
  const [email, setEmail] = useState('')
  const [subMsg, setSubMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubscribe = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitting(true)
    setSubMsg('')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Subscription failed')
      setSubMsg('Thank you! You are subscribed for exclusive offers.')
      setEmail('')
    } catch (err) {
      setSubMsg(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {/* Newsletter Band */}
      <section className="ss-newsletter-band">
        <div className="ss-container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '1.5rem', fontWeight: 800 }}>
              Get Flash Deals &amp; New Gadget Alerts
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: 14 }}>
              Subscribe to receive exclusive coupons, wholesale arrivals, and seasonal discounts.
            </p>
          </div>

          <form onSubmit={handleSubscribe} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, flex: '1 1 320px', maxWidth: 460 }}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address..."
              style={{
                flex: 1,
                minWidth: 200,
                padding: '12px 16px',
                borderRadius: 12,
                border: 'none',
                outline: 'none',
                fontSize: 14,
              }}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '12px 22px',
                borderRadius: 12,
                border: 'none',
                background: '#7ba62d',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Send size={15} />
              <span>{submitting ? 'Joining...' : 'Subscribe'}</span>
            </button>
            {subMsg && <div style={{ width: '100%', fontSize: 13, color: '#ecfccb', fontWeight: 600 }}>{subMsg}</div>}
          </form>
        </div>
      </section>

      {/* Main Footer */}
      <footer className="ss-footer">
        <div className="ss-container">
          <div className="ss-footer-grid">
            <div>
              <div style={{ display: 'inline-block', background: '#ffffff', padding: '6px 12px', borderRadius: 12, marginBottom: 14 }}>
                <img src={settings.logoUrl || '/images/logo.png'} alt={settings.brandName} style={{ height: 42, display: 'block' }} />
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 14px', color: '#94a3b8' }}>
                {footer.aboutText || 'Save & Smile is your trusted smart gadgets & lifestyle store across Pakistan.'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={15} color="#0bb5a6" /> {footer.address || 'Lahore, Pakistan'}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Phone size={15} color="#0bb5a6" /> {footer.phone || '0321-8273588'}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Mail size={15} color="#0bb5a6" /> {footer.email || 'support@saveandsmile.pk'}
                </span>
              </div>
            </div>

            <div>
              <h4>Quick Shop</h4>
              <ul>
                <li><Link to="/shop">All Products</Link></li>
                <li><Link to="/categories">Product Categories</Link></li>
                <li><Link to="/wholesale">Wholesale &amp; Bulk Buying</Link></li>
                <li><Link to="/reviews">Customer Reviews</Link></li>
                <li><Link to="/track-order">Track Your Order</Link></li>
              </ul>
            </div>

            <div>
              <h4>Customer Policies</h4>
              <ul>
                <li><Link to="/page/about-us">About Us</Link></li>
                <li><Link to="/page/shipping-policy">Shipping Policy</Link></li>
                <li><Link to="/page/return-policy">Return &amp; Refund Policy</Link></li>
                <li><Link to="/page/privacy-policy">Privacy Policy</Link></li>
                <li><Link to="/page/terms-conditions">Terms &amp; Conditions</Link></li>
              </ul>
            </div>

            <div>
              <h4>Account &amp; Support</h4>
              <ul>
                <li><Link to="/account">My Account &amp; Orders</Link></li>
                <li><Link to="/wishlist">Saved Wishlist</Link></li>
                <li><Link to="/cart">Shopping Cart</Link></li>
                <li><Link to="/contact">Contact Us</Link></li>
              </ul>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 18, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, fontSize: 12.5, color: '#64748b' }}>
            <span>{footer.copyright || '© 2026 Save & Smile. All rights reserved.'}</span>
            <span>Nationwide Cash on Delivery · 256-Bit Encrypted Checkout</span>
          </div>
        </div>
      </footer>
    </>
  )
}
