import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { DEFAULT_CATEGORY_SLIDER_CONFIG, DEFAULT_HERO_CONFIG, DEFAULT_NAV_LINKS, DEFAULT_SITE_SETTINGS, ensureSchema, getPool } from '../server/db.js'
import { deleteFromSupabase, uploadWebpToSupabase } from '../server/storage.js'
import { hydrateProducts, syncProductVariations } from '../server/products.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '10mb' }))

function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
}

const JWT_SECRET = process.env.JWT_SECRET || 'saveandsmile-dev-jwt-secret-change-in-prod'
const STAFF_ROLES = ['super_admin', 'admin', 'order_manager', 'product_manager', 'inventory_manager', 'content_manager', 'support']

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
}

function mapSettingsRow(row) {
  if (!row) return DEFAULT_SITE_SETTINGS
  return {
    brandName: row.brand_name,
    brandTagline: row.brand_tagline,
    logoUrl: row.logo_url,
    announcementEnabled: row.announcement_enabled,
    announcementText: row.announcement_text,
    announcementPhone: row.announcement_phone,
    announcementLink: row.announcement_link,
    themePrimary: row.theme_primary,
    themeSecondary: row.theme_secondary,
    themeAccent: row.theme_accent,
    showSearch: row.show_search,
    showPhone: row.show_phone,
    showWishlist: row.show_wishlist,
    showAccount: row.show_account,
    showCart: row.show_cart,
    navLinks: Array.isArray(row.header_nav_json) && row.header_nav_json.length > 0
      ? row.header_nav_json
      : DEFAULT_NAV_LINKS,
    footer: row.footer_json && Object.keys(row.footer_json).length > 0
      ? { ...DEFAULT_SITE_SETTINGS.footer, ...row.footer_json }
      : DEFAULT_SITE_SETTINGS.footer,
    heroConfig: row.hero_config_json && Object.keys(row.hero_config_json).length > 0
      ? { ...DEFAULT_HERO_CONFIG, ...row.hero_config_json }
      : DEFAULT_HERO_CONFIG,
    categorySliderConfig: row.category_slider_json && Object.keys(row.category_slider_json).length > 0
      ? { ...DEFAULT_CATEGORY_SLIDER_CONFIG, ...row.category_slider_json }
      : DEFAULT_CATEGORY_SLIDER_CONFIG,
    updatedAt: row.updated_at,
  }
}

export function mapCategoryRow(c) {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parent_id,
    description: c.description || '',
    imageUrl: c.image_url || '',
    bannerUrl: c.banner_url || '',
    customUrl: c.custom_url || '',
    imagePosition: c.image_position || 'center center',
    status: c.status || 'published',
    isFeatured: Boolean(c.is_featured),
    sortOrder: Number(c.sort_order ?? 0),
    isActive: c.is_active !== false,
  }
}

export function mapHeroSlideRow(s) {
  const cfg = (s.config_json && typeof s.config_json === 'object') ? s.config_json : {}
  return {
    id: s.id,
    label: s.label || '',
    title: s.title || '',
    subtitle: s.subtitle || '',
    description: cfg.description || '',
    primaryCtaText: s.primary_cta_text ?? 'Shop Now',
    primaryCtaUrl: s.primary_cta_url || '/shop',
    secondaryCtaText: s.secondary_cta_text || '',
    secondaryCtaUrl: s.secondary_cta_url || '/categories',
    desktopImage: s.desktop_image || '',
    tabletImage: s.tablet_image || '',
    mobileImage: s.mobile_image || '',
    overlayType: s.overlay_type || 'gradient',
    overlayOpacity: Number(s.overlay_opacity ?? 0.45),
    animationStyle: s.animation_style || 'fade-up',
    durationMs: Number(s.duration_ms || 5200),
    sortOrder: Number(s.sort_order ?? 0),
    isActive: s.is_active !== false,
    status: s.status || 'published',
    publishAt: s.publish_at || null,
    expireAt: s.expire_at || null,
    config: {
      showLabel: cfg.showLabel ?? true,
      showHeading: cfg.showHeading ?? true,
      showSubtitle: cfg.showSubtitle ?? true,
      showDescription: cfg.showDescription ?? true,
      showPrimaryCta: cfg.showPrimaryCta ?? true,
      showSecondaryCta: cfg.showSecondaryCta ?? true,
      primaryCtaStyle: cfg.primaryCtaStyle || 'filled',
      secondaryCtaStyle: cfg.secondaryCtaStyle || 'outline',
      textColor: cfg.textColor || '#ffffff',
      primaryBtnBg: cfg.primaryBtnBg || '#7ba62d',
      primaryBtnColor: cfg.primaryBtnColor || '#ffffff',
      secondaryBtnColor: cfg.secondaryBtnColor || '#ffffff',
      desktopAlign: cfg.desktopAlign || 'left',
      desktopVPos: cfg.desktopVPos || 'center',
      desktopImgPos: cfg.desktopImgPos || 'center center',
      mobileLayout: cfg.mobileLayout || 'overlay',
      mobileAlign: cfg.mobileAlign || 'center',
      mobileImgPos: cfg.mobileImgPos || 'center center',
    },
    createdAt: s.created_at,
  }
}

function mapProductRow(r) {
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
    specifications: Array.isArray(r.specifications_json) ? r.specifications_json : [],
    images: Array.isArray(r.images_json) ? r.images_json : [],
    videoUrl: r.video_url || '',
    variants: Array.isArray(r.variants_json) ? r.variants_json : [],
    categoryIds: Array.isArray(r.category_ids) ? r.category_ids.filter(Boolean) : [],
    categoryNames: Array.isArray(r.category_names) ? r.category_names.filter(Boolean) : [],
    isFeatured: Boolean(r.is_featured),
    isTrending: Boolean(r.is_trending),
    isBestseller: Boolean(r.is_bestseller),
    isNew: Boolean(r.is_new),
    isFlashSale: Boolean(r.is_flash_sale),
    flashSaleEnd: r.flash_sale_end,
    rating: Number(r.rating ?? 5),
    reviewCount: Number(r.review_count ?? 0),
    seoTitle: r.seo_title || '',
    seoDescription: r.seo_description || '',
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  }
}

function requireStaff(allowedRoles = STAFF_ROLES) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
    if (!token) return res.status(401).json({ error: 'Authentication required' })
    try {
      const decoded = jwt.verify(token, JWT_SECRET)
      if (!allowedRoles.includes(decoded.role)) {
        return res.status(403).json({ error: 'Insufficient role permissions' })
      }
      req.user = decoded
      return next()
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session' })
    }
  }
}

function requireCustomer(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!token) return res.status(401).json({ error: 'Customer login required' })
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    if (decoded.type !== 'customer') return res.status(403).json({ error: 'Invalid customer session' })
    req.customer = decoded
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' })
  }
}

// ── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    const db = getPool()
    if (!db) return res.json({ ok: true, database: 'not_configured' })
    await ensureSchema()
    await db.query('SELECT 1')
    return res.json({ ok: true, database: 'connected' })
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

