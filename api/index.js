import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Pool } from 'pg'

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

const JWT_SECRET = process.env.JWT_SECRET || 'saveandsmile-dev-jwt-secret-change-in-prod'
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Save&smile321'

const DEFAULT_NAV_LINKS = [
  { label: 'Home', to: '/', enabled: true },
  { label: 'All Products', to: '/shop', enabled: true },
  { label: 'Product Categories', to: '/categories', hasDropdown: true, enabled: true },
  { label: 'Wholesale & Bulk Buying', to: '/wholesale', enabled: true },
  { label: 'Reviews', to: '/reviews', enabled: true },
  { label: 'Contact Us', to: '/contact', enabled: true },
]

const DEFAULT_SITE_SETTINGS = {
  brandName: 'SAVE & SMILE',
  brandTagline: 'Shop • Save • Smile',
  logoUrl: '/images/logo.png',
  announcementEnabled: true,
  announcementText: 'Join Our Community Group Today — Send Your Name, City & Area to',
  announcementPhone: '0321-8273588',
  announcementLink: 'https://wa.me/923218273588',
  themePrimary: '#015f63',
  themeSecondary: '#0bb5a6',
  themeAccent: '#7ba62d',
  showSearch: true,
  showPhone: true,
  showWishlist: true,
  showAccount: true,
  showCart: true,
  navLinks: DEFAULT_NAV_LINKS,
}

let pool = null
function getPool() {
  if (!pool && process.env.DATABASE_URL) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
    })
  }
  return pool
}

let schemaReadyPromise = null
async function ensureSchema() {
  const db = getPool()
  if (!db) return false
  if (schemaReadyPromise) return schemaReadyPromise

  schemaReadyPromise = (async () => {
    await db.query(`
      CREATE TABLE IF NOT EXISTS staff_accounts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        username VARCHAR(80) UNIQUE NOT NULL,
        email VARCHAR(160) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(40) NOT NULL DEFAULT 'admin',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        brand_name VARCHAR(120) NOT NULL DEFAULT 'SAVE & SMILE',
        brand_tagline VARCHAR(180) NOT NULL DEFAULT 'Shop • Save • Smile',
        logo_url VARCHAR(500) NOT NULL DEFAULT '/images/logo.png',
        announcement_enabled BOOLEAN NOT NULL DEFAULT true,
        announcement_text TEXT NOT NULL DEFAULT 'Join Our Community Group Today — Send Your Name, City & Area to',
        announcement_phone VARCHAR(60) NOT NULL DEFAULT '0321-8273588',
        announcement_link VARCHAR(500) NOT NULL DEFAULT 'https://wa.me/923218273588',
        theme_primary VARCHAR(20) NOT NULL DEFAULT '#015f63',
        theme_secondary VARCHAR(20) NOT NULL DEFAULT '#0bb5a6',
        theme_accent VARCHAR(20) NOT NULL DEFAULT '#7ba62d',
        show_search BOOLEAN NOT NULL DEFAULT true,
        show_phone BOOLEAN NOT NULL DEFAULT true,
        show_wishlist BOOLEAN NOT NULL DEFAULT true,
        show_account BOOLEAN NOT NULL DEFAULT true,
        show_cart BOOLEAN NOT NULL DEFAULT true,
        header_nav_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`ALTER TABLE staff_accounts ADD COLUMN IF NOT EXISTS username VARCHAR(80);`)
    await db.query(`ALTER TABLE staff_accounts ADD COLUMN IF NOT EXISTS password_initialized BOOLEAN NOT NULL DEFAULT false;`)

    // Ensure default admin exists and has initial password set once
    const staffCheck = await db.query(
      `SELECT id, username, password_initialized FROM staff_accounts WHERE LOWER(username) = 'admin' OR LOWER(email) = 'admin@saveandsmile.pk' OR role = 'admin' LIMIT 1`
    )
    if (staffCheck.rows.length === 0) {
      const hash = await bcrypt.hash('Save&smile321', 10)
      await db.query(
        `INSERT INTO staff_accounts (name, username, email, password_hash, role, is_active, password_initialized)
         VALUES ($1, $2, $3, $4, 'admin', true, true)`,
        ['Store Administrator', 'admin', 'admin@saveandsmile.pk', hash]
      )
    } else if (!staffCheck.rows[0].username || !staffCheck.rows[0].password_initialized) {
      const hash = await bcrypt.hash('Save&smile321', 10)
      await db.query(
        `UPDATE staff_accounts
         SET username = 'admin',
             password_hash = $1,
             is_active = true,
             password_initialized = true,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [hash, staffCheck.rows[0].id]
      )
    }

    // Seed default site_settings row id=1 if missing
    const settingsCheck = await db.query('SELECT id FROM site_settings WHERE id = 1')
    if (settingsCheck.rows.length === 0) {
      await db.query(
        `INSERT INTO site_settings (
          id, brand_name, brand_tagline, logo_url,
          announcement_enabled, announcement_text, announcement_phone, announcement_link,
          theme_primary, theme_secondary, theme_accent,
          show_search, show_phone, show_wishlist, show_account, show_cart,
          header_nav_json
        ) VALUES (
          1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb
        ) ON CONFLICT (id) DO NOTHING`,
        [
          DEFAULT_SITE_SETTINGS.brandName,
          DEFAULT_SITE_SETTINGS.brandTagline,
          DEFAULT_SITE_SETTINGS.logoUrl,
          DEFAULT_SITE_SETTINGS.announcementEnabled,
          DEFAULT_SITE_SETTINGS.announcementText,
          DEFAULT_SITE_SETTINGS.announcementPhone,
          DEFAULT_SITE_SETTINGS.announcementLink,
          DEFAULT_SITE_SETTINGS.themePrimary,
          DEFAULT_SITE_SETTINGS.themeSecondary,
          DEFAULT_SITE_SETTINGS.themeAccent,
          DEFAULT_SITE_SETTINGS.showSearch,
          DEFAULT_SITE_SETTINGS.showPhone,
          DEFAULT_SITE_SETTINGS.showWishlist,
          DEFAULT_SITE_SETTINGS.showAccount,
          DEFAULT_SITE_SETTINGS.showCart,
          JSON.stringify(DEFAULT_NAV_LINKS),
        ]
      )
    }

    return true
  })().catch((err) => {
    schemaReadyPromise = null
    throw err
  })

  return schemaReadyPromise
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
    updatedAt: row.updated_at,
  }
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!token) return res.status(401).json({ error: 'Authentication required' })
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator privileges required' })
    }
    req.user = decoded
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

