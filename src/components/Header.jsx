import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutGrid,
  ChevronDown,
  Search,
  PhoneCall,
  Heart,
  User,
  ShoppingCart,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import '../styles/header.css'

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'All Products', to: '/shop' },
  { label: 'Product Categories', to: '/categories', hasDropdown: true },
  { label: 'Wholesale & Bulk Buying', to: '/wholesale' },
  { label: 'Reviews', to: '/reviews' },
  { label: 'Contact Us', to: '/contact' },
]

const ANNOUNCEMENT_TEXT = 'Join Our Community Group Today — Send Your Name, City & Area to'
const WHATSAPP_NUMBER = '0321-8273588'
const WHATSAPP_HREF = 'https://wa.me/923218273588'

export default function Header({
  cartCount = 0,
  wishlistCount = 0,
  categories = [],
}) {
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setDrawerOpen(false)
    setCatDropdownOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false)
        setCatDropdownOpen(false)
        setSearchOpen(false)
      }
    }
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCatDropdownOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [])

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [searchOpen])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    // Hook into search route when catalog page is added
    setSearchOpen(false)
  }

  return (
    <>
      {/* Top Announcement Marquee */}
      <div className="ss-topbar" role="region" aria-label="Store announcements">
        <div className="ss-marquee-track">
          {[0, 1, 2, 3].map((idx) => (
            <div className="ss-marquee-item" key={idx} aria-hidden={idx > 0}>
              <span className="ss-marquee-dot" />
              <span>{ANNOUNCEMENT_TEXT}</span>
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noreferrer"
                className="ss-marquee-phone"
              >
                {WHATSAPP_NUMBER}
              </a>
              <span className="ss-marquee-sep">|</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Floating Navbar */}
      <header className={`ss-header-sticky ${scrolled ? 'is-scrolled' : ''}`}>
        <nav className="ss-navbar-shell" aria-label="Main navigation">
          {/* Left: Category Menu Button + Brand Logo */}
          <div className="ss-brand-group">
            <button
              type="button"
              className="ss-grid-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation and categories menu"
              aria-expanded={drawerOpen}
            >
              <LayoutGrid size={20} strokeWidth={2} />
            </button>

            <Link to="/" className="ss-logo-link" aria-label="Save & Smile Home">
              <div className="ss-logo-emblem">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 28 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M4.5 6.5H7.2L9.4 16.8C9.6 17.8 10.5 18.5 11.5 18.5H20.4C21.4 18.5 22.3 17.8 22.6 16.9L24.2 10.5H8.2"
                    stroke="#FFFFFF"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12.5 13.5C13.7 14.9 16.1 14.9 17.3 13.5"
                    stroke="#34D399"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <circle cx="11.5" cy="22.3" r="1.6" fill="#FFFFFF" />
                  <circle cx="20.2" cy="22.3" r="1.6" fill="#34D399" />
                </svg>
              </div>
              <div className="ss-logo-text">
                <span className="ss-logo-title">
                  SAVE <span className="ss-logo-amp">&amp;</span> SMILE
                </span>
                <span className="ss-logo-sub">Smart Gadgets &amp; Lifestyle</span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Navigation */}
          <ul className="ss-nav-links">
            {NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.to
              if (item.hasDropdown) {
                return (
                  <li
                    key={item.to}
                    ref={dropdownRef}
                    className={`ss-nav-item ${catDropdownOpen ? 'is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className={`ss-nav-link ${isActive ? 'is-active' : ''}`}
                      onClick={() => setCatDropdownOpen((v) => !v)}
                      aria-expanded={catDropdownOpen}
                    >
                      <span>{item.label}</span>
                      <ChevronDown size={15} className="ss-chevron" />
                    </button>

                    {catDropdownOpen && (
                      <div className="ss-dropdown-panel" role="menu">
                        <div className="ss-dropdown-header">
                          <span className="ss-dropdown-title">
                            <Sparkles size={14} style={{ marginRight: 6, color: '#059669', verticalAlign: '-2px' }} />
                            Product Categories
                          </span>
                          <Link
                            to="/categories"
                            className="ss-dropdown-all"
                            onClick={() => setCatDropdownOpen(false)}
                          >
                            View All →
                          </Link>
                        </div>

                        {categories.length > 0 ? (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            {categories.map((cat) => (
                              <Link
                                key={cat.slug || cat.id}
                                to={`/category/${cat.slug}`}
                                className="ss-drawer-link"
                                style={{ padding: '10px 12px', fontSize: 13 }}
                                onClick={() => setCatDropdownOpen(false)}
                              >
                                <span>{cat.name}</span>
                                <ArrowRight size={14} />
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <div className="ss-dropdown-empty">
                            Categories will appear here once added from the Admin Panel.
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                )
              }

              return (
                <li key={item.to} className="ss-nav-item">
                  <Link
                    to={item.to}
                    className={`ss-nav-link ${isActive ? 'is-active' : ''}`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>

          {/* Right: Action Icons */}
          <div className="ss-actions">
            <button
              type="button"
              className="ss-icon-btn"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              aria-expanded={searchOpen}
              title="Search"
            >
              <Search size={18} strokeWidth={2} />
            </button>

            <a
              href={`tel:+923218273588`}
              className="ss-icon-btn ss-hide-xs"
              aria-label="Call Save & Smile support"
              title="Call 0321-8273588"
            >
              <PhoneCall size={18} strokeWidth={2} />
            </a>

            <Link
              to="/wishlist"
              className="ss-icon-btn ss-hide-xs"
              aria-label={`Wishlist (${wishlistCount} items)`}
              title="Wishlist"
            >
              <Heart size={18} strokeWidth={2} />
              {wishlistCount > 0 && <span className="ss-badge">{wishlistCount}</span>}
            </Link>

            <Link
              to="/account"
              className="ss-icon-btn ss-hide-xs"
              aria-label="My Account"
              title="Account"
            >
              <User size={18} strokeWidth={2} />
            </Link>

            <Link
              to="/cart"
              className="ss-icon-btn is-cart"
              aria-label={`Shopping Cart (${cartCount} items)`}
              title="Cart"
            >
              <ShoppingCart size={18} strokeWidth={2} />
              <span className="ss-badge">{cartCount}</span>
            </Link>
          </div>
        </nav>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="ss-search-bar-wrap">
            <form className="ss-search-form" onSubmit={handleSearchSubmit}>
              <Search size={18} color="#64748b" />
              <input
                ref={searchInputRef}
                type="search"
                className="ss-search-input"
                placeholder="Search smart gadgets, home organizers, electronics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products input"
              />
              <button type="submit" className="ss-search-submit">
                Search
              </button>
              <button
                type="button"
                className="ss-search-close"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X size={17} />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Slide-out Mobile & Categories Drawer */}
      {drawerOpen && (
        <>
          <div
            className="ss-drawer-backdrop"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="ss-drawer" aria-label="Navigation menu">
            <div className="ss-drawer-head">
              <div className="ss-logo-text">
                <span className="ss-logo-title">
                  SAVE <span className="ss-logo-amp">&amp;</span> SMILE
                </span>
                <span className="ss-logo-sub">Menu &amp; Categories</span>
              </div>
              <button
                type="button"
                className="ss-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="ss-drawer-body">
              <ul className="ss-drawer-nav">
                {NAV_ITEMS.map((item) => {
                  const isActive = location.pathname === item.to
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`ss-drawer-link ${isActive ? 'is-active' : ''}`}
                        onClick={() => setDrawerOpen(false)}
                      >
                        <span>{item.label}</span>
                        <ArrowRight size={16} />
                      </Link>
                    </li>
                  )
                })}
                <li>
                  <Link
                    to="/wishlist"
                    className="ss-drawer-link"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span>Wishlist ({wishlistCount})</span>
                    <Heart size={16} />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account"
                    className="ss-drawer-link"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span>My Account</span>
                    <User size={16} />
                  </Link>
                </li>
              </ul>
            </div>

            <div className="ss-drawer-footer">
              <span>Support:</span>
              <a href={WHATSAPP_HREF} target="_blank" rel="noreferrer" className="ss-marquee-phone">
                {WHATSAPP_NUMBER}
              </a>
            </div>
          </aside>
        </>
      )}
    </>
  )
}
