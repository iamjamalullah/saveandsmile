import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react'

export default function HeroSlider({ slides = [] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef(null)

  const displaySlides = slides.length > 0
    ? slides
    : [
        {
          id: 'welcome-default',
          label: 'SAVE & SMILE · NEW COLLECTION',
          title: 'Smart Gadgets & Everyday Lifestyle Essentials',
          subtitle: 'Discover innovative home organizers, wireless audio, and smart accessories with Cash on Delivery across Pakistan.',
          primaryCtaText: 'Shop All Products',
          primaryCtaUrl: '/shop',
          secondaryCtaText: 'Explore Categories',
          secondaryCtaUrl: '/categories',
          desktopImage: '',
          durationMs: 5500,
        },
      ]

  const count = displaySlides.length

  const go = useCallback(
    (next) => {
      if (count < 2) return
      setIndex((next + count) % count)
    },
    [count]
  )

  useEffect(() => {
    if (index >= count) setIndex(0)
  }, [count, index])

  useEffect(() => {
    if (paused || count < 2) return undefined
    const ms = displaySlides[index]?.durationMs || 5200
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), ms)
    return () => window.clearInterval(timer)
  }, [paused, count, index, displaySlides])

  return (
    <section
      className="ss-hero-wrap"
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="ss-hero"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return
          const dx = e.changedTouches[0].clientX - touchStartX.current
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1))
          touchStartX.current = null
        }}
      >
        <div
          className="ss-hero-track"
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {displaySlides.map((s, idx) => {
            const isActive = idx === index
            return (
              <div
                key={s.id || idx}
                className={`ss-hero-slide ${isActive ? 'is-active' : ''}`}
                aria-hidden={!isActive}
              >
                {s.desktopImage && (
                  <div className="ss-hero-media">
                    <picture>
                      {s.mobileImage && (
                        <source media="(max-width: 640px)" srcSet={s.mobileImage} />
                      )}
                      {s.tabletImage && (
                        <source media="(max-width: 1024px)" srcSet={s.tabletImage} />
                      )}
                      <img
                        src={s.desktopImage}
                        alt={s.title || 'Save & Smile Promotion'}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                      />
                    </picture>
                    <div
                      className="ss-hero-overlay"
                      style={{
                        opacity: s.overlayOpacity ?? 0.85,
                      }}
                    />
                  </div>
                )}

                <div className="ss-hero-content">
                  {s.label && (
                    <div className="ss-hero-label">
                      <Sparkles size={13} />
                      <span>{s.label}</span>
                    </div>
                  )}
                  {s.title && <h1 className="ss-hero-title">{s.title}</h1>}
                  {s.subtitle && <p className="ss-hero-sub">{s.subtitle}</p>}

                  {(s.primaryCtaText || s.secondaryCtaText) && (
                    <div className="ss-hero-ctas">
                      {s.primaryCtaText && (
                        <Link to={s.primaryCtaUrl || '/shop'} className="ss-btn-hero-primary">
                          <span>{s.primaryCtaText}</span>
                          <ArrowRight size={16} />
                        </Link>
                      )}
                      {s.secondaryCtaText && (
                        <Link to={s.secondaryCtaUrl || '/categories'} className="ss-btn-hero-secondary">
                          <span>{s.secondaryCtaText}</span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              className="ss-hero-arrow prev"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="ss-hero-arrow next"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
            >
              <ChevronRight size={20} />
            </button>
            <div className="ss-hero-dots" role="tablist" aria-label="Slide pagination">
              {displaySlides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  className={`ss-hero-dot ${idx === index ? 'is-active' : ''}`}
                  onClick={() => setIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
