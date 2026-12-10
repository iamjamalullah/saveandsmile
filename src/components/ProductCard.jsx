import { Link } from 'react-router-dom'
import { Eye, Heart, ShoppingCart, Star } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist, setQuickViewProduct } = useStore()
  if (!product) return null

  const mainImg = product.images?.[0] || '/images/logo.png'
  const hoverImg = product.images?.[1] || null
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0
  const isWishlisted = wishlist.includes(product.id)
  const outOfStock = product.stock <= 0

  return (
    <article className="ss-prod-card">
      <div className="ss-prod-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={mainImg}
            alt={product.name}
            className="ss-prod-img-main"
            loading="lazy"
          />
          {hoverImg && (
            <img
              src={hoverImg}
              alt={`${product.name} alternate view`}
              className="ss-prod-img-hover"
              loading="lazy"
            />
          )}
        </Link>

        <div className="ss-prod-badges">
          {discountPct > 0 && <span className="ss-pill-badge ss-pill-discount">-{discountPct}%</span>}
          {product.isFlashSale && <span className="ss-pill-badge ss-pill-flash">Flash Deal</span>}
          {product.isBestseller && <span className="ss-pill-badge ss-pill-best">Best Seller</span>}
          {product.isNew && !product.isBestseller && <span className="ss-pill-badge ss-pill-new">New</span>}
        </div>

        <div className="ss-prod-floating-actions">
          <button
            type="button"
            className={`ss-prod-float-btn ${isWishlisted ? 'is-wishlisted' : ''}`}
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            title="Wishlist"
          >
            <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="ss-prod-float-btn"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick View"
            title="Quick View"
          >
            <Eye size={16} />
          </button>
        </div>
      </div>

      <div className="ss-prod-body">
        <div className="ss-prod-cat">
          {product.categoryNames?.[0] || product.brand || 'Smart Gadget'}
        </div>

        <Link to={`/product/${product.slug}`}>
          <h3 className="ss-prod-title">{product.name}</h3>
        </Link>

        <div className="ss-prod-rating">
          <Star size={13} fill="#f59e0b" color="#f59e0b" />
          <span style={{ fontWeight: 700, color: '#0f172a' }}>{Number(product.rating || 5).toFixed(1)}</span>
          <span>({product.reviewCount || 0})</span>
          <span style={{ marginLeft: 'auto', fontSize: 11.5, fontWeight: 600, color: outOfStock ? '#dc2626' : '#059669' }}>
            {outOfStock ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
          </span>
        </div>

        <div className="ss-prod-price-row">
          <span className="ss-prod-price">Rs. {Number(product.price).toLocaleString()}</span>
          {hasDiscount && (
            <span className="ss-prod-compare">Rs. {Number(product.compareAtPrice).toLocaleString()}</span>
          )}
        </div>

        <button
          type="button"
          className="ss-prod-atc-btn"
          disabled={outOfStock}
          onClick={() => addToCart(product, 1, product.variants?.[0]?.label || '')}
        >
          <ShoppingCart size={15} />
          <span>{outOfStock ? 'Sold Out' : 'Add to Cart'}</span>
        </button>
      </div>
    </article>
  )
}
