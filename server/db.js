import bcrypt from 'bcryptjs'
import { Pool } from 'pg'

export const DEFAULT_NAV_LINKS = [
  { label: 'Home', to: '/', enabled: true },
  { label: 'All Products', to: '/shop', enabled: true },
  { label: 'Product Categories', to: '/categories', hasDropdown: true, enabled: true },
  { label: 'Wholesale & Bulk Buying', to: '/wholesale', enabled: true },
  { label: 'Reviews', to: '/reviews', enabled: true },
  { label: 'Contact Us', to: '/contact', enabled: true },
]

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

export const DEFAULT_SITE_SETTINGS = {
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
  heroConfig: DEFAULT_HERO_CONFIG,
  categorySliderConfig: DEFAULT_CATEGORY_SLIDER_CONFIG,
  footer: {
    aboutText: 'Save & Smile is your trusted destination for smart gadgets, home organizers, lifestyle essentials, and wholesale deals across Pakistan.',
    address: 'Lahore, Pakistan — Nationwide Cash on Delivery',
    email: 'support@saveandsmile.pk',
    phone: '0321-8273588',
    whatsapp: 'https://wa.me/923218273588',
    copyright: '© 2026 Save & Smile. All rights reserved.',
  },
}

let pool = null
export function getPool() {
  if (!pool && process.env.DATABASE_URL) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 8,
    })
  }
  return pool
}

