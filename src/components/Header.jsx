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
import { useSiteSettings } from '../context/SiteSettingsContext'
import '../styles/header.css'

export default function Header({
  cartCount = 0,
  wishlistCount = 0,
  categories = [],
}) {
  const location = useLocation()
  const { settings } = useSiteSettings()
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)
  const searchInputRef = useRef(null)

  const activeNavLinks = (settings.navLinks || []).filter((n) => n.enabled !== false)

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
    setSearchOpen(false)
  }

  return (
    <>
      {/* Top Announcement Marquee (Backend Controlled) */}
      {settings.announcementEnabled && (
        <div className="ss-topbar" role="region" aria-label="Store announcements">
          <div className="ss-marquee-track">
            {[0, 1, 2, 3].map((idx) => (
              <div className="ss-marquee-item" key={idx} aria-hidden={idx > 0}>
                <span className="ss-marquee-dot" />
                <span>{settings.announcementText}</span>
                {settings.announcementPhone && (
                  <a
                    href={settings.announcementLink || `https://wa.me/92${settings.announcementPhone.replace(/[^0-9]/g, '').replace(/^0/, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ss-marquee-phone"
                  >
                    {settings.announcementPhone}
                  </a>
                )}
                <span className="ss-marquee-sep">|</span>
              </div>
            ))}
          </div>
        </div>
      )}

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

            <Link to="/" className="ss-logo-pill" aria-label={`${settings.brandName} Home`}>
              <img
                src={settings.logoUrl || '/images/logo.png'}
                alt={settings.brandName || 'Save & Smile'}
                className="ss-logo-img"
              />
            </Link>
          </div>

          {/* Center: Desktop Navigation (Backend Controlled) */}
          <ul className="ss-nav-links">
            {activeNavLinks.map((item) => {
              const isActive = location.pathname === item.to
              if (item.hasDropdown) {
                return (
                  <li
                    key={item.to + item.label}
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
                            <Sparkles size={14} style={{ marginRight: 6, color: 'var(--ss-theme-accent)', verticalAlign: '-2px' }} />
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
                <li key={item.to + item.label} className="ss-nav-item">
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

          {/* Right: Action Icons (Backend Controlled) */}
          <div className="ss-actions">
            {settings.showSearch && (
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
            )}

            {settings.showPhone && (
              <a
                href={`tel:${(settings.announcementPhone || '0321-8273588').replace(/[^0-9+]/g, '')}`}
                className="ss-icon-btn ss-hide-xs"
                aria-label={`Call ${settings.brandName} support`}
                title={`Call ${settings.announcementPhone || '0321-8273588'}`}
              >
                <PhoneCall size={18} strokeWidth={2} />
              </a>
            )}

            {settings.showWishlist && (
              <Link
                to="/wishlist"
                className="ss-icon-btn ss-hide-xs"
                aria-label={`Wishlist (${wishlistCount} items)`}
                title="Wishlist"
              >
                <Heart size={18} strokeWidth={2} />
                {wishlistCount > 0 && <span className="ss-badge">{wishlistCount}</span>}
              </Link>
            )}

            {settings.showAccount && (
              <Link
                to="/account"
                className="ss-icon-btn ss-hide-xs"
                aria-label="My Account"
                title="Account"
              >
                <User size={18} strokeWidth={2} />
              </Link>
            )}

            {settings.showCart && (
              <Link
                to="/cart"
                className="ss-icon-btn is-cart"
                aria-label={`Shopping Cart (${cartCount} items)`}
                title="Cart"
              >
                <ShoppingCart size={18} strokeWidth={2} />
                <span className="ss-badge">{cartCount}</span>
              </Link>
            )}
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
              <div className="ss-logo-pill" style={{ padding: '4px 10px' }}>
                <img
                  src={settings.logoUrl || '/images/logo.png'}
                  alt={settings.brandName || 'Save & Smile'}
                  style={{ height: 34, width: 'auto', display: 'block' }}
                />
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
                {activeNavLinks.map((item) => {
                  const isActive = location.pathname === item.to
                  return (
                    <li key={item.to + item.label}>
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
                {settings.showWishlist && (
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
                )}
                {settings.showAccount && (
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
                )}
              </ul>
            </div>

            <div className="ss-drawer-footer">
              <span>Support:</span>
              <a
                href={settings.announcementLink || 'https://wa.me/923218273588'}
                target="_blank"
                rel="noreferrer"
                className="ss-marquee-phone"
              >
                {settings.announcementPhone || '0321-8273588'}
              </a>
            </div>
          </aside>
        </>
      )}
    </>
  )
}
