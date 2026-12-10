-- Save & Smile — Clean PostgreSQL Schema (Built from Scratch)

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