let schemaReadyPromise = null
export async function ensureSchema() {
  const db = getPool()
  if (!db) return false
  if (schemaReadyPromise) return schemaReadyPromise

  schemaReadyPromise = (async () => {
    await db.query(`
      CREATE TABLE IF NOT EXISTS staff_accounts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        username VARCHAR(80) UNIQUE,
        email VARCHAR(160) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(40) NOT NULL DEFAULT 'admin',
        is_active BOOLEAN NOT NULL DEFAULT true,
        password_initialized BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE staff_accounts ADD COLUMN IF NOT EXISTS username VARCHAR(80);
      ALTER TABLE staff_accounts ADD COLUMN IF NOT EXISTS password_initialized BOOLEAN NOT NULL DEFAULT false;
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
        footer_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        hero_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        category_slider_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS footer_json JSONB NOT NULL DEFAULT '{}'::jsonb;
      ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS hero_config_json JSONB NOT NULL DEFAULT '{}'::jsonb;
      ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS category_slider_json JSONB NOT NULL DEFAULT '{}'::jsonb;
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS hero_slides (
        id SERIAL PRIMARY KEY,
        label VARCHAR(120) DEFAULT '',
        title VARCHAR(255) NOT NULL DEFAULT '',
        subtitle TEXT DEFAULT '',
        primary_cta_text VARCHAR(80) DEFAULT 'Shop Now',
        primary_cta_url VARCHAR(500) DEFAULT '/shop',
        secondary_cta_text VARCHAR(80) DEFAULT '',
        secondary_cta_url VARCHAR(500) DEFAULT '/categories',
        desktop_image VARCHAR(600) NOT NULL DEFAULT '',
        tablet_image VARCHAR(600) DEFAULT '',
        mobile_image VARCHAR(600) DEFAULT '',
        overlay_type VARCHAR(40) DEFAULT 'gradient',
        overlay_opacity NUMERIC(3,2) DEFAULT 0.45,
        animation_style VARCHAR(40) DEFAULT 'fade-up',
        duration_ms INTEGER DEFAULT 5200,
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,
        status VARCHAR(20) NOT NULL DEFAULT 'published',
        publish_at TIMESTAMP DEFAULT NULL,
        expire_at TIMESTAMP DEFAULT NULL,
        config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS label VARCHAR(120) DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS subtitle TEXT DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS primary_cta_text VARCHAR(80) DEFAULT 'Shop Now';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS primary_cta_url VARCHAR(500) DEFAULT '/shop';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS secondary_cta_text VARCHAR(80) DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS secondary_cta_url VARCHAR(500) DEFAULT '/categories';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS desktop_image VARCHAR(600) NOT NULL DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS tablet_image VARCHAR(600) DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS mobile_image VARCHAR(600) DEFAULT '';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS overlay_type VARCHAR(40) DEFAULT 'gradient';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS overlay_opacity NUMERIC(3,2) DEFAULT 0.45;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS animation_style VARCHAR(40) DEFAULT 'fade-up';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS duration_ms INTEGER DEFAULT 5200;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'published';
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS publish_at TIMESTAMP DEFAULT NULL;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS expire_at TIMESTAMP DEFAULT NULL;
      ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS config_json JSONB NOT NULL DEFAULT '{}'::jsonb;
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(140) NOT NULL,
        slug VARCHAR(160) UNIQUE NOT NULL,
        parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        description TEXT DEFAULT '',
        image_url VARCHAR(600) DEFAULT '',
        banner_url VARCHAR(600) DEFAULT '',
        is_featured BOOLEAN NOT NULL DEFAULT false,
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,
        custom_url VARCHAR(500) DEFAULT '',
        image_position VARCHAR(40) DEFAULT 'center center',
        status VARCHAR(20) NOT NULL DEFAULT 'published',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id INTEGER;
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url VARCHAR(600) DEFAULT '';
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS banner_url VARCHAR(600) DEFAULT '';
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS custom_url VARCHAR(500) DEFAULT '';
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_position VARCHAR(40) DEFAULT 'center center';
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'published';
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        sku VARCHAR(100) DEFAULT '',
        barcode VARCHAR(100) DEFAULT '',
        brand VARCHAR(120) DEFAULT 'Save & Smile',
        price NUMERIC(12,2) NOT NULL DEFAULT 0,
        compare_at_price NUMERIC(12,2) DEFAULT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        low_stock_threshold INTEGER NOT NULL DEFAULT 5,
        short_description TEXT DEFAULT '',
        description TEXT DEFAULT '',
        specifications_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        video_url VARCHAR(600) DEFAULT '',
        variants_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_featured BOOLEAN NOT NULL DEFAULT false,
        is_trending BOOLEAN NOT NULL DEFAULT false,
        is_bestseller BOOLEAN NOT NULL DEFAULT false,
        is_new BOOLEAN NOT NULL DEFAULT true,
        is_flash_sale BOOLEAN NOT NULL DEFAULT false,
        flash_sale_end TIMESTAMP DEFAULT NULL,
        rating NUMERIC(3,2) DEFAULT 5.0,
        review_count INTEGER DEFAULT 0,
        seo_title VARCHAR(255) DEFAULT '',
        seo_description TEXT DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE products ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
      ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(100) DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS barcode VARCHAR(100) DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS brand VARCHAR(120) DEFAULT 'Save & Smile';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price NUMERIC(12,2) DEFAULT NULL;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS short_description TEXT DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS specifications_json JSONB NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS images_json JSONB NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS video_url VARCHAR(600) DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS variants_json JSONB NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_trending BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new BOOLEAN NOT NULL DEFAULT true;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_flash_sale BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS flash_sale_end TIMESTAMP DEFAULT NULL;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2) DEFAULT 5.0;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title VARCHAR(255) DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description TEXT DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'published';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_exclusive BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS fabric_info TEXT DEFAULT '';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS size_guide_url VARCHAR(600) DEFAULT '';
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS product_collections (
        id SERIAL PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        slug VARCHAR(180) UNIQUE NOT NULL,
        description TEXT DEFAULT '',
        banner_url VARCHAR(600) DEFAULT '',
        sort_order INTEGER DEFAULT 0,
        status VARCHAR(20) NOT NULL DEFAULT 'published',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS collection_products (
        collection_id INTEGER REFERENCES product_collections(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        sort_order INTEGER DEFAULT 0,
        PRIMARY KEY (collection_id, product_id)
      );
      CREATE TABLE IF NOT EXISTS product_colors (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        hex_code VARCHAR(20) DEFAULT '#000000',
        price_override NUMERIC(12,2) DEFAULT NULL,
        images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE IF NOT EXISTS product_designs (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name VARCHAR(140) NOT NULL,
        code VARCHAR(60) DEFAULT '',
        thumbnail_url VARCHAR(600) DEFAULT '',
        description TEXT DEFAULT '',
        price_override NUMERIC(12,2) DEFAULT NULL,
        images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE IF NOT EXISTS product_sizes (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name VARCHAR(60) NOT NULL,
        price_adjustment NUMERIC(12,2) NOT NULL DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE IF NOT EXISTS product_variants (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        color_id INTEGER REFERENCES product_colors(id) ON DELETE CASCADE,
        design_id INTEGER REFERENCES product_designs(id) ON DELETE CASCADE,
        size_id INTEGER REFERENCES product_sizes(id) ON DELETE CASCADE,
        sku VARCHAR(120) DEFAULT '',
        price NUMERIC(12,2) NOT NULL DEFAULT 0,
        compare_at_price NUMERIC(12,2) DEFAULT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        image_url VARCHAR(600) DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);
      CREATE INDEX IF NOT EXISTS idx_product_colors_product ON product_colors(product_id);
      CREATE INDEX IF NOT EXISTS idx_product_designs_product ON product_designs(product_id);
      CREATE INDEX IF NOT EXISTS idx_product_sizes_product ON product_sizes(product_id);
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS product_categories (
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
        PRIMARY KEY (product_id, category_id)
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        customer_name VARCHAR(120) NOT NULL,
        rating INTEGER NOT NULL DEFAULT 5,
        comment TEXT NOT NULL,
        is_featured BOOLEAN NOT NULL DEFAULT false,
        is_approved BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT true;
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id SERIAL PRIMARY KEY,
        code VARCHAR(60) UNIQUE NOT NULL,
        discount_type VARCHAR(20) NOT NULL DEFAULT 'percent',
        discount_value NUMERIC(10,2) NOT NULL DEFAULT 0,
        min_order NUMERIC(10,2) NOT NULL DEFAULT 0,
        max_uses INTEGER DEFAULT NULL,
        used_count INTEGER NOT NULL DEFAULT 0,
        expires_at TIMESTAMP DEFAULT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(140) NOT NULL,
        email VARCHAR(160) UNIQUE NOT NULL,
        phone VARCHAR(40) DEFAULT '',
        password_hash VARCHAR(255) NOT NULL,
        city VARCHAR(100) DEFAULT '',
        address TEXT DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_number VARCHAR(40) UNIQUE NOT NULL,
        customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
        customer_name VARCHAR(140) NOT NULL,
        customer_email VARCHAR(160) DEFAULT '',
        customer_phone VARCHAR(40) NOT NULL,
        city VARCHAR(100) NOT NULL,
        address TEXT NOT NULL,
        delivery_method VARCHAR(60) DEFAULT 'Standard COD',
        payment_method VARCHAR(60) DEFAULT 'Cash on Delivery',
        payment_status VARCHAR(40) DEFAULT 'Pending',
        order_status VARCHAR(40) DEFAULT 'Pending',
        subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
        discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
        shipping_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
        total NUMERIC(12,2) NOT NULL DEFAULT 0,
        coupon_code VARCHAR(60) DEFAULT '',
        notes TEXT DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        variant_id INTEGER DEFAULT NULL,
        sku VARCHAR(120) DEFAULT '',
        color_name VARCHAR(100) DEFAULT '',
        design_name VARCHAR(140) DEFAULT '',
        size_name VARCHAR(60) DEFAULT '',
        selected_image VARCHAR(600) DEFAULT '',
        product_name VARCHAR(255) NOT NULL,
        variant_label VARCHAR(160) DEFAULT '',
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
        line_total NUMERIC(12,2) NOT NULL DEFAULT 0
      );
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_id INTEGER DEFAULT NULL;
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS sku VARCHAR(120) DEFAULT '';
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS color_name VARCHAR(100) DEFAULT '';
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS design_name VARCHAR(140) DEFAULT '';
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS size_name VARCHAR(60) DEFAULT '';
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS selected_image VARCHAR(600) DEFAULT '';
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id SERIAL PRIMARY KEY,
        email VARCHAR(160) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await db.query(`
      CREATE TABLE IF NOT EXISTS cms_pages (
        slug VARCHAR(100) PRIMARY KEY,
        title VARCHAR(180) NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        meta_description TEXT DEFAULT '',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    // Seed default admin once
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

    // Seed default site_settings row id=1
    const settingsCheck = await db.query('SELECT id FROM site_settings WHERE id = 1')
    if (settingsCheck.rows.length === 0) {
      await db.query(
        `INSERT INTO site_settings (
          id, brand_name, brand_tagline, logo_url,
          announcement_enabled, announcement_text, announcement_phone, announcement_link,
          theme_primary, theme_secondary, theme_accent,
          show_search, show_phone, show_wishlist, show_account, show_cart,
          header_nav_json, footer_json
        ) VALUES (
          1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb, $17::jsonb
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
          JSON.stringify(DEFAULT_SITE_SETTINGS.footer),
        ]
      )
    }

    // Seed default CMS policy pages if missing
    const defaultPages = [
      ['about-us', 'About Save & Smile', 'Save & Smile brings smart gadgets, home organizers, and everyday lifestyle essentials across Pakistan with Cash on Delivery and quality assurance.'],
      ['privacy-policy', 'Privacy Policy', 'We respect your privacy and protect your personal contact and shipping details strictly for order fulfillment and customer support.'],
      ['terms-conditions', 'Terms & Conditions', 'Orders are confirmed via phone or WhatsApp before dispatch. Prices are listed in PKR.'],
      ['shipping-policy', 'Shipping Policy', 'Nationwide delivery across Pakistan within 2-5 working days. Cash on Delivery available.'],
      ['return-policy', 'Return & Refund Policy', '7-day easy replacement or return on damaged or defective items with unboxing proof.'],
    ]
    for (const [slug, title, content] of defaultPages) {
      await db.query(
        `INSERT INTO cms_pages (slug, title, content) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
        [slug, title, content]
      )
    }

    return true
  })().catch((err) => {
    schemaReadyPromise = null
    throw err
  })

  return schemaReadyPromise
}
