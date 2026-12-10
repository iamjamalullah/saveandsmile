import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Truck,
  ShieldCheck,
  RefreshCw,
  MessageCircle,
  Flame,
  TrendingUp,
  Award,
  Sparkles,
  ArrowRight,
  Star,
  Layers,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import HeroSlider from '../components/HeroSlider'
import ProductCard from '../components/ProductCard'

function ProductSection({ eyebrow, title, subtitle, products = [], viewAllTo = '/shop', alt = false }) {
  if (!products.length) return null
  return (
    <section className={alt ? 'ss-section-alt' : 'ss-section'}>
      <div className="ss-container">
        <div className="ss-section-head">
          <div>
            {eyebrow && <div className="ss-section-eyebrow">{eyebrow}</div>}
            <h2 className="ss-section-title">{title}</h2>
            {subtitle && <p className="ss-section-sub">{subtitle}</p>}
          </div>
          <Link to={viewAllTo} className="ss-view-all-btn">
            <span>View All</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="ss-prod-grid">
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default function HomePage() {
  const { heroSlides, heroConfig, categories, products, reviews, loading } = useStore()
  const [countdown, setCountdown] = useState({ h: '08', m: '45', s: '30' })

  useEffect(() => {
    const end = Date.now() + 8 * 3600 * 1000 + 45 * 60 * 1000
    const timer = window.setInterval(() => {
      const diff = Math.max(0, end - Date.now())
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0')
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0')
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
      setCountdown({ h, m, s })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const flashProducts = products.filter((p) => p.isFlashSale)
  const trendingProducts = products.filter((p) => p.isTrending)
  const bestSellers = products.filter((p) => p.isBestseller)
  const newArrivals = products.filter((p) => p.isNew)
  const featuredProducts = products.filter((p) => p.isFeatured)
  const fallbackProducts = products.slice(0, 8)

  return (
    <main>
      {/* 1. Animated Responsive Hero Slider */}
      <HeroSlider slides={heroSlides} heroConfig={heroConfig} loading={loading} />

      {/* 2. Trust Indicators Strip */}
      <section className="ss-trust-strip" aria-label="Store guarantees">
        <div className="ss-trust-grid">
          <div className="ss-trust-card">
            <div className="ss-trust-icon"><Truck size={22} /></div>
            <div>
              <div className="ss-trust-title">Free Nationwide Delivery</div>
              <div className="ss-trust-sub">On all orders above Rs. 3,000</div>
            </div>
          </div>
          <div className="ss-trust-card">
            <div className="ss-trust-icon"><ShieldCheck size={22} /></div>
            <div>
              <div className="ss-trust-title">Cash on Delivery</div>
              <div className="ss-trust-sub">Pay safely when parcel arrives</div>
            </div>
          </div>
          <div className="ss-trust-card">
            <div className="ss-trust-icon"><RefreshCw size={22} /></div>
            <div>
              <div className="ss-trust-title">7-Day Easy Replacement</div>
              <div className="ss-trust-sub">Quality checked before dispatch</div>
            </div>
          </div>
          <div className="ss-trust-card">
            <div className="ss-trust-icon"><MessageCircle size={22} /></div>
            <div>
              <div className="ss-trust-title">24/7 WhatsApp Support</div>
              <div className="ss-trust-sub">Direct help at 0321-8273588</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Shop By Categories */}
      <section className="ss-section">
        <div className="ss-container">
          <div className="ss-section-head">
            <div>
              <div className="ss-section-eyebrow">
                <Layers size={14} /> Browse Collections
              </div>
              <h2 className="ss-section-title">Shop by Categories</h2>
              <p className="ss-section-sub">Explore smart electronics, home organizers, and everyday lifestyle essentials.</p>
            </div>
            <Link to="/categories" className="ss-view-all-btn">
              <span>All Categories</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {categories.length > 0 ? (
            <div className="ss-cat-grid">
              {categories.map((cat) => (
                <Link key={cat.id} to={`/category/${cat.slug}`} className="ss-cat-card">
                  <div className="ss-cat-img-wrap">
                    <img src={cat.imageUrl || '/images/logo.png'} alt={cat.name} loading="lazy" />
                  </div>
                  <div className="ss-cat-name">{cat.name}</div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="ss-stage-card" style={{ padding: '36px 20px' }}>
              <h2>{loading ? 'Loading Categories...' : 'No Categories Added Yet'}</h2>
              <p>Add product categories in the Admin Panel (`/admina`) and they will appear here automatically.</p>
            </div>
          )}
        </div>
      </section>

      {/* 4. Flash Sale / Limited-Time Deals */}
      {flashProducts.length > 0 && (
        <section className="ss-section-alt">
          <div className="ss-container">
            <div className="ss-flash-banner">
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#bef264', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  <Flame size={15} /> Limited-Time Flash Deals
                </div>
                <h2 style={{ margin: '4px 0 4px', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '1.6rem', fontWeight: 800 }}>
                  Flash Sale — Grab Before Stock Ends
                </h2>
                <p style={{ margin: 0, opacity: 0.88, fontSize: 13.5 }}>Special discounted bundles available for a limited time.</p>
              </div>
              <div className="ss-countdown" aria-label="Flash sale countdown">
                <div className="ss-cd-box"><span className="ss-cd-num">{countdown.h}</span><span className="ss-cd-lbl">Hours</span></div>
                <div className="ss-cd-box"><span className="ss-cd-num">{countdown.m}</span><span className="ss-cd-lbl">Mins</span></div>
                <div className="ss-cd-box"><span className="ss-cd-num">{countdown.s}</span><span className="ss-cd-lbl">Secs</span></div>
              </div>
            </div>
            <div className="ss-prod-grid">
              {flashProducts.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Dynamic Product Collections */}
      <ProductSection
        eyebrow={<><Sparkles size={14} /> Fresh Stock</>}
        title="New Arrivals"
        subtitle="Just landed smart gadgets and trending lifestyle picks."
        products={newArrivals.length ? newArrivals : fallbackProducts}
        viewAllTo="/shop?sort=newest"
      />

      <ProductSection
        eyebrow={<><TrendingUp size={14} /> Most Demanded</>}
        title="Trending Now"
        subtitle="Top-rated essentials loved by customers across Pakistan."
        products={trendingProducts}
        viewAllTo="/shop?sort=rating"
        alt
      />

      <ProductSection
        eyebrow={<><Award size={14} /> Top Picks</>}
        title="Best Sellers"
        subtitle="Our highest-selling items with verified customer satisfaction."
        products={bestSellers}
        viewAllTo="/shop?sort=bestselling"
      />

      <ProductSection
        eyebrow="Handpicked For You"
        title="Featured Collections"
        subtitle="Curated everyday upgrades with unbeatable value."
        products={featuredProducts}
        viewAllTo="/shop"
        alt
      />

      {/* Empty Storefront Prompt if 0 products */}
      {!loading && products.length === 0 && (
        <section className="ss-section-alt">
          <div className="ss-container">
            <div className="ss-stage-card">
              <h2>Your Storefront Catalog is Ready</h2>
              <p>Add your first products from <Link to="/admina" style={{ color: '#015f63', fontWeight: 700, textDecoration: 'underline' }}>Admin Console (/admina)</Link> and they will appear here live.</p>
            </div>
          </div>
        </section>
      )}

      {/* 6. Promotional Wholesale & Brand Banner */}
      <section className="ss-section">
        <div className="ss-container">
          <div
            style={{
              background: 'linear-gradient(135deg, #01464a 0%, #015f63 55%, #0bb5a6 100%)',
              borderRadius: 22,
              padding: '40px 36px',
              color: '#ffffff',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
              boxShadow: '0 20px 42px -14px rgba(1, 70, 74, 0.34)',
            }}
          >
            <div style={{ maxWidth: 620 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#bef264', marginBottom: 8 }}>
                Wholesale &amp; Bulk Buying
              </div>
              <h2 style={{ margin: '0 0 10px', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 800 }}>
                Shop • Save • Smile — Retail &amp; Wholesale Nationwide
              </h2>
              <p style={{ margin: 0, opacity: 0.9, lineHeight: 1.6, fontSize: 14.5 }}>
                Looking for bulk quantities for your shop, corporate gifting, or reselling business? Get direct wholesale rates with fast Pakistan-wide dispatch.
              </p>
            </div>
            <Link to="/wholesale" className="ss-btn-hero-primary">
              <span>Explore Wholesale</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Customer Testimonials */}
      {reviews.length > 0 && (
        <section className="ss-section-alt">
          <div className="ss-container">
            <div className="ss-section-head">
              <div>
                <div className="ss-section-eyebrow">Verified Buyers</div>
                <h2 className="ss-section-title">What Our Customers Say</h2>
              </div>
              <Link to="/reviews" className="ss-view-all-btn">
                <span>All Reviews</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
              {reviews.slice(0, 4).map((r) => (
                <div key={r.id} className="ss-admin-card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', gap: 3, marginBottom: 10 }}>
                    {Array.from({ length: r.rating || 5 }).map((_, i) => (
                      <Star key={i} size={15} fill="#f59e0b" color="#f59e0b" />
                    ))}
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: 14, color: '#334155', lineHeight: 1.55 }}>"{r.comment}"</p>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#015f63' }}>— {r.customerName}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
