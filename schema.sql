-- Save & Smile — Enterprise E-Commerce PostgreSQL Schema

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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS product_categories (
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, category_id)
);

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

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(255) NOT NULL,
  variant_label VARCHAR(160) DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id SERIAL PRIMARY KEY,
  email VARCHAR(160) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cms_pages (
  slug VARCHAR(100) PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  meta_description TEXT DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