// ── Storefront Bundle ────────────────────────────────────────────────────────
app.get('/api/storefront', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    if (!db) {
      return res.json({ heroSlides: [], heroConfig: DEFAULT_HERO_CONFIG, categories: [], products: [], reviews: [] })
    }
    await ensureSchema()
    const [slidesRes, settingsRes, catsRes, colsRes, prodsRes, reviewsRes] = await Promise.all([
      db.query(`
        SELECT * FROM hero_slides
        WHERE is_active = true
          AND (status IS NULL OR status = 'published')
          AND (publish_at IS NULL OR publish_at <= NOW())
          AND (expire_at IS NULL OR expire_at > NOW())
        ORDER BY sort_order ASC, id ASC
      `),
      db.query('SELECT hero_config_json, category_slider_json FROM site_settings WHERE id = 1'),
      db.query(`
        SELECT * FROM categories
        WHERE is_active = true
          AND (status IS NULL OR status = 'published')
        ORDER BY sort_order ASC, id ASC
      `),
      db.query(`
        SELECT * FROM product_collections
        WHERE is_active = true AND (status IS NULL OR status = 'published')
        ORDER BY sort_order ASC, id ASC
      `),
      db.query(`
        SELECT p.*,
               COALESCE(ARRAY_AGG(DISTINCT pc.category_id) FILTER (WHERE pc.category_id IS NOT NULL), '{}') AS category_ids,
               COALESCE(ARRAY_AGG(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}') AS category_names
        FROM products p
        LEFT JOIN product_categories pc ON pc.product_id = p.id
        LEFT JOIN categories c ON c.id = pc.category_id
        WHERE p.is_active = true AND (p.status IS NULL OR p.status = 'published')
        GROUP BY p.id
        ORDER BY p.created_at DESC, p.id DESC
      `),
      db.query('SELECT * FROM reviews WHERE is_approved = true ORDER BY created_at DESC LIMIT 24'),
    ])

    const heroConfigRow = settingsRes.rows[0]?.hero_config_json
    const heroConfig = (heroConfigRow && Object.keys(heroConfigRow).length > 0)
      ? { ...DEFAULT_HERO_CONFIG, ...heroConfigRow }
      : DEFAULT_HERO_CONFIG

    const catCfgRow = settingsRes.rows[0]?.category_slider_json
    const categorySliderConfig = (catCfgRow && Object.keys(catCfgRow).length > 0)
      ? { ...DEFAULT_CATEGORY_SLIDER_CONFIG, ...catCfgRow }
      : DEFAULT_CATEGORY_SLIDER_CONFIG

    const hydratedProducts = await hydrateProducts(db, prodsRes.rows)

    return res.json({
      heroSlides: slidesRes.rows.map(mapHeroSlideRow),
      heroConfig,
      categorySliderConfig,
      categories: catsRes.rows.map(mapCategoryRow),
      collections: colsRes.rows.map((col) => ({
        id: col.id,
        name: col.name,
        slug: col.slug,
        description: col.description || '',
        bannerUrl: col.banner_url || '',
        sortOrder: col.sort_order,
        status: col.status || 'published',
        isActive: col.is_active !== false,
      })),
      products: hydratedProducts,
      reviews: reviewsRes.rows.map((r) => ({
        id: r.id,
        productId: r.product_id,
        customerName: r.customer_name,
        rating: r.rating,
        comment: r.comment,
        isFeatured: r.is_featured,
        createdAt: r.created_at,
      })),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Staff Auth ───────────────────────────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, email, password } = req.body || {}
    const identifier = String(username || email || '').trim().toLowerCase()
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username and password are required.' })
    }

    const db = getPool()
    await ensureSchema()
    const result = await db.query(
      `SELECT id, name, username, email, password_hash, role, is_active
       FROM staff_accounts
       WHERE LOWER(username) = $1 OR LOWER(email) = $1
       LIMIT 1`,
      [identifier]
    )
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' })
    }
    const staff = result.rows[0]
    if (!staff.is_active) {
      return res.status(403).json({ error: 'Account is deactivated.' })
    }
    const valid = await bcrypt.compare(password, staff.password_hash)
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username or password.' })
    }
    const token = jwt.sign(
      { id: staff.id, username: staff.username, email: staff.email, role: staff.role, name: staff.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    )
    return res.json({
      token,
      user: { id: staff.id, name: staff.name, username: staff.username, email: staff.email, role: staff.role },
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/me', requireStaff(), (req, res) => {
  return res.json({ user: req.user })
})

// ── Site / Header / Footer Settings ──────────────────────────────────────────
app.get('/api/site-settings', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    if (!db) return res.json(DEFAULT_SITE_SETTINGS)
    await ensureSchema()
    const result = await db.query('SELECT * FROM site_settings WHERE id = 1')
    return res.json(mapSettingsRow(result.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/hero-config', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const merged = { ...DEFAULT_HERO_CONFIG, ...(req.body || {}) }
    const result = await db.query(
      `UPDATE site_settings SET hero_config_json = $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE id = 1 RETURNING hero_config_json`,
      [JSON.stringify(merged)]
    )
    return res.json(result.rows[0]?.hero_config_json || merged)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/category-slider-config', requireStaff(['super_admin', 'admin', 'content_manager', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const merged = { ...DEFAULT_CATEGORY_SLIDER_CONFIG, ...(req.body || {}) }
    const result = await db.query(
      `UPDATE site_settings SET category_slider_json = $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE id = 1 RETURNING category_slider_json`,
      [JSON.stringify(merged)]
    )
    return res.json(result.rows[0]?.category_slider_json || merged)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/site-settings', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const body = req.body || {}
    const db = getPool()
    await ensureSchema()
    const navLinks = Array.isArray(body.navLinks) ? body.navLinks : DEFAULT_NAV_LINKS
    const footer = body.footer || DEFAULT_SITE_SETTINGS.footer

    const result = await db.query(
      `UPDATE site_settings
       SET brand_name = $1,
           brand_tagline = $2,
           logo_url = $3,
           announcement_enabled = $4,
           announcement_text = $5,
           announcement_phone = $6,
           announcement_link = $7,
           theme_primary = $8,
           theme_secondary = $9,
           theme_accent = $10,
           show_search = $11,
           show_phone = $12,
           show_wishlist = $13,
           show_account = $14,
           show_cart = $15,
           header_nav_json = $16::jsonb,
           footer_json = $17::jsonb,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [
        body.brandName ?? DEFAULT_SITE_SETTINGS.brandName,
        body.brandTagline ?? DEFAULT_SITE_SETTINGS.brandTagline,
        body.logoUrl ?? DEFAULT_SITE_SETTINGS.logoUrl,
        body.announcementEnabled ?? true,
        body.announcementText ?? DEFAULT_SITE_SETTINGS.announcementText,
        body.announcementPhone ?? DEFAULT_SITE_SETTINGS.announcementPhone,
        body.announcementLink ?? DEFAULT_SITE_SETTINGS.announcementLink,
        body.themePrimary ?? DEFAULT_SITE_SETTINGS.themePrimary,
        body.themeSecondary ?? DEFAULT_SITE_SETTINGS.themeSecondary,
        body.themeAccent ?? DEFAULT_SITE_SETTINGS.themeAccent,
        body.showSearch ?? true,
        body.showPhone ?? true,
        body.showWishlist ?? true,
        body.showAccount ?? true,
        body.showCart ?? true,
        JSON.stringify(navLinks),
        JSON.stringify(footer),
      ]
    )
    return res.json(mapSettingsRow(result.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── WebP Media Upload (Supabase Storage) ─────────────────────────────────────
app.post('/api/upload', requireStaff(), async (req, res) => {
  try {
    const { image, folder } = req.body || {}
    if (!image) return res.status(400).json({ error: 'Image payload is required.' })
    const publicUrl = await uploadWebpToSupabase(image, folder || 'general')
    return res.status(201).json({ url: publicUrl })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Hero Slides CRUD ─────────────────────────────────────────────────────────
app.get('/api/hero-slides', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map(mapHeroSlideRow))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/hero-slides/reorder', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : []
    const db = getPool()
    await ensureSchema()
    for (let i = 0; i < ids.length; i++) {
      await db.query('UPDATE hero_slides SET sort_order = $1 WHERE id = $2', [i, ids[i]])
    }
    const result = await db.query('SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map(mapHeroSlideRow))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/hero-slides', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const cfg = { ...(b.config || {}), description: b.description || b.config?.description || '' }
    const resDb = await db.query(
      `INSERT INTO hero_slides (
        label, title, subtitle, primary_cta_text, primary_cta_url,
        secondary_cta_text, secondary_cta_url, desktop_image, tablet_image, mobile_image,
        overlay_type, overlay_opacity, animation_style, duration_ms, sort_order, is_active,
        status, publish_at, expire_at, config_json
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb) RETURNING *`,
      [
        b.label || '', b.title || '', b.subtitle || '',
        b.primaryCtaText ?? 'Shop Now', b.primaryCtaUrl || '/shop',
        b.secondaryCtaText || '', b.secondaryCtaUrl || '/categories',
        b.desktopImage || '', b.tabletImage || '', b.mobileImage || '',
        b.overlayType || 'gradient', Number(b.overlayOpacity ?? 0.45),
        b.animationStyle || 'fade-up', Number(b.durationMs || 5200),
        Number(b.sortOrder || 0), b.isActive !== false,
        b.status === 'draft' ? 'draft' : 'published',
        b.publishAt || null, b.expireAt || null,
        JSON.stringify(cfg),
      ]
    )
    return res.status(201).json(mapHeroSlideRow(resDb.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/hero-slides/:id/duplicate', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const existing = await db.query('SELECT * FROM hero_slides WHERE id = $1', [req.params.id])
    if (!existing.rows.length) return res.status(404).json({ error: 'Slide not found' })
    const s = existing.rows[0]
    const ins = await db.query(
      `INSERT INTO hero_slides (
        label, title, subtitle, primary_cta_text, primary_cta_url,
        secondary_cta_text, secondary_cta_url, desktop_image, tablet_image, mobile_image,
        overlay_type, overlay_opacity, animation_style, duration_ms, sort_order, is_active,
        status, publish_at, expire_at, config_json
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb) RETURNING *`,
      [
        s.label, `${s.title} (Copy)`, s.subtitle, s.primary_cta_text, s.primary_cta_url,
        s.secondary_cta_text, s.secondary_cta_url, s.desktop_image, s.tablet_image, s.mobile_image,
        s.overlay_type, s.overlay_opacity, s.animation_style, s.duration_ms, (s.sort_order || 0) + 1,
        true, 'draft', s.publish_at, s.expire_at, JSON.stringify(s.config_json || {}),
      ]
    )
    return res.status(201).json(mapHeroSlideRow(ins.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/hero-slides/:id', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const cfg = { ...(b.config || {}), description: b.description || b.config?.description || '' }
    const resDb = await db.query(
      `UPDATE hero_slides
       SET label=$1, title=$2, subtitle=$3, primary_cta_text=$4, primary_cta_url=$5,
           secondary_cta_text=$6, secondary_cta_url=$7, desktop_image=$8, tablet_image=$9,
           mobile_image=$10, overlay_type=$11, overlay_opacity=$12, animation_style=$13,
           duration_ms=$14, sort_order=$15, is_active=$16, status=$17,
           publish_at=$18, expire_at=$19, config_json=$20::jsonb
       WHERE id=$21 RETURNING *`,
      [
        b.label || '', b.title || '', b.subtitle || '',
        b.primaryCtaText ?? '', b.primaryCtaUrl || '/shop',
        b.secondaryCtaText || '', b.secondaryCtaUrl || '/categories',
        b.desktopImage || '', b.tabletImage || '', b.mobileImage || '',
        b.overlayType || 'gradient', Number(b.overlayOpacity ?? 0.45),
        b.animationStyle || 'fade-up', Number(b.durationMs || 5200),
        Number(b.sortOrder || 0), b.isActive !== false,
        b.status === 'draft' ? 'draft' : 'published',
        b.publishAt || null, b.expireAt || null,
        JSON.stringify(cfg), req.params.id,
      ]
    )
    if (!resDb.rows.length) return res.status(404).json({ error: 'Slide not found' })
    return res.json(mapHeroSlideRow(resDb.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.delete('/api/hero-slides/:id', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const existing = await db.query('SELECT desktop_image, tablet_image, mobile_image FROM hero_slides WHERE id=$1', [req.params.id])
    if (!existing.rows.length) return res.status(404).json({ error: 'Slide not found' })
    await db.query('DELETE FROM hero_slides WHERE id=$1', [req.params.id])
    const s = existing.rows[0]
    await Promise.all([s.desktop_image, s.tablet_image, s.mobile_image].filter(Boolean).map(deleteFromSupabase))
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/products/:id/duplicate', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const orig = await db.query('SELECT * FROM products WHERE id=$1', [req.params.id])
    if (!orig.rows.length) return res.status(404).json({ error: 'Product not found' })
    const hydratedOrig = (await hydrateProducts(db, orig.rows))[0]
    const newSlug = `${hydratedOrig.slug}-copy-${Date.now().toString().slice(-4)}`
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const ins = await client.query(
        `INSERT INTO products (
          name, slug, sku, barcode, brand, price, compare_at_price, stock, low_stock_threshold,
          short_description, description, fabric_info, size_guide_url, specifications_json, images_json, video_url, variants_json,
          is_featured, is_trending, is_bestseller, is_new, is_flash_sale, is_exclusive, status, is_active
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,'draft',true)
        RETURNING *`,
        [
          `${hydratedOrig.name} (Copy)`, newSlug, hydratedOrig.sku ? `${hydratedOrig.sku}-COPY` : '',
          hydratedOrig.barcode, hydratedOrig.brand, hydratedOrig.price, hydratedOrig.compareAtPrice,
          hydratedOrig.stock, hydratedOrig.lowStockThreshold, hydratedOrig.shortDescription, hydratedOrig.description,
          hydratedOrig.fabricInfo, hydratedOrig.sizeGuideUrl, JSON.stringify(hydratedOrig.specifications),
          JSON.stringify(hydratedOrig.images), hydratedOrig.videoUrl, JSON.stringify(hydratedOrig.variants),
          hydratedOrig.isFeatured, hydratedOrig.isTrending, hydratedOrig.isBestseller,
          hydratedOrig.isNew, hydratedOrig.isFlashSale, hydratedOrig.isExclusive,
        ]
      )
      await syncProductVariations(client, ins.rows[0].id, hydratedOrig)
      await client.query('COMMIT')
      const finalHydrated = await hydrateProducts(db, ins.rows)
      return res.status(201).json(finalHydrated[0])
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Collections CRUD ─────────────────────────────────────────────────────────
app.get('/api/collections', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM product_collections ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      bannerUrl: c.banner_url || '',
      sortOrder: Number(c.sort_order || 0),
      status: c.status || 'published',
      isActive: c.is_active !== false,
    })))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/collections', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    if (!b.name?.trim()) return res.status(400).json({ error: 'Collection name is required.' })
    const db = getPool()
    await ensureSchema()
    const baseSlug = b.slug ? slugify(b.slug) : slugify(b.name)
    const dup = await db.query('SELECT id FROM product_collections WHERE slug=$1 LIMIT 1', [baseSlug])
    const slug = dup.rows.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const ins = await db.query(
      `INSERT INTO product_collections (name, slug, description, banner_url, sort_order, status, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false]
    )
    const c = ins.rows[0]
    return res.status(201).json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const slug = b.slug ? slugify(b.slug) : slugify(b.name)
    const upd = await db.query(
      `UPDATE product_collections SET name=$1, slug=$2, description=$3, banner_url=$4, sort_order=$5, status=$6, is_active=$7 WHERE id=$8 RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false, req.params.id]
    )
    if (!upd.rows.length) return res.status(404).json({ error: 'Collection not found' })
    const c = upd.rows[0]
    return res.json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.delete('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    await db.query('DELETE FROM product_collections WHERE id=$1', [req.params.id])
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Categories CRUD ──────────────────────────────────────────────────────────
app.get('/api/categories', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map(mapCategoryRow))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/categories/reorder', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : []
    const db = getPool()
    await ensureSchema()
    for (let i = 0; i < ids.length; i++) {
      await db.query('UPDATE categories SET sort_order = $1 WHERE id = $2', [i, ids[i]])
    }
    const result = await db.query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map(mapCategoryRow))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/categories', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    if (!b.name?.trim()) return res.status(400).json({ error: 'Category name is required.' })
    const db = getPool()
    await ensureSchema()
    const baseSlug = b.slug ? slugify(b.slug) : slugify(b.name)
    const dupCheck = await db.query('SELECT id FROM categories WHERE slug = $1 LIMIT 1', [baseSlug])
    const slug = dupCheck.rows.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const resDb = await db.query(
      `INSERT INTO categories (name, slug, parent_id, description, image_url, banner_url, custom_url, image_position, status, is_featured, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        b.name.trim(), slug, b.parentId || null, b.description || '',
        b.imageUrl || '', b.bannerUrl || '', b.customUrl || '', b.imagePosition || 'center center',
        b.status === 'draft' ? 'draft' : 'published',
        Boolean(b.isFeatured), Number(b.sortOrder || 0), b.isActive !== false,
      ]
    )
    return res.status(201).json(mapCategoryRow(resDb.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/categories/:id/duplicate', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const existing = await db.query('SELECT * FROM categories WHERE id = $1', [req.params.id])
    if (!existing.rows.length) return res.status(404).json({ error: 'Category not found' })
    const c = existing.rows[0]
    const newSlug = `${c.slug}-copy-${Date.now().toString().slice(-4)}`
    const ins = await db.query(
      `INSERT INTO categories (name, slug, parent_id, description, image_url, banner_url, custom_url, image_position, status, is_featured, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'draft',$9,$10,true) RETURNING *`,
      [
        `${c.name} (Copy)`, newSlug, c.parent_id, c.description, c.image_url, c.banner_url,
        c.custom_url, c.image_position || 'center center', c.is_featured, (c.sort_order || 0) + 1,
      ]
    )
    return res.status(201).json(mapCategoryRow(ins.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/categories/:id', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const slug = b.slug ? slugify(b.slug) : slugify(b.name)
    const resDb = await db.query(
      `UPDATE categories
       SET name=$1, slug=$2, parent_id=$3, description=$4, image_url=$5, banner_url=$6,
           custom_url=$7, image_position=$8, status=$9, is_featured=$10, sort_order=$11, is_active=$12
       WHERE id=$13 RETURNING *`,
      [
        b.name.trim(), slug, b.parentId || null, b.description || '',
        b.imageUrl || '', b.bannerUrl || '', b.customUrl || '', b.imagePosition || 'center center',
        b.status === 'draft' ? 'draft' : 'published',
        Boolean(b.isFeatured), Number(b.sortOrder || 0), b.isActive !== false, req.params.id,
      ]
    )
    if (!resDb.rows.length) return res.status(404).json({ error: 'Category not found' })
    return res.json(mapCategoryRow(resDb.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.delete('/api/categories/:id', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const existing = await db.query('SELECT image_url, banner_url FROM categories WHERE id=$1', [req.params.id])
    if (!existing.rows.length) return res.status(404).json({ error: 'Category not found' })
    await db.query('DELETE FROM categories WHERE id=$1', [req.params.id])
    const c = existing.rows[0]
    await Promise.all([c.image_url, c.banner_url].filter(Boolean).map(deleteFromSupabase))
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/products/:id/duplicate', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const orig = await db.query('SELECT * FROM products WHERE id=$1', [req.params.id])
    if (!orig.rows.length) return res.status(404).json({ error: 'Product not found' })
    const hydratedOrig = (await hydrateProducts(db, orig.rows))[0]
    const newSlug = `${hydratedOrig.slug}-copy-${Date.now().toString().slice(-4)}`
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const ins = await client.query(
        `INSERT INTO products (
          name, slug, sku, barcode, brand, price, compare_at_price, stock, low_stock_threshold,
          short_description, description, fabric_info, size_guide_url, specifications_json, images_json, video_url, variants_json,
          is_featured, is_trending, is_bestseller, is_new, is_flash_sale, is_exclusive, status, is_active
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,'draft',true)
        RETURNING *`,
        [
          `${hydratedOrig.name} (Copy)`, newSlug, hydratedOrig.sku ? `${hydratedOrig.sku}-COPY` : '',
          hydratedOrig.barcode, hydratedOrig.brand, hydratedOrig.price, hydratedOrig.compareAtPrice,
          hydratedOrig.stock, hydratedOrig.lowStockThreshold, hydratedOrig.shortDescription, hydratedOrig.description,
          hydratedOrig.fabricInfo, hydratedOrig.sizeGuideUrl, JSON.stringify(hydratedOrig.specifications),
          JSON.stringify(hydratedOrig.images), hydratedOrig.videoUrl, JSON.stringify(hydratedOrig.variants),
          hydratedOrig.isFeatured, hydratedOrig.isTrending, hydratedOrig.isBestseller,
          hydratedOrig.isNew, hydratedOrig.isFlashSale, hydratedOrig.isExclusive,
        ]
      )
      await syncProductVariations(client, ins.rows[0].id, hydratedOrig)
      await client.query('COMMIT')
      const finalHydrated = await hydrateProducts(db, ins.rows)
      return res.status(201).json(finalHydrated[0])
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Collections CRUD ─────────────────────────────────────────────────────────
app.get('/api/collections', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM product_collections ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      bannerUrl: c.banner_url || '',
      sortOrder: Number(c.sort_order || 0),
      status: c.status || 'published',
      isActive: c.is_active !== false,
    })))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/collections', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    if (!b.name?.trim()) return res.status(400).json({ error: 'Collection name is required.' })
    const db = getPool()
    await ensureSchema()
    const baseSlug = b.slug ? slugify(b.slug) : slugify(b.name)
    const dup = await db.query('SELECT id FROM product_collections WHERE slug=$1 LIMIT 1', [baseSlug])
    const slug = dup.rows.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const ins = await db.query(
      `INSERT INTO product_collections (name, slug, description, banner_url, sort_order, status, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false]
    )
    const c = ins.rows[0]
    return res.status(201).json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const slug = b.slug ? slugify(b.slug) : slugify(b.name)
    const upd = await db.query(
      `UPDATE product_collections SET name=$1, slug=$2, description=$3, banner_url=$4, sort_order=$5, status=$6, is_active=$7 WHERE id=$8 RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false, req.params.id]
    )
    if (!upd.rows.length) return res.status(404).json({ error: 'Collection not found' })
    const c = upd.rows[0]
    return res.json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.delete('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    await db.query('DELETE FROM product_collections WHERE id=$1', [req.params.id])
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Products CRUD & Search ───────────────────────────────────────────────────
app.get('/api/products', async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const { q, category, sort, minPrice, maxPrice, inStock, includeInactive } = req.query
    const params = []
    const where = []

    if (!includeInactive) where.push('p.is_active = true')
    if (q) {
      params.push(`%${String(q).trim()}%`)
      where.push(`(p.name ILIKE $${params.length} OR p.short_description ILIKE $${params.length} OR p.sku ILIKE $${params.length})`)
    }
    if (minPrice) {
      params.push(Number(minPrice))
      where.push(`p.price >= $${params.length}`)
    }
    if (maxPrice) {
      params.push(Number(maxPrice))
      where.push(`p.price <= $${params.length}`)
    }
    if (inStock === 'true') {
      where.push('p.stock > 0')
    }
    if (category) {
      params.push(String(category).trim())
      where.push(`EXISTS (SELECT 1 FROM product_categories pc2 JOIN categories c2 ON c2.id = pc2.category_id WHERE pc2.product_id = p.id AND (c2.slug = $${params.length} OR c2.id::text = $${params.length}))`)
    }

    let orderClause = 'p.created_at DESC, p.id DESC'
    if (sort === 'price_asc') orderClause = 'p.price ASC'
    else if (sort === 'price_desc') orderClause = 'p.price DESC'
    else if (sort === 'bestselling') orderClause = 'p.is_bestseller DESC, p.review_count DESC'
    else if (sort === 'rating') orderClause = 'p.rating DESC'

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const result = await db.query(
      `SELECT p.*,
              COALESCE(ARRAY_AGG(DISTINCT pc.category_id) FILTER (WHERE pc.category_id IS NOT NULL), '{}') AS category_ids,
              COALESCE(ARRAY_AGG(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}') AS category_names
       FROM products p
       LEFT JOIN product_categories pc ON pc.product_id = p.id
       LEFT JOIN categories c ON c.id = pc.category_id
       ${whereSql}
       GROUP BY p.id
       ORDER BY ${orderClause}`,
      params
    )
    const hydrated = await hydrateProducts(db, result.rows)
    return res.json(hydrated)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/products/:slug', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query(
      `SELECT p.*,
              COALESCE(ARRAY_AGG(DISTINCT pc.category_id) FILTER (WHERE pc.category_id IS NOT NULL), '{}') AS category_ids,
              COALESCE(ARRAY_AGG(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}') AS category_names
       FROM products p
       LEFT JOIN product_categories pc ON pc.product_id = p.id
       LEFT JOIN categories c ON c.id = pc.category_id
       WHERE p.slug = $1 OR p.id::text = $1
       GROUP BY p.id
       LIMIT 1`,
      [req.params.slug]
    )
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' })
    const hydrated = await hydrateProducts(db, result.rows)
    return res.json(hydrated[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/products', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  const db = getPool()
  const client = await db.connect()
  try {
    const b = req.body || {}
    if (!b.name?.trim()) return res.status(400).json({ error: 'Product name is required.' })
    await ensureSchema()
    await client.query('BEGIN')

    const slug = b.slug ? slugify(b.slug) : `${slugify(b.name)}-${Date.now().toString().slice(-4)}`
    const ins = await client.query(
      `INSERT INTO products (
        name, slug, sku, barcode, brand, price, compare_at_price, stock, low_stock_threshold,
        short_description, description, fabric_info, size_guide_url, specifications_json, images_json, video_url, variants_json,
        is_featured, is_trending, is_bestseller, is_new, is_flash_sale, is_exclusive, flash_sale_end,
        seo_title, seo_description, status, is_active
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28)
      RETURNING *`,
      [
        b.name.trim(), slug, b.sku || '', b.barcode || '', b.brand || 'Save & Smile',
        Number(b.price || 0), b.compareAtPrice ? Number(b.compareAtPrice) : null,
        Number(b.stock || 0), Number(b.lowStockThreshold ?? 5),
        b.shortDescription || '', b.description || '', b.fabricInfo || '', b.sizeGuideUrl || '',
        JSON.stringify(Array.isArray(b.specifications) ? b.specifications : []),
        JSON.stringify(Array.isArray(b.images) ? b.images : []),
        b.videoUrl || '',
        JSON.stringify(Array.isArray(b.variants) ? b.variants : []),
        Boolean(b.isFeatured), Boolean(b.isTrending), Boolean(b.isBestseller),
        b.isNew !== false, Boolean(b.isFlashSale), Boolean(b.isExclusive), b.flashSaleEnd || null,
        b.seoTitle || '', b.seoDescription || '', b.status === 'draft' ? 'draft' : 'published', b.isActive !== false,
      ]
    )

    const product = ins.rows[0]
    await syncProductVariations(client, product.id, b)
    await client.query('COMMIT')
    const hydrated = await hydrateProducts(db, [product])
    return res.status(201).json(hydrated[0])
  } catch (err) {
    await client.query('ROLLBACK')
    return res.status(500).json({ error: err.message })
  } finally {
    client.release()
  }
})

app.put('/api/products/:id', requireStaff(['super_admin', 'admin', 'product_manager', 'inventory_manager']), async (req, res) => {
  const db = getPool()
  const client = await db.connect()
  try {
    const b = req.body || {}
    await ensureSchema()
    await client.query('BEGIN')

    const upd = await client.query(
      `UPDATE products
       SET name=$1, sku=$2, barcode=$3, brand=$4, price=$5, compare_at_price=$6, stock=$7,
           low_stock_threshold=$8, short_description=$9, description=$10, fabric_info=$11, size_guide_url=$12,
           specifications_json=$13::jsonb, images_json=$14::jsonb, video_url=$15, variants_json=$16::jsonb,
           is_featured=$17, is_trending=$18, is_bestseller=$19, is_new=$20, is_flash_sale=$21, is_exclusive=$22,
           flash_sale_end=$23, seo_title=$24, seo_description=$25, status=$26, is_active=$27, updated_at=CURRENT_TIMESTAMP
       WHERE id=$28 RETURNING *`,
      [
        b.name.trim(), b.sku || '', b.barcode || '', b.brand || 'Save & Smile',
        Number(b.price || 0), b.compareAtPrice ? Number(b.compareAtPrice) : null,
        Number(b.stock || 0), Number(b.lowStockThreshold ?? 5),
        b.shortDescription || '', b.description || '', b.fabricInfo || '', b.sizeGuideUrl || '',
        JSON.stringify(Array.isArray(b.specifications) ? b.specifications : []),
        JSON.stringify(Array.isArray(b.images) ? b.images : []),
        b.videoUrl || '',
        JSON.stringify(Array.isArray(b.variants) ? b.variants : []),
        Boolean(b.isFeatured), Boolean(b.isTrending), Boolean(b.isBestseller),
        b.isNew !== false, Boolean(b.isFlashSale), Boolean(b.isExclusive), b.flashSaleEnd || null,
        b.seoTitle || '', b.seoDescription || '', b.status === 'draft' ? 'draft' : 'published', b.isActive !== false,
        req.params.id,
      ]
    )
    if (!upd.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Product not found' })
    }

    await syncProductVariations(client, req.params.id, b)
    await client.query('COMMIT')
    const hydrated = await hydrateProducts(db, upd.rows)
    return res.json(hydrated[0])
  } catch (err) {
    await client.query('ROLLBACK')
    return res.status(500).json({ error: err.message })
  } finally {
    client.release()
  }
})

app.delete('/api/products/:id', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const existing = await db.query('SELECT images_json FROM products WHERE id=$1', [req.params.id])
    if (!existing.rows.length) return res.status(404).json({ error: 'Product not found' })
    await db.query('DELETE FROM products WHERE id=$1', [req.params.id])
    const imgs = Array.isArray(existing.rows[0].images_json) ? existing.rows[0].images_json : []
    await Promise.all(imgs.filter(Boolean).map(deleteFromSupabase))
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/products/:id/duplicate', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const orig = await db.query('SELECT * FROM products WHERE id=$1', [req.params.id])
    if (!orig.rows.length) return res.status(404).json({ error: 'Product not found' })
    const hydratedOrig = (await hydrateProducts(db, orig.rows))[0]
    const newSlug = `${hydratedOrig.slug}-copy-${Date.now().toString().slice(-4)}`
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const ins = await client.query(
        `INSERT INTO products (
          name, slug, sku, barcode, brand, price, compare_at_price, stock, low_stock_threshold,
          short_description, description, fabric_info, size_guide_url, specifications_json, images_json, video_url, variants_json,
          is_featured, is_trending, is_bestseller, is_new, is_flash_sale, is_exclusive, status, is_active
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,'draft',true)
        RETURNING *`,
        [
          `${hydratedOrig.name} (Copy)`, newSlug, hydratedOrig.sku ? `${hydratedOrig.sku}-COPY` : '',
          hydratedOrig.barcode, hydratedOrig.brand, hydratedOrig.price, hydratedOrig.compareAtPrice,
          hydratedOrig.stock, hydratedOrig.lowStockThreshold, hydratedOrig.shortDescription, hydratedOrig.description,
          hydratedOrig.fabricInfo, hydratedOrig.sizeGuideUrl, JSON.stringify(hydratedOrig.specifications),
          JSON.stringify(hydratedOrig.images), hydratedOrig.videoUrl, JSON.stringify(hydratedOrig.variants),
          hydratedOrig.isFeatured, hydratedOrig.isTrending, hydratedOrig.isBestseller,
          hydratedOrig.isNew, hydratedOrig.isFlashSale, hydratedOrig.isExclusive,
        ]
      )
      await syncProductVariations(client, ins.rows[0].id, hydratedOrig)
      await client.query('COMMIT')
      const finalHydrated = await hydrateProducts(db, ins.rows)
      return res.status(201).json(finalHydrated[0])
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Collections CRUD ─────────────────────────────────────────────────────────
app.get('/api/collections', async (req, res) => {
  setNoStore(res)
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM product_collections ORDER BY sort_order ASC, id ASC')
    return res.json(result.rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      bannerUrl: c.banner_url || '',
      sortOrder: Number(c.sort_order || 0),
      status: c.status || 'published',
      isActive: c.is_active !== false,
    })))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/collections', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    if (!b.name?.trim()) return res.status(400).json({ error: 'Collection name is required.' })
    const db = getPool()
    await ensureSchema()
    const baseSlug = b.slug ? slugify(b.slug) : slugify(b.name)
    const dup = await db.query('SELECT id FROM product_collections WHERE slug=$1 LIMIT 1', [baseSlug])
    const slug = dup.rows.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const ins = await db.query(
      `INSERT INTO product_collections (name, slug, description, banner_url, sort_order, status, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false]
    )
    const c = ins.rows[0]
    return res.status(201).json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const db = getPool()
    await ensureSchema()
    const slug = b.slug ? slugify(b.slug) : slugify(b.name)
    const upd = await db.query(
      `UPDATE product_collections SET name=$1, slug=$2, description=$3, banner_url=$4, sort_order=$5, status=$6, is_active=$7 WHERE id=$8 RETURNING *`,
      [b.name.trim(), slug, b.description || '', b.bannerUrl || '', Number(b.sortOrder || 0), b.status === 'draft' ? 'draft' : 'published', b.isActive !== false, req.params.id]
    )
    if (!upd.rows.length) return res.status(404).json({ error: 'Collection not found' })
    const c = upd.rows[0]
    return res.json({ id: c.id, name: c.name, slug: c.slug, description: c.description, bannerUrl: c.banner_url, sortOrder: c.sort_order, status: c.status, isActive: c.is_active })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.delete('/api/collections/:id', requireStaff(['super_admin', 'admin', 'product_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    await db.query('DELETE FROM product_collections WHERE id=$1', [req.params.id])
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Reviews & Newsletter ─────────────────────────────────────────────────────
app.get('/api/reviews', async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const { productId } = req.query
    const result = productId
      ? await db.query('SELECT * FROM reviews WHERE product_id=$1 AND is_approved=true ORDER BY created_at DESC', [productId])
      : await db.query('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 50')
    return res.json(result.rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/reviews', async (req, res) => {
  try {
    const { productId, customerName, rating, comment } = req.body || {}
    if (!customerName?.trim() || !comment?.trim()) {
      return res.status(400).json({ error: 'Name and review comment are required.' })
    }
    const db = getPool()
    await ensureSchema()
    const r = await db.query(
      `INSERT INTO reviews (product_id, customer_name, rating, comment, is_approved)
       VALUES ($1, $2, $3, $4, true) RETURNING *`,
      [productId || null, customerName.trim(), Math.min(5, Math.max(1, Number(rating || 5))), comment.trim()]
    )
    if (productId) {
      await db.query(
        `UPDATE products SET rating = (SELECT COALESCE(AVG(rating),5) FROM reviews WHERE product_id=$1), review_count = (SELECT COUNT(*) FROM reviews WHERE product_id=$1) WHERE id=$1`,
        [productId]
      )
    }
    return res.status(201).json(r.rows[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/newsletter', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email is required.' })
    const db = getPool()
    await ensureSchema()
    await db.query('INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email])
    return res.status(201).json({ success: true, email })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Coupons ──────────────────────────────────────────────────────────────────
app.get('/api/coupons', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query('SELECT * FROM coupons ORDER BY created_at DESC')
    return res.json(result.rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/coupons', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const b = req.body || {}
    const code = String(b.code || '').trim().toUpperCase()
    if (!code) return res.status(400).json({ error: 'Coupon code is required.' })
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order, max_uses, expires_at, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [code, b.discountType || 'percent', Number(b.discountValue || 0), Number(b.minOrder || 0), b.maxUses || null, b.expiresAt || null, b.isActive !== false]
    )
    return res.status(201).json(resDb.rows[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/coupons/validate', async (req, res) => {
  try {
    const { code, subtotal } = req.body || {}
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) AND is_active = true LIMIT 1', [String(code || '').trim()])
    if (!resDb.rows.length) return res.status(404).json({ error: 'Invalid or expired coupon code.' })
    const c = resDb.rows[0]
    if (c.expires_at && new Date(c.expires_at) < new Date()) return res.status(400).json({ error: 'Coupon has expired.' })
    if (Number(subtotal || 0) < Number(c.min_order || 0)) {
      return res.status(400).json({ error: `Minimum order of Rs. ${c.min_order} required.` })
    }
    const discount = c.discount_type === 'percent'
      ? Math.round((Number(subtotal || 0) * Number(c.discount_value)) / 100)
      : Number(c.discount_value)
    return res.json({ code: c.code, discount })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Orders & Checkout ────────────────────────────────────────────────────────
app.post('/api/orders', async (req, res) => {
  const db = getPool()
  const client = await db.connect()
  try {
    const b = req.body || {}
    if (!b.customerName?.trim() || !b.customerPhone?.trim() || !b.city?.trim() || !b.address?.trim()) {
      return res.status(400).json({ error: 'Name, phone, city, and shipping address are required.' })
    }
    const items = Array.isArray(b.items) ? b.items : []
    if (!items.length) return res.status(400).json({ error: 'Your cart is empty.' })

    await ensureSchema()
    await client.query('BEGIN')

    let subtotal = 0
    const resolvedItems = []
    for (const it of items) {
      const pRes = await client.query('SELECT id, name, price, stock, sku, images_json FROM products WHERE id=$1 FOR UPDATE', [it.productId])
      if (!pRes.rows.length) throw new Error(`Product #${it.productId} not found`)
      const prod = pRes.rows[0]
      const qty = Math.max(1, Number(it.quantity || 1))

      let unitPrice = Number(prod.price)
      let sku = prod.sku || ''
      let colorName = it.colorName || ''
      let designName = it.designName || ''
      let sizeName = it.sizeName || ''
      let selectedImage = it.selectedImage || (Array.isArray(prod.images_json) ? prod.images_json[0] : '') || ''
      let variantId = it.variantId ? Number(it.variantId) : null

      if (variantId) {
        const vRes = await client.query(
          `SELECT pv.*, pc.name AS color_name, pd.name AS design_name, ps.name AS size_name
           FROM product_variants pv
           LEFT JOIN product_colors pc ON pc.id = pv.color_id
           LEFT JOIN product_designs pd ON pd.id = pv.design_id
           LEFT JOIN product_sizes ps ON ps.id = pv.size_id
           WHERE pv.id = $1 AND pv.product_id = $2
           FOR UPDATE`,
          [variantId, prod.id]
        )
        if (!vRes.rows.length) throw new Error(`Selected variation not found for ${prod.name}`)
        const variant = vRes.rows[0]
        if (!variant.is_active) throw new Error(`Selected variation is unavailable for ${prod.name}`)
        if (variant.stock < qty) throw new Error(`Insufficient stock for ${prod.name} (${variant.sku || 'Selected variation'})`)
        await client.query('UPDATE product_variants SET stock = stock - $1 WHERE id = $2', [qty, variant.id])
        unitPrice = Number(variant.price)
        sku = variant.sku || sku
        colorName = variant.color_name || colorName
        designName = variant.design_name || designName
        sizeName = variant.size_name || sizeName
        if (variant.image_url) selectedImage = variant.image_url
      } else {
        if (prod.stock < qty) throw new Error(`Insufficient stock for ${prod.name}`)
      }

      await client.query('UPDATE products SET stock = GREATEST(0, stock - $1) WHERE id=$2', [qty, prod.id])
      const lineTotal = unitPrice * qty
      subtotal += lineTotal
      const labelParts = [designName, colorName, sizeName].filter(Boolean)
      resolvedItems.push({
        productId: prod.id,
        variantId,
        sku,
        colorName,
        designName,
        sizeName,
        selectedImage,
        productName: prod.name,
        variantLabel: labelParts.length ? labelParts.join(' / ') : (it.variantLabel || ''),
        quantity: qty,
        unitPrice,
        lineTotal,
      })
    }

    const shippingFee = subtotal >= 3000 ? 0 : 200
    const discountAmount = Math.max(0, Number(b.discountAmount || 0))
    const total = Math.max(0, subtotal - discountAmount + shippingFee)
    const orderNumber = `SS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`

    const ordRes = await client.query(
      `INSERT INTO orders (
        order_number, customer_id, customer_name, customer_email, customer_phone,
        city, address, delivery_method, payment_method, payment_status, order_status,
        subtotal, discount_amount, shipping_fee, total, coupon_code, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Pending',$11,$12,$13,$14,$15,$16) RETURNING *`,
      [
        orderNumber, b.customerId || null, b.customerName.trim(), b.customerEmail || '',
        b.customerPhone.trim(), b.city.trim(), b.address.trim(),
        b.deliveryMethod || 'Standard COD', b.paymentMethod || 'Cash on Delivery',
        'Pending', subtotal, discountAmount, shippingFee, total, b.couponCode || '', b.notes || '',
      ]
    )
    const order = ordRes.rows[0]
    for (const ri of resolvedItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id, product_id, variant_id, sku, color_name, design_name, size_name, selected_image,
          product_name, variant_label, quantity, unit_price, line_total
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          order.id, ri.productId, ri.variantId, ri.sku, ri.colorName, ri.designName, ri.sizeName,
          ri.selectedImage, ri.productName, ri.variantLabel, ri.quantity, ri.unitPrice, ri.lineTotal,
        ]
      )
    }

    await client.query('COMMIT')
    return res.status(201).json({ ...order, items: resolvedItems })
  } catch (err) {
    await client.query('ROLLBACK')
    return res.status(400).json({ error: err.message })
  } finally {
    client.release()
  }
})

app.get('/api/orders', requireStaff(['super_admin', 'admin', 'order_manager', 'support']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const result = await db.query(`
      SELECT o.*, COALESCE(JSON_AGG(oi.*) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `)
    return res.json(result.rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/orders/:id/status', requireStaff(['super_admin', 'admin', 'order_manager']), async (req, res) => {
  const db = getPool()
  const client = await db.connect()
  try {
    const { orderStatus, notes } = req.body || {}
    await ensureSchema()
    await client.query('BEGIN')
    const cur = await client.query('SELECT order_status FROM orders WHERE id=$1', [req.params.id])
    if (!cur.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Order not found' })
    }
    const prevStatus = cur.rows[0].order_status
    if (orderStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
      const items = await client.query('SELECT product_id, variant_id, quantity FROM order_items WHERE order_id=$1', [req.params.id])
      for (const it of items.rows) {
        if (it.variant_id) {
          await client.query('UPDATE product_variants SET stock = stock + $1 WHERE id=$2', [it.quantity, it.variant_id])
        }
        if (it.product_id) {
          await client.query('UPDATE products SET stock = stock + $1 WHERE id=$2', [it.quantity, it.product_id])
        }
      }
    }
    const upd = await client.query(
      `UPDATE orders SET order_status=$1, notes=COALESCE($2, notes), updated_at=CURRENT_TIMESTAMP WHERE id=$3 RETURNING *`,
      [orderStatus, notes ?? null, req.params.id]
    )
    await client.query('COMMIT')
    return res.json(upd.rows[0])
  } catch (err) {
    await client.query('ROLLBACK')
    return res.status(500).json({ error: err.message })
  } finally {
    client.release()
  }
})

app.get('/api/orders/track/:orderNumber', async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query(
      `SELECT order_number, order_status, payment_method, total, city, created_at, updated_at
       FROM orders WHERE UPPER(order_number) = UPPER($1) LIMIT 1`,
      [req.params.orderNumber.trim()]
    )
    if (!resDb.rows.length) return res.status(404).json({ error: 'Order not found' })
    return res.json(resDb.rows[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── Customer Account Portal ──────────────────────────────────────────────────
app.post('/api/customer/register', async (req, res) => {
  try {
    const { name, email, phone, password, city, address } = req.body || {}
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' })
    }
    const db = getPool()
    await ensureSchema()
    const hash = await bcrypt.hash(password, 10)
    const resDb = await db.query(
      `INSERT INTO customers (name, email, phone, password_hash, city, address)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, phone, city, address, created_at`,
      [name.trim(), email.trim().toLowerCase(), phone || '', hash, city || '', address || '']
    )
    const customer = resDb.rows[0]
    const token = jwt.sign({ id: customer.id, email: customer.email, type: 'customer' }, JWT_SECRET, { expiresIn: '14d' })
    return res.status(201).json({ token, customer })
  } catch (err) {
    return res.status(400).json({ error: err.message.includes('unique') ? 'Email already registered.' : err.message })
  }
})

app.post('/api/customer/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query('SELECT * FROM customers WHERE LOWER(email) = LOWER($1) LIMIT 1', [String(email || '').trim()])
    if (!resDb.rows.length) return res.status(401).json({ error: 'Invalid email or password.' })
    const c = resDb.rows[0]
    const valid = await bcrypt.compare(password || '', c.password_hash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' })
    const token = jwt.sign({ id: c.id, email: c.email, type: 'customer' }, JWT_SECRET, { expiresIn: '14d' })
    return res.json({
      token,
      customer: { id: c.id, name: c.name, email: c.email, phone: c.phone, city: c.city, address: c.address },
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/customer/me', requireCustomer, async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const [custRes, ordRes] = await Promise.all([
      db.query('SELECT id, name, email, phone, city, address, created_at FROM customers WHERE id=$1', [req.customer.id]),
      db.query('SELECT * FROM orders WHERE customer_id=$1 ORDER BY created_at DESC', [req.customer.id]),
    ])
    if (!custRes.rows.length) return res.status(404).json({ error: 'Customer not found' })
    return res.json({ customer: custRes.rows[0], orders: ordRes.rows })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/customers', requireStaff(['super_admin', 'admin', 'support']), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query('SELECT id, name, email, phone, city, is_active, created_at FROM customers ORDER BY created_at DESC')
    return res.json(resDb.rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ── CMS Pages & Analytics ────────────────────────────────────────────────────
app.get('/api/pages/:slug', async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query('SELECT * FROM cms_pages WHERE slug=$1', [req.params.slug])
    if (!resDb.rows.length) return res.status(404).json({ error: 'Page not found' })
    return res.json(resDb.rows[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.put('/api/pages/:slug', requireStaff(['super_admin', 'admin', 'content_manager']), async (req, res) => {
  try {
    const { title, content, metaDescription } = req.body || {}
    const db = getPool()
    await ensureSchema()
    const resDb = await db.query(
      `INSERT INTO cms_pages (slug, title, content, meta_description, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (slug) DO UPDATE SET title=$2, content=$3, meta_description=$4, updated_at=CURRENT_TIMESTAMP
       RETURNING *`,
      [req.params.slug, title || req.params.slug, content || '', metaDescription || '']
    )
    return res.json(resDb.rows[0])
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/admin/analytics', requireStaff(), async (req, res) => {
  try {
    const db = getPool()
    await ensureSchema()
    const [rev, ordCounts, prodCount, custCount, lowStock] = await Promise.all([
      db.query(`SELECT COALESCE(SUM(total), 0) AS revenue FROM orders WHERE order_status != 'Cancelled'`),
      db.query(`SELECT order_status, COUNT(*)::int AS count FROM orders GROUP BY order_status`),
      db.query(`SELECT COUNT(*)::int AS count FROM products`),
      db.query(`SELECT COUNT(*)::int AS count FROM customers`),
      db.query(`SELECT id, name, sku, stock FROM products WHERE stock <= low_stock_threshold ORDER BY stock ASC LIMIT 10`),
    ])
    return res.json({
      totalRevenue: Number(rev.rows[0].revenue || 0),
      orderStatusCounts: ordCounts.rows,
      totalProducts: prodCount.rows[0].count,
      totalCustomers: custCount.rows[0].count,
      lowStockProducts: lowStock.rows,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3001
  app.listen(PORT, () => console.log(`Save & Smile API listening on http://localhost:${PORT}`))
}

export default app
