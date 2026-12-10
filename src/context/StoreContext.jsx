import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const CART_KEY = 'ss_cart_v2'
const WISHLIST_KEY = 'ss_wishlist_v2'
const RECENT_KEY = 'ss_recent_v2'

const StoreContext = createContext(null)

export const DEFAULT_HERO_CONFIG = {
  enabled: true,
  autoplay: true,
  autoplayDuration: 5200,
  transitionEffect: 'slide',
  transitionSpeed: 650,
  showArrows: true,
  showDots: true,
  showProgressBar: true,
}

export const DEFAULT_CATEGORY_SLIDER_CONFIG = {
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

export function StoreProvider({ children }) {
  const [heroSlides, setHeroSlides] = useState([])
  const [heroConfig, setHeroConfig] = useState(DEFAULT_HERO_CONFIG)
  const [categorySliderConfig, setCategorySliderConfig] = useState(DEFAULT_CATEGORY_SLIDER_CONFIG)
  const [categories, setCategories] = useState([])
  const [collections, setCollections] = useState([])
  const [products, setProducts] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]') } catch { return [] }
  })
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') } catch { return [] }
  })
  const [recentIds, setRecentIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') } catch { return [] }
  })

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState(null)
  const [quickAddProduct, setQuickAddProduct] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
    setTimeout(() => setToast(null), 3200)
  }, [])

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront', { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load storefront')
      const data = await res.json()
      setHeroSlides(data.heroSlides || [])
      if (data.heroConfig) setHeroConfig({ ...DEFAULT_HERO_CONFIG, ...data.heroConfig })
      if (data.categorySliderConfig) setCategorySliderConfig({ ...DEFAULT_CATEGORY_SLIDER_CONFIG, ...data.categorySliderConfig })
      setCategories(data.categories || [])
      setCollections(data.collections || [])
      setProducts(data.products || [])
      setReviews(data.reviews || [])
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshStorefront()
  }, [refreshStorefront])

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist))
  }, [wishlist])

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds))
  }, [recentIds])

  const addToCart = useCallback((product, quantity = 1, variantOrLabel = '') => {
    if (!product) return
    const opts = typeof variantOrLabel === 'object' && variantOrLabel !== null
      ? variantOrLabel
      : { variantLabel: String(variantOrLabel || '') }
    const variantLabel = opts.variantLabel || [opts.designName, opts.colorName, opts.sizeName].filter(Boolean).join(' / ')
    const unitPrice = Number(opts.price ?? product.price)
    const itemImage = opts.image || product.images?.[0] || ''

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          (item.variantId || null) === (opts.variantId || null) &&
          (item.variantLabel || '') === variantLabel
      )
      if (idx > -1) {
        const next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity }
        return next
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: opts.variantId || null,
          sku: opts.sku || product.sku || '',
          colorName: opts.colorName || '',
          designName: opts.designName || '',
          sizeName: opts.sizeName || '',
          slug: product.slug,
          name: product.name,
          price: unitPrice,
          image: itemImage,
          variantLabel,
          quantity,
        },
      ]
    })
    setCartDrawerOpen(true)
    showToast(`${product.name} added to cart!`)
  }, [showToast])

  const updateCartQty = useCallback((productId, variantLabel, qty) => {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((i) => !(i.productId === productId && (i.variantLabel || '') === (variantLabel || '')))
        : prev.map((i) =>
            i.productId === productId && (i.variantLabel || '') === (variantLabel || '')
              ? { ...i, quantity: qty }
              : i
          )
    )
  }, [])

  const removeFromCart = useCallback((productId, variantLabel = '') => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && (i.variantLabel || '') === (variantLabel || '')))
    )
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const toggleWishlist = useCallback((productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId)
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist')
      return next
    })
  }, [showToast])

  const addRecentlyViewed = useCallback((productId) => {
    if (!productId) return
    setRecentIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 10))
  }, [])

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const cartSubtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <StoreContext.Provider
      value={{
        heroSlides,
        heroConfig,
        categorySliderConfig,
        categories,
        collections,
        products,
        reviews,
        loading,
        refreshStorefront,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartDrawerOpen,
        setCartDrawerOpen,
        wishlist,
        toggleWishlist,
        quickViewProduct,
        setQuickViewProduct,
        quickAddProduct,
        setQuickAddProduct,
        recentIds,
        addRecentlyViewed,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  return useContext(StoreContext)
}