// ── Auth Routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, email, password } = req.body || {}
    const identifier = String(username || email || '').trim().toLowerCase()
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username and password are required.' })
    }

    const db = getPool()
    if (db) {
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
    }

    // Fallback when DATABASE_URL is not configured locally
    if ((identifier === 'admin' || identifier === 'admin@saveandsmile.pk') && password === DEFAULT_ADMIN_PASSWORD) {
      const token = jwt.sign(
        { id: 1, username: 'admin', email: 'admin@saveandsmile.pk', role: 'admin', name: 'Store Administrator' },
        JWT_SECRET,
        { expiresIn: '7d' }
      )
      return res.json({
        token,
        user: { id: 1, name: 'Store Administrator', username: 'admin', email: 'admin@saveandsmile.pk', role: 'admin' },
      })
    }
    return res.status(401).json({ error: 'Invalid username or password.' })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/me', requireAdmin, (req, res) => {
  return res.json({ user: req.user })
})

// ── Site / Header Settings Routes ────────────────────────────────────────────
app.get('/api/site-settings', async (req, res) => {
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

app.put('/api/site-settings', requireAdmin, async (req, res) => {
  try {
    const body = req.body || {}
    const db = getPool()
    if (!db) {
      return res.status(503).json({ error: 'Database not configured.' })
    }
    await ensureSchema()

    const navLinks = Array.isArray(body.navLinks) ? body.navLinks : DEFAULT_NAV_LINKS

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
      ]
    )

    return res.json(mapSettingsRow(result.rows[0]))
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// Local development server
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3001
  app.listen(PORT, () => {
    console.log(`Save & Smile API listening on http://localhost:${PORT}`)
  })
}

export default app
