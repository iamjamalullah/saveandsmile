import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Heart, Plus } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { resolveProductVariation } from '../utils/variations'

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist, setQuickViewProduct, setQuickAddProduct } = useStore()
  const [selectedColorId, setSelectedColorId] = useState(null)
  const [selectedDesignId, setSelectedDesignId] = useState(null)
  const [imgIdx, setImgIdx] = useState(0)

  if (!product) return null

  const resolved = resolveProductVariation(product, selectedColorId, selectedDesignId, null)
  const images = resolved.images
  const mainImg = images[imgIdx] || images[0] || '/images/logo.png'
  const hoverImg = images[1] || null

  const hasDiscount = resolved.compareAtPrice && resolved.compareAtPrice > resolved.price
  const discountPct = hasDiscount
    ? Math.round(((resolved.compareAtPrice - resolved.price) / resolved.compareAtPrice) * 100)
    : 0

  const isWishlisted = wishlist.includes(product.id)
  const colors = (product.colors || []).filter((c) => c.isActive !== false)
  const designs = (product.designs || []).filter((d) => d.isActive !== false)
  const sizes = resolved.availableSizes || []
  const hasVariations = colors.length > 0 || designs.length > 0 || sizes.length > 0

  const handleQuickAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (hasVariations) {
      setQuickAddProduct({ product, initialColorId: resolved.activeColor?.id || null, initialDesignId: resolved.activeDesign?.id || null })
    } else if (resolved.stock > 0) {
      addToCart(product, 1, { price: resolved.price, image: mainImg })
    }
  }

  return (
    <article className="ss-luxury-card">
      <div className="ss-luxury-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name} style={{ display: 'block', width: '100%', height: '100%' }}>
          <img src={mainImg} alt={product.name} className="ss-prod-img-main" loading="lazy" />
          {hoverImg && (
            <img src={hoverImg} alt={`${product.name} view`} className="ss-prod-img-hover" loading="lazy" />
          )}
        </Link>

        {/* Top-left stacked luxury badges */}
        <div className="ss-luxury-badges">
          {discountPct > 0 && <span className="ss-lux-badge is-sale">SALE · {discountPct}% OFF</span>}
          {product.isBestseller && <span className="ss-lux-badge is-dark">BESTSELLER</span>}
          {product.isExclusive && <span className="ss-lux-badge is-dark">EXCLUSIVE</span>}
          {product.isNew && !product.isBestseller && !product.isExclusive && <span className="ss-lux-badge is-dark">NEW</span>}
        </div>

        {/* Top-right Wishlist */}
        <button
          type="button"
          className={`ss-lux-wish-btn ${isWishlisted ? 'is-active' : ''}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Bottom-right Quick Add (+) & Quick View (Eye) */}
        <div className="ss-lux-float-actions">
          <button
            type="button"
            className="ss-lux-circle-btn"
            onClick={handleQuickAdd}
            aria-label="Quick Add"
            title="Quick Add"
          >
            <Plus size={17} />
          </button>
          <button
            type="button"
            className="ss-lux-circle-btn"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick View"
            title="Quick View"
          >
            <Eye size={16} />
          </button>
        </div>

        {/* Image pagination dots */}
        {images.length > 1 && (
          <div className="ss-lux-dots">
            {images.slice(0, 5).map((_, i) => (
              <button
                key={i}
                type="button"
                className={`ss-lux-dot ${imgIdx === i ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  setImgIdx(i)
                }}
                aria-label={`View image ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="ss-luxury-body">
        <Link to={`/product/${product.slug}`}>
          <h3 className="ss-lux-title">{product.name}</h3>
        </Link>

        <div className="ss-lux-subtitle">
          {[product.collectionNames?.[0], product.categoryNames?.[0]].filter(Boolean).join(' · ') || product.brand || 'SAVE & SMILE'}
        </div>

        <div className="ss-lux-price-row">
          <span className="ss-lux-price">PKR {Number(resolved.price).toLocaleString()}</span>
          {hasDiscount && (
            <span className="ss-lux-compare">PKR {Number(resolved.compareAtPrice).toLocaleString()}</span>
          )}
        </div>

        {/* Interactive Color Swatches */}
        {colors.length > 0 && (
          <div className="ss-lux-swatches" role="group" aria-label="Color options">
            {colors.map((c) => {
              const active = resolved.activeColor?.id === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  aria-label={`Color ${c.name}`}
                  className={`ss-lux-swatch ${active ? 'is-active' : ''}`}
                  style={{ backgroundColor: c.hexCode || '#000000' }}
                  onClick={() => {
                    setSelectedColorId(c.id)
                    setImgIdx(0)
                  }}
                />
              )
            })}
          </div>
        )}

        {/* Interactive Design Thumbnails */}
        {designs.length > 0 && (
          <div className="ss-lux-designs">
            {designs.slice(0, 4).map((d) => {
              const active = resolved.activeDesign?.id === d.id
              return (
                <button
                  key={d.id}
                  type="button"
                  title={d.name}
                  className={`ss-lux-design-chip ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedDesignId(d.id)
                    setImgIdx(0)
                  }}
                >
                  {d.thumbnailUrl ? (
                    <img src={d.thumbnailUrl} alt={d.name} />
                  ) : (
                    <span>{d.code || d.name}</span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Available Sizes */}
        {sizes.length > 0 && (
          <div className="ss-lux-sizes">
            {sizes.map((sz) => (
              <span key={sz.id} className={`ss-lux-size-tag ${!sz.inStock ? 'is-out' : ''}`}>
                {sz.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
