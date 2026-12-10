import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Header from './components/Header'

function StagePlaceholder({ title }) {
  return (
    <main className="ss-stage-placeholder">
      <div className="ss-stage-card">
        <h2>{title}</h2>
        <p>Header is ready and live. Ready for the next section whenever you say!</p>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Header cartCount={0} wishlistCount={0} categories={[]} />
      <Routes>
        <Route path="/" element={<StagePlaceholder title="Save & Smile — Fresh Build" />} />
        <Route path="*" element={<StagePlaceholder title="Save & Smile — Page" />} />
      </Routes>
    </BrowserRouter>
  )
}
