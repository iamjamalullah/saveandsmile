import { createContext, useCallback, useContext, useEffect, useState } from 'react'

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
  navLinks: [
    { label: 'Home', to: '/', enabled: true },
    { label: 'All Products', to: '/shop', enabled: true },
    { label: 'Product Categories', to: '/categories', hasDropdown: true, enabled: true },
    { label: 'Wholesale & Bulk Buying', to: '/wholesale', enabled: true },
    { label: 'Reviews', to: '/reviews', enabled: true },
    { label: 'Contact Us', to: '/contact', enabled: true },
  ],
}

const SiteSettingsContext = createContext({
  settings: DEFAULT_SITE_SETTINGS,
  loading: false,
  refreshSettings: async () => {},
  setSettings: () => {},
})

function applyThemeVars(s) {
  if (typeof document === 'undefined' || !s) return
  const root = document.documentElement
  root.style.setProperty('--ss-theme-primary', s.themePrimary || '#015f63')
  root.style.setProperty('--ss-theme-secondary', s.themeSecondary || '#0bb5a6')
  root.style.setProperty('--ss-theme-accent', s.themeAccent || '#7ba62d')
}

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS)
  const [loading, setLoading] = useState(true)

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/site-settings')
      if (!res.ok) throw new Error('Failed to fetch site settings')
      const data = await res.json()
      const merged = { ...DEFAULT_SITE_SETTINGS, ...data }
      setSettings(merged)
      applyThemeVars(merged)
    } catch {
      applyThemeVars(DEFAULT_SITE_SETTINGS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    applyThemeVars(DEFAULT_SITE_SETTINGS)
    refreshSettings()
  }, [refreshSettings])

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, refreshSettings, setSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  )
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext)
}
