export function mapProductBase(r) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    sku: r.sku || '',
    barcode: r.barcode || '',
    brand: r.brand || 'Save & Smile',
    price: Number(r.price),
    compareAtPrice: r.compare_at_price ? Number(r.compare_at_price) : null,
    stock: Number(r.stock),
    lowStockThreshold: Number(r.low_stock_threshold ?? 5),
    shortDescription: r.short_description || '',
    description: r.description || '',
    fabricInfo: r.fabric_info || '',
    sizeGuideUrl: r.size_guide_url || '',
    specifications: Array.isArray(r.specifications_json) ? r.specifications_json : [],
    images: Array.isArray(r.images_json) ? r.images_json : [],
    videoUrl: r.video_url || '',
    variants: Array.isArray(r.variants_json) ? r.variants_json : [],
    categoryIds: Array.isArray(r.category_ids) ? r.category_ids.filter(Boolean) : [],
    categoryNames: Array.isArray(r.category_names) ? r.category_names.filter(Boolean) : [],
    collectionIds: [],
    collectionNames: [],
    colors: [],
    designs: [],
    sizes: [],
    combinations: [],
    isFeatured: Boolean(r.is_featured),
    isTrending: Boolean(r.is_trending),
    isBestseller: Boolean(r.is_bestseller),
    isNew: Boolean(r.is_new),
    isFlashSale: Boolean(r.is_flash_sale),
    isExclusive: Boolean(r.is_exclusive),
    flashSaleEnd: r.flash_sale_end,
    rating: Number(r.rating ?? 5),
    reviewCount: Number(r.review_count ?? 0),
    seoTitle: r.seo_title || '',
    seoDescription: r.seo_description || '',
    status: r.status || 'published',
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  }
}

export async function hydrateProducts(db, rawRows) {
  if (!rawRows.length) return []
  const products = rawRows.map(mapProductBase)
  const ids = products.map((p) => p.id)

  const [colorsRes, designsRes, sizesRes, variantsRes, colsRes] = await Promise.all([
    db.query('SELECT * FROM product_colors WHERE product_id = ANY($1) ORDER BY sort_order ASC, id ASC', [ids]),
    db.query('SELECT * FROM product_designs WHERE product_id = ANY($1) ORDER BY sort_order ASC, id ASC', [ids]),
    db.query('SELECT * FROM product_sizes WHERE product_id = ANY($1) ORDER BY sort_order ASC, id ASC', [ids]),
    db.query('SELECT * FROM product_variants WHERE product_id = ANY($1) ORDER BY id ASC', [ids]),
    db.query(
      `SELECT cp.product_id, pc.id AS collection_id, pc.name AS collection_name
       FROM collection_products cp
       JOIN product_collections pc ON pc.id = cp.collection_id
       WHERE cp.product_id = ANY($1)`,
      [ids]
    ),
  ])

  const byProd = new Map(products.map((p) => [p.id, p]))

  for (const c of colorsRes.rows) {
    const p = byProd.get(c.product_id)
    if (p) {
      p.colors.push({
        id: c.id,
        name: c.name,
        hexCode: c.hex_code || '#000000',
        priceOverride: c.price_override !== null ? Number(c.price_override) : null,
        images: Array.isArray(c.images_json) ? c.images_json : [],
        sortOrder: c.sort_order,
        isActive: c.is_active !== false,
      })
    }
  }

  for (const d of designsRes.rows) {
    const p = byProd.get(d.product_id)
    if (p) {
      p.designs.push({
        id: d.id,
        name: d.name,
        code: d.code || '',
        thumbnailUrl: d.thumbnail_url || '',
        description: d.description || '',
        priceOverride: d.price_override !== null ? Number(d.price_override) : null,
        images: Array.isArray(d.images_json) ? d.images_json : [],
        sortOrder: d.sort_order,
        isActive: d.is_active !== false,
      })
    }
  }

  for (const s of sizesRes.rows) {
    const p = byProd.get(s.product_id)
    if (p) {
      p.sizes.push({
        id: s.id,
        name: s.name,
        priceAdjustment: Number(s.price_adjustment || 0),
        sortOrder: s.sort_order,
        isActive: s.is_active !== false,
      })
    }
  }

  for (const v of variantsRes.rows) {
    const p = byProd.get(v.product_id)
    if (p) {
      p.combinations.push({
        id: v.id,
        colorId: v.color_id,
        designId: v.design_id,
        sizeId: v.size_id,
        sku: v.sku || '',
        price: Number(v.price),
        compareAtPrice: v.compare_at_price !== null ? Number(v.compare_at_price) : null,
        stock: Number(v.stock || 0),
        imageUrl: v.image_url || '',
        isActive: v.is_active !== false,
      })
    }
  }

  for (const col of colsRes.rows) {
    const p = byProd.get(col.product_id)
    if (p) {
      p.collectionIds.push(col.collection_id)
      p.collectionNames.push(col.collection_name)
    }
  }

  return products
}

