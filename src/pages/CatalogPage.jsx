import { useMemo, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'

export default function CatalogPage({ isCollection = false }) {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const { products, categories, collections = [], recentIds } = useStore()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [selectedCat, setSelectedCat] = useState(!isCollection ? (slug || '') : '')
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest')
  const [maxPrice, setMaxPrice] = useState(50000)
  const [inStockOnly, setInStockOnly] = useState(false)

  const activeCategorySlug = !isCollection ? (slug || selectedCat) : ''
  const activeCollection = isCollection ? collections.find((c) => c.slug === slug) : null

  const filtered = useMemo(() => {
    let list = [...products]

    if (isCollection && activeCollection) {
      list = list.filter((p) => (p.collectionIds || []).includes(activeCollection.id))
    }

    if (activeCategorySlug) {
      const catObj = categories.find((c) => c.slug === activeCategorySlug)
      if (catObj) {
        list = list.filter((p) => (p.categoryIds || []).includes(catObj.id))
      }
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.shortDescription || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
      )
    }

    list = list.filter((p) => Number(p.price) <= maxPrice)
    if (inStockOnly) list = list.filter((p) => p.stock > 0)

    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price)
    else if (sortBy === 'bestselling') list.sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0))
    else if (sortBy === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0))

    return list
  }, [products, categories, isCollection, activeCollection, activeCategorySlug, query, maxPrice, inStockOnly, sortBy])

  const recentlyViewed = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4),
    [recentIds, products]
  )

  const activeCatObj = categories.find((c) => c.slug === activeCategorySlug)

  return (
    <main className="ss-section">
      <div className="ss-container">
        {activeCollection?.bannerUrl && (
          <div style={{ borderRadius: 18, overflow: 'hidden', marginBottom: 24, maxHeight: 280 }}>
            <img src={activeCollection.bannerUrl} alt={activeCollection.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </div>
        )}
        <div className="ss-section-head">
          <div>
            <div className="ss-section-eyebrow">Save &amp; Smile Collection</div>
            <h1 className="ss-section-title">
              {activeCollection ? activeCollection.name : activeCatObj ? activeCatObj.name : 'All Products'}
            </h1>
            <p className="ss-section-sub">
              {activeCollection?.description || activeCatObj?.description || `Showing ${filtered.length} product(s)`}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div
          className="ss-admin-card"
          style={{
            marginBottom: 24,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 14,
            alignItems: 'end',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
              <Search size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Search
            </label>
            <input
              type="search"
              className="ss-input"
              placeholder="Search products or SKU..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!slug && (
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>Category</label>
              <select className="ss-input" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
              <SlidersHorizontal size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Max Price: Rs. {maxPrice.toLocaleString()}
            </label>
            <input
              type="range"
              min={500}
              max={50000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>Sort By</label>
            <select className="ss-input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="bestselling">Best Selling</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', paddingBottom: 8 }}>
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
            <span>In Stock Only</span>
          </label>
        </div>

        {filtered.length > 0 ? (
          <div className="ss-prod-grid">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="ss-stage-card">
            <h2>No Matching Products Found</h2>
            <p>Try clearing filters or add products from <Link to="/admina" style={{ color: '#015f63', fontWeight: 700 }}>Admin Console</Link>.</p>
          </div>
        )}

        {recentlyViewed.length > 0 && (
          <div style={{ marginTop: 48 }}>
            <h2 className="ss-section-title" style={{ marginBottom: 18 }}>Recently Viewed</h2>
            <div className="ss-prod-grid">
              {recentlyViewed.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
