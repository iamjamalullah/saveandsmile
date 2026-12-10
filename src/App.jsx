import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { SiteSettingsProvider } from './context/SiteSettingsContext'
import Header from './components/Header'
import AdminPage from './pages/AdminPage'

function StorefrontShell({ title }) {
  return (
    <>
      <Header cartCount={0} wishlistCount={0} categories={[]} />
      <main className="ss-stage-placeholder">
        <div className="ss-stage-card">
          <h2>{title}</h2>
          <p>Header &amp; Theme are live and connected to PostgreSQL. Ready for the next section whenever you say!</p>
        </div>
      </main>
    </>
  )
}

export default function App() {
  return (
    <SiteSettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admina" element={<AdminPage />} />
          <Route path="/" element={<StorefrontShell title="Save & Smile — Fresh Build" />} />
          <Route path="*" element={<StorefrontShell title="Save & Smile — Page" />} />
        </Routes>
      </BrowserRouter>
    </SiteSettingsProvider>
  )
}