export async function syncProductVariations(client, productId, body) {
  // Replace relational variation rows atomically inside transaction
  await client.query('DELETE FROM product_variants WHERE product_id = $1', [productId])
  await client.query('DELETE FROM product_colors WHERE product_id = $1', [productId])
  await client.query('DELETE FROM product_designs WHERE product_id = $1', [productId])
  await client.query('DELETE FROM product_sizes WHERE product_id = $1', [productId])
  await client.query('DELETE FROM product_categories WHERE product_id = $1', [productId])
  await client.query('DELETE FROM collection_products WHERE product_id = $1', [productId])

  const catIds = Array.isArray(body.categoryIds) ? body.categoryIds.map(Number).filter(Boolean) : []
  for (const cid of catIds) {
    await client.query(
      'INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [productId, cid]
    )
  }

  const colIds = Array.isArray(body.collectionIds) ? body.collectionIds.map(Number).filter(Boolean) : []
  for (const colId of colIds) {
    await client.query(
      'INSERT INTO collection_products (collection_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [colId, productId]
    )
  }

  const colorMap = new Map()
  const colors = Array.isArray(body.colors) ? body.colors : []
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i]
    if (!c.name?.trim()) continue
    const ins = await client.query(
      `INSERT INTO product_colors (product_id, name, hex_code, price_override, images_json, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7) RETURNING id`,
      [
        productId,
        c.name.trim(),
        c.hexCode || '#000000',
        c.priceOverride !== null && c.priceOverride !== '' && c.priceOverride !== undefined ? Number(c.priceOverride) : null,
        JSON.stringify(Array.isArray(c.images) ? c.images : []),
        i,
        c.isActive !== false,
      ]
    )
    const newId = ins.rows[0].id
    if (c.id) colorMap.set(String(c.id), newId)
    if (c.tempId) colorMap.set(String(c.tempId), newId)
    colorMap.set(c.name.trim().toLowerCase(), newId)
  }

  const designMap = new Map()
  const designs = Array.isArray(body.designs) ? body.designs : []
  for (let i = 0; i < designs.length; i++) {
    const d = designs[i]
    if (!d.name?.trim()) continue
    const ins = await client.query(
      `INSERT INTO product_designs (product_id, name, code, thumbnail_url, description, price_override, images_json, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9) RETURNING id`,
      [
        productId,
        d.name.trim(),
        d.code || '',
        d.thumbnailUrl || '',
        d.description || '',
        d.priceOverride !== null && d.priceOverride !== '' && d.priceOverride !== undefined ? Number(d.priceOverride) : null,
        JSON.stringify(Array.isArray(d.images) ? d.images : []),
        i,
        d.isActive !== false,
      ]
    )
    const newId = ins.rows[0].id
    if (d.id) designMap.set(String(d.id), newId)
    if (d.tempId) designMap.set(String(d.tempId), newId)
    designMap.set(d.name.trim().toLowerCase(), newId)
  }

  const sizeMap = new Map()
  const sizes = Array.isArray(body.sizes) ? body.sizes : []
  for (let i = 0; i < sizes.length; i++) {
    const s = sizes[i]
    if (!s.name?.trim()) continue
    const ins = await client.query(
      `INSERT INTO product_sizes (product_id, name, price_adjustment, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        productId,
        s.name.trim(),
        Number(s.priceAdjustment || 0),
        i,
        s.isActive !== false,
      ]
    )
    const newId = ins.rows[0].id
    if (s.id) sizeMap.set(String(s.id), newId)
    if (s.tempId) sizeMap.set(String(s.tempId), newId)
    sizeMap.set(s.name.trim().toLowerCase(), newId)
  }

  const combinations = Array.isArray(body.combinations) ? body.combinations : []
  let totalVariantStock = 0
  let hasActiveVariants = false

  for (const v of combinations) {
    const resolvedColorId = v.colorId
      ? colorMap.get(String(v.colorId)) || null
      : v.colorName
      ? colorMap.get(v.colorName.trim().toLowerCase()) || null
      : null
    const resolvedDesignId = v.designId
      ? designMap.get(String(v.designId)) || null
      : v.designName
      ? designMap.get(v.designName.trim().toLowerCase()) || null
      : null
    const resolvedSizeId = v.sizeId
      ? sizeMap.get(String(v.sizeId)) || null
      : v.sizeName
      ? sizeMap.get(v.sizeName.trim().toLowerCase()) || null
      : null

    const stockQty = Math.max(0, Number(v.stock || 0))
    const isActive = v.isActive !== false
    if (isActive) {
      hasActiveVariants = true
      totalVariantStock += stockQty
    }

    await client.query(
      `INSERT INTO product_variants (product_id, color_id, design_id, size_id, sku, price, compare_at_price, stock, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        productId,
        resolvedColorId,
        resolvedDesignId,
        resolvedSizeId,
        v.sku || '',
        Number(v.price ?? body.price ?? 0),
        v.compareAtPrice !== null && v.compareAtPrice !== '' && v.compareAtPrice !== undefined ? Number(v.compareAtPrice) : null,
        stockQty,
        v.imageUrl || '',
        isActive,
      ]
    )
  }

  if (combinations.length > 0 && hasActiveVariants) {
    await client.query('UPDATE products SET stock = $1 WHERE id = $2', [totalVariantStock, productId])
  }
}
