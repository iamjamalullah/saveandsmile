import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Layers, ArrowRight } from 'lucide-react'

const DEFAULT_CFG = {
  enabled: true,
  showNames: true,
  autoplay: true,
  showArrows: true,
  pauseOnHover: true,
  enableLinks: true,
  desktopSize: 138,
  mobileSize: 96,
  borderColor: '#0bb5a6',
  borderWidth: 2,
  gap: 24,
  autoplaySpeed: 42,
  bgColor: '#ffffff',
  fontSize: 14,
  visibleCount: 7,
}

export default function CategorySlider({ categories = [], config = DEFAULT_CFG, loading = false, isPreview = false }) {
  const cfg = { ...DEFAULT_CFG, ...(config || {}) }
  const trackRef = useRef(null)
  const offsetRef = useRef(0)
  const pausedRef = useRef(false)
  const dragRef = useRef({ active: false, startX: 0, startOffset: 0, moved: false })
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 640 : false))

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 640)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const circleSize = isMobile ? Number(cfg.mobileSize || 96) : Number(cfg.desktopSize || 138)
  const gap = isMobile ? Math.min(16, Number(cfg.gap || 24)) : Number(cfg.gap || 24)
  const itemStep = circleSize + gap

  // Repeat items enough times for seamless infinite loop
  const copies = useMemo(() => {
    if (!categories.length) return 0
    return Math.max(3, Math.ceil(14 / categories.length))
  }, [categories.length])

  const loopItems = useMemo(() => {
    if (!categories.length) return []
    const arr = []
    for (let c = 0; c < copies; c++) {
      for (let i = 0; i < categories.length; i++) {
        arr.push({ ...categories[i], _loopKey: `${c}-${categories[i].id || i}` })
      }
    }
    return arr
  }, [categories, copies])

  const singleSetWidth = categories.length * itemStep

  // 60fps Right-to-Left Infinite Animation Loop
  useEffect(() => {
    if (!categories.length || !singleSetWidth) return undefined
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let rafId = null
    let lastTs = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000)
      lastTs = now

      if (cfg.autoplay && !reducedMotion && !pausedRef.current && !dragRef.current.active) {
        const speed = Number(cfg.autoplaySpeed || 42)
        offsetRef.current = (offsetRef.current + speed * dt) % singleSetWidth
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`
        }
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [categories.length, singleSetWidth, cfg.autoplay, cfg.autoplaySpeed])

  if (!cfg.enabled && !isPreview) return null

  const nudge = (direction) => {
    if (!singleSetWidth) return
    let next = (offsetRef.current + direction * itemStep) % singleSetWidth
    if (next < 0) next += singleSetWidth
    offsetRef.current = next
    if (trackRef.current) {
      trackRef.current.style.transition = 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)'
      trackRef.current.style.transform = `translate3d(-${next}px, 0, 0)`
      window.setTimeout(() => {
        if (trackRef.current) trackRef.current.style.transition = ''
      }, 360)
    }
  }

  const onPointerDown = (e) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startOffset: offsetRef.current,
      moved: false,
    }
  }

  const onPointerMove = (e) => {
    if (!dragRef.current.active || !singleSetWidth) return
    const dx = e.clientX - dragRef.current.startX
    if (Math.abs(dx) > 6) dragRef.current.moved = true
    let next = (dragRef.current.startOffset - dx) % singleSetWidth
    if (next < 0) next += singleSetWidth
    offsetRef.current = next
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(-${next}px, 0, 0)`
    }
  }

  const onPointerUp = () => {
    dragRef.current.active = false
    window.setTimeout(() => {
      dragRef.current.moved = false
    }, 60)
  }

  return (
    <section
      className="ss-section ss-cat-slider-section"
      style={{ backgroundColor: cfg.bgColor || '#ffffff' }}
      aria-label="Shop by Categories"
    >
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

        {categories.length === 0 ? (
          <div className="ss-stage-card" style={{ padding: '32px 20px' }}>
            <h2>{loading ? 'Loading Categories...' : 'No Categories Added Yet'}</h2>
            <p>Add categories in Admin Console (`/admina` → Categories) and they will slide here automatically.</p>
          </div>
        ) : (
          <div
            className="ss-circ-slider-shell"
            onMouseEnter={() => {
              if (cfg.pauseOnHover) pausedRef.current = true
            }}
            onMouseLeave={() => {
              pausedRef.current = false
            }}
          >
            {cfg.showArrows && (
              <button
                type="button"
                className="ss-circ-arrow prev"
                onClick={() => nudge(-1)}
                aria-label="Previous categories"
              >
                <ChevronLeft size={18} />
              </button>
            )}

            <div
              className="ss-circ-viewport"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <div
                ref={trackRef}
                className="ss-circ-track"
                style={{ gap: `${gap}px` }}
              >
                {loopItems.map((cat) => {
                  const destUrl = cat.customUrl || `/category/${cat.slug}`
                  const inner = (
                    <>
                      <div
                        className="ss-circ-avatar"
                        style={{
                          width: `${circleSize}px`,
                          height: `${circleSize}px`,
                          border: `${Number(cfg.borderWidth ?? 2)}px solid ${cfg.borderColor || '#0bb5a6'}`,
                        }}
                      >
                        <img
                          src={cat.imageUrl || '/images/logo.png'}
                          alt={cat.name}
                          loading="lazy"
                          draggable={false}
                          style={{ objectPosition: cat.imagePosition || 'center center' }}
                        />
                      </div>
                      {cfg.showNames !== false && (
                        <span
                          className="ss-circ-name"
                          style={{ fontSize: `${Number(cfg.fontSize || 14)}px`, maxWidth: `${circleSize + 16}px` }}
                        >
                          {cat.name}
                        </span>
                      )}
                    </>
                  )

                  if (!cfg.enableLinks) {
                    return (
                      <div key={cat._loopKey} className="ss-circ-item">
                        {inner}
                      </div>
                    )
                  }

                  return (
                    <Link
                      key={cat._loopKey}
                      to={destUrl}
                      className="ss-circ-item"
                      draggable={false}
                      onClick={(e) => {
                        if (dragRef.current.moved) e.preventDefault()
                      }}
                    >
                      {inner}
                    </Link>
                  )
                })}
              </div>
            </div>

            {cfg.showArrows && (
              <button
                type="button"
                className="ss-circ-arrow next"
                onClick={() => nudge(1)}
                aria-label="Next categories"
              >
                <ChevronRight size={18} />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
