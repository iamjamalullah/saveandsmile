import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'
import { SiteSettingsProvider } from './context/SiteSettingsContext'
import { StoreProvider, useStore } from './context/StoreContext'
import Header from './components/Header'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import QuickViewModal from './components/QuickViewModal'
import QuickAddModal from './components/QuickAddModal'
import HomePage from './pages/HomePage'
import CatalogPage from './pages/CatalogPage'
import ProductDetailPage from './pages/ProductDetailPage'
import CheckoutPage from './pages/CheckoutPage'
import AccountPage from './pages/AccountPage'
import AdminPage from './pages/AdminPage'
import {
  CategoriesPage,
  WishlistPage,
  WholesalePage,
  ReviewsPage,
  ContactPage,
  TrackOrderPage,
  CmsPolicyPage,
} from './pages/StorePages'
import './styles/storefront.css'

function StorefrontLayout() {
  const { cartCount, wishlist, categories, toast } = useStore()
  return (
    <>
      <Header
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        categories={categories}
      />
      <Outlet />
      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <QuickAddModal />
      {toast && <div className="ss-toast">{toast.message}</div>}
    </>
  )
}

export default function App() {
  return (
    <SiteSettingsProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/admina" element={<AdminPage />} />
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<CatalogPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/category/:slug" element={<CatalogPage />} />
              <Route path="/collection/:slug" element={<CatalogPage isCollection />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CheckoutPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/wholesale" element={<WholesalePage />} />
              <Route path="/reviews" element={<ReviewsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/page/:slug" element={<CmsPolicyPage />} />
              <Route path="*" element={<HomePage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </SiteSettingsProvider>
  )
}
