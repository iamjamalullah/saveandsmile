import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react'

const DEFAULT_CFG = {
  enabled: true,
  autoplay: true,
  autoplayDuration: 5200,
  transitionEffect: 'slide',
  transitionSpeed: 650,
  showArrows: true,
  showDots: true,
  showProgressBar: true,
}

export default function HeroSlider({
  slides = [],
  heroConfig = DEFAULT_CFG,
  loading = false,
  previewDevice = 'auto', // 'auto' | 'desktop' | 'tablet' | 'mobile'
  isPreview = false,
}) {
  const cfg = { ...DEFAULT_CFG, ...(heroConfig || {}) }
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const touchStartX = useRef(null)

  if (!cfg.enabled && !isPreview) {
    return null
  }

  if (loading && slides.length === 0 && !isPreview) {
    return (
      <section className="ss-hero-wrap" aria-label="Loading featured promotions">
        <div className="ss-hero ss-hero-skeleton" />
      </section>
    )
  }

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
          config: {
            showLabel: true,
            showHeading: true,
            showSubtitle: true,
            showDescription: false,
            showPrimaryCta: true,
            showSecondaryCta: true,
            primaryCtaStyle: 'filled',
            secondaryCtaStyle: 'glass',
            textColor: '#ffffff',
            primaryBtnBg: '#7ba62d',
            primaryBtnColor: '#ffffff',
            secondaryBtnColor: '#ffffff',
            desktopAlign: 'left',
            desktopVPos: 'center',
            mobileLayout: 'overlay',
          },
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
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const activeDuration = Number(displaySlides[index]?.durationMs || cfg.autoplayDuration || 5200)

  useEffect(() => {
    if (!cfg.autoplay || paused || hidden || count < 2) return undefined
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), activeDuration)
    return () => window.clearInterval(timer)
  }, [cfg.autoplay, paused, hidden, count, index, activeDuration])

  const buildOverlay = (type, opacity) => {
    const op = Number(opacity ?? 0.45)
    if (type === 'none') return null
    if (type === 'dark') return `rgba(2, 20, 22, ${op})`
    if (type === 'light') return `rgba(255, 255, 255, ${op})`
    return `linear-gradient(90deg, rgba(1, 35, 38, ${Math.min(0.95, op + 0.35)}) 0%, rgba(1, 58, 62, ${op}) 55%, rgba(1, 58, 62, ${Math.max(0.05, op - 0.3)}) 100%)`
  }

  const getBtnStyle = (styleType, bg, color) => {
    const base = { color: color || '#ffffff' }
    if (styleType === 'outline') {
      return {
        ...base,
        background: 'transparent',
        border: `2px solid ${color || '#ffffff'}`,
        boxShadow: 'none',
      }
    }
    if (styleType === 'glass') {
      return {
        ...base,
        background: 'rgba(255, 255, 255, 0.16)',
        border: '1px solid rgba(255, 255, 255, 0.36)',
        backdropFilter: 'blur(8px)',
        boxShadow: 'none',
      }
    }
    if (styleType === 'pill') {
      return {
        ...base,
        background: bg || '#7ba62d',
        borderRadius: '999px',
      }
    }
    return {
      ...base,
      background: bg || '#7ba62d',
    }
  }

  const transitionMode = cfg.transitionEffect || 'slide'
  const speedMs = Number(cfg.transitionSpeed || 650)

  return (
    <section
      className={isPreview ? '' : 'ss-hero-wrap'}
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className={`ss-hero ss-hero-mode-${transitionMode} ${previewDevice === 'mobile' ? 'is-mobile-preview' : ''}`}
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
          style={
            transitionMode === 'slide'
              ? {
                  width: '100%',
                  transform: `translate3d(-${index * 100}%, 0, 0)`,
                  transition: `transform ${speedMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                }
              : { display: 'grid', width: '100%' }
          }
        >
          {displaySlides.map((s, idx) => {
            const isActive = idx === index
            const sc = s.config || {}
            const showLabel = sc.showLabel !== false && Boolean(s.label)
            const showHeading = sc.showHeading !== false && Boolean(s.title)
            const showSubtitle = sc.showSubtitle !== false && Boolean(s.subtitle)
            const showDesc = sc.showDescription !== false && Boolean(s.description || sc.description)
            const showPrimary = sc.showPrimaryCta !== false && Boolean(s.primaryCtaText)
            const showSecondary = sc.showSecondaryCta !== false && Boolean(s.secondaryCtaText)

            const align = previewDevice === 'mobile' ? (sc.mobileAlign || 'center') : (sc.desktopAlign || 'left')
            const vPos = sc.desktopVPos || 'center'
            const isMobileBelow = previewDevice === 'mobile' && sc.mobileLayout === 'below'
            const overlayBg = buildOverlay(s.overlayType, s.overlayOpacity)
            const animClass = `ss-anim-${s.animationStyle || 'fade-up'}`

            const imgSrc =
              previewDevice === 'mobile'
                ? s.mobileImage || s.desktopImage
                : previewDevice === 'tablet'
                ? s.tabletImage || s.desktopImage
                : s.desktopImage

            const justifyV = vPos === 'top' ? 'flex-start' : vPos === 'bottom' ? 'flex-end' : 'center'

            const contentBlock = (
              <div
                className={`ss-hero-content ${animClass} ${isMobileBelow ? 'is-mobile-below' : ''}`}
                style={{
                  textAlign: align,
                  marginLeft: align === 'center' ? 'auto' : align === 'right' ? 'auto' : undefined,
                  marginRight: align === 'center' ? 'auto' : align === 'right' ? 0 : undefined,
                  color: isMobileBelow ? '#0f172a' : (sc.textColor || '#ffffff'),
                }}
              >
                {showLabel && (
                  <div className="ss-hero-label" style={isMobileBelow ? { background: 'rgba(1,95,99,0.1)', color: '#015f63', borderColor: 'rgba(1,95,99,0.2)' } : undefined}>
                    <Sparkles size={13} />
                    <span>{s.label}</span>
                  </div>
                )}

                {showHeading && (
                  <h1 className="ss-hero-title" style={{ color: isMobileBelow ? '#015f63' : (sc.textColor || '#ffffff') }}>
                    {s.title}
                  </h1>
                )}

                {showSubtitle && (
                  <p className="ss-hero-sub" style={{ color: isMobileBelow ? '#475569' : (sc.textColor || 'rgba(241,245,249,0.92)') }}>
                    {s.subtitle}
                  </p>
                )}

                {showDesc && (
                  <p className="ss-hero-desc" style={{ color: isMobileBelow ? '#64748b' : 'rgba(226,232,240,0.88)' }}>
                    {s.description || sc.description}
                  </p>
                )}

                {(showPrimary || showSecondary) && (
                  <div
                    className="ss-hero-ctas"
                    style={{
                      justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    {showPrimary && (
                      <Link
                        to={s.primaryCtaUrl || '/shop'}
                        className="ss-btn-hero-primary"
                        style={getBtnStyle(sc.primaryCtaStyle || 'filled', sc.primaryBtnBg, sc.primaryBtnColor)}
                      >
                        <span>{s.primaryCtaText}</span>
                        <ArrowRight size={16} />
                      </Link>
                    )}
                    {showSecondary && (
                      <Link
                        to={s.secondaryCtaUrl || '/categories'}
                        className="ss-btn-hero-secondary"
                        style={getBtnStyle(sc.secondaryCtaStyle || 'glass', sc.primaryBtnBg, sc.secondaryBtnColor)}
                      >
                        <span>{s.secondaryCtaText}</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )

            return (
              <div
                key={s.id || idx}
                className={`ss-hero-slide ${isActive ? 'is-active' : ''} ${sc.mobileLayout === 'below' ? 'has-mobile-below' : ''}`}
                aria-hidden={!isActive}
                style={{
                  alignItems: justifyV,
                  ...(transitionMode !== 'slide'
                    ? {
                        gridArea: '1 / 1',
                        opacity: isActive ? 1 : 0,
                        zIndex: isActive ? 2 : 1,
                        pointerEvents: isActive ? 'auto' : 'none',
                        transition: `opacity ${speedMs}ms ease, transform ${speedMs}ms ease`,
                        transform: transitionMode === 'zoom' ? (isActive ? 'scale(1)' : 'scale(1.04)') : undefined,
                      }
                    : {}),
                }}
              >
                {imgSrc && (
                  <div className={`ss-hero-media ${isMobileBelow ? 'is-mobile-below' : ''}`}>
                    {previewDevice === 'auto' ? (
                      <picture>
                        {s.mobileImage && <source media="(max-width: 640px)" srcSet={s.mobileImage} />}
                        {s.tabletImage && <source media="(max-width: 1024px)" srcSet={s.tabletImage} />}
                        <img
                          src={s.desktopImage || s.mobileImage}
                          alt={s.title || 'Save & Smile Promotion'}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          style={{ objectPosition: sc.desktopImgPos || 'center center' }}
                        />
                      </picture>
                    ) : (
                      <img
                        src={imgSrc}
                        alt={s.title || 'Preview'}
                        style={{
                          objectPosition: previewDevice === 'mobile' ? (sc.mobileImgPos || 'center center') : (sc.desktopImgPos || 'center center'),
                        }}
                      />
                    )}
                    {overlayBg && !isMobileBelow && <div className="ss-hero-overlay" style={{ background: overlayBg }} />}
                  </div>
                )}

                {contentBlock}
              </div>
            )
          })}
        </div>

        {/* Navigation Arrows */}
        {cfg.showArrows && count > 1 && (
          <>
            <button type="button" className="ss-hero-arrow prev" onClick={() => go(index - 1)} aria-label="Previous slide">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="ss-hero-arrow next" onClick={() => go(index + 1)} aria-label="Next slide">
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Pagination Dots */}
        {cfg.showDots && count > 1 && (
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
        )}

        {/* Animated Progress Bar */}
        {cfg.showProgressBar && cfg.autoplay && count > 1 && (
          <div className="ss-hero-progress-track" aria-hidden="true">
            <div
              key={`${index}-${activeDuration}`}
              className={`ss-hero-progress-bar ${paused ? 'is-paused' : ''}`}
              style={{ animationDuration: `${activeDuration}ms` }}
            />
          </div>
        )}
      </div>
    </section>
  )
}
