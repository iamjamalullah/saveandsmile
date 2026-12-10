import { useState } from 'react'
import { Plus, Trash2, Copy, Edit3, Save, Send, Wand2, Layers } from 'lucide-react'
import { uploadWebpToBackend } from '../../utils/webp'

const EMPTY_PRODUCT = {
  id: null,
  name: '',
  sku: '',
  brand: 'Save & Smile',
  price: '',
  compareAtPrice: '',
  stock: 10,
  shortDescription: '',
  description: '',
  fabricInfo: '',
  sizeGuideUrl: '',
  images: [],
  categoryIds: [],
  collectionIds: [],
  colors: [],
  designs: [],
  sizes: [],
  combinations: [],
  isFeatured: true,
  isTrending: false,
  isBestseller: false,
  isNew: true,
  isFlashSale: false,
  isExclusive: false,
  status: 'published',
  isActive: true,
}

export default function ProductVariationManager({
  products = [],
  categories = [],
  collections = [],
  token,
  authFetch,
  onReload,
  notify,
}) {
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [showEditor, setShowEditor] = useState(false)
  const [editorTab, setEditorTab] = useState('general') // general | colors | designs | sizes | matrix
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [bulkPrice, setBulkPrice] = useState('')
  const [bulkStock, setBulkStock] = useState('')
  const [matrixFilter, setMatrixFilter] = useState('')

  const handleUpload = async (file, onDone) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadWebpToBackend(file, 'products', token, 1200)
      onDone(url)
      notify('Image converted to WebP and uploaded!')
    } catch (err) {
      notify(err.message, true)
    } finally {
      setUploading(false)
    }
  }

  const openEdit = (p) => {
    setForm({
      ...EMPTY_PRODUCT,
      ...p,
      colors: (p.colors || []).map((c) => ({ ...c, tempId: String(c.id) })),
      designs: (p.designs || []).map((d) => ({ ...d, tempId: String(d.id) })),
      sizes: (p.sizes || []).map((s) => ({ ...s, tempId: String(s.id) })),
      combinations: (p.combinations || []).map((v) => ({
        ...v,
        colorId: v.colorId ? String(v.colorId) : '',
        designId: v.designId ? String(v.designId) : '',
        sizeId: v.sizeId ? String(v.sizeId) : '',
      })),
    })
    setEditorTab('general')
    setShowEditor(true)
  }

  const addColor = () => {
    const tempId = `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    setForm((p) => ({
      ...p,
      colors: [...p.colors, { tempId, name: 'New Color', hexCode: '#015f63', priceOverride: '', images: [], isActive: true }],
    }))
  }

  const addDesign = () => {
    const tempId = `d_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    setForm((p) => ({
      ...p,
      designs: [...p.designs, { tempId, name: `Design 0${p.designs.length + 1}`, code: `D0${p.designs.length + 1}`, thumbnailUrl: '', description: '', priceOverride: '', images: [], isActive: true }],
    }))
  }

  const addSize = (name = 'M') => {
    const tempId = `s_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    setForm((p) => ({
      ...p,
      sizes: [...p.sizes, { tempId, name, priceAdjustment: 0, isActive: true }],
    }))
  }

  const generateMatrix = () => {
    const cList = form.colors.length ? form.colors : [{ tempId: '', name: '' }]
    const dList = form.designs.length ? form.designs : [{ tempId: '', name: '' }]
    const sList = form.sizes.length ? form.sizes : [{ tempId: '', name: '' }]

    const nextCombos = []
    let counter = 1
    for (const d of dList) {
      for (const c of cList) {
        for (const s of sList) {
          const dKey = String(d.id || d.tempId || '')
          const cKey = String(c.id || c.tempId || '')
          const sKey = String(s.id || s.tempId || '')
          const existing = form.combinations.find(
            (v) => String(v.designId || '') === dKey && String(v.colorId || '') === cKey && String(v.sizeId || '') === sKey
          )
          const basePrice =
            c.priceOverride !== '' && c.priceOverride !== null && c.priceOverride !== undefined
              ? Number(c.priceOverride)
              : d.priceOverride !== '' && d.priceOverride !== null && d.priceOverride !== undefined
              ? Number(d.priceOverride)
              : Number(form.price || 0)
          const computedPrice = basePrice + Number(s.priceAdjustment || 0)

          nextCombos.push(
            existing || {
              colorId: cKey,
              designId: dKey,
              sizeId: sKey,
              colorName: c.name,
              designName: d.name,
              sizeName: s.name,
              sku: `${form.sku || 'SS'}-${String(counter).padStart(3, '0')}`,
              price: computedPrice,
              compareAtPrice: form.compareAtPrice || '',
              stock: Number(form.stock || 10),
              imageUrl: c.images?.[0] || d.images?.[0] || '',
              isActive: true,
            }
          )
          counter++
        }
      }
    }
    setForm((p) => ({ ...p, combinations: nextCombos }))
    notify(`Generated ${nextCombos.length} variation combination(s)!`)
  }

  const handleSave = async (targetStatus) => {
    if (!form.name.trim()) {
      notify('Product name is required.', true)
      return
    }
    setSaving(true)
    try {
      const payload = { ...form, status: targetStatus }
      if (form.id) {
        await authFetch(`/api/products/${form.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        notify(targetStatus === 'published' ? 'Product & variations published live!' : 'Product saved as draft.')
      } else {
        await authFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) })
        notify(targetStatus === 'published' ? 'Product & variations created and published live!' : 'Product saved as draft.')
      }
      setShowEditor(false)
      setForm(EMPTY_PRODUCT)
      await onReload()
    } catch (err) {
      notify(err.message, true)
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async (id) => {
    try {
      await authFetch(`/api/products/${id}/duplicate`, { method: 'POST' })
      await onReload()
      notify('Product duplicated as draft!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDelete = async (id) => {
    try {
      await authFetch(`/api/products/${id}`, { method: 'DELETE' })
      await onReload()
      notify('Product deleted permanently.')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const getLabel = (list, key) => {
    if (!key) return '—'
    const found = list.find((x) => String(x.id || x.tempId) === String(key))
    return found ? found.name : '—'
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Product Catalog List */}
      <section className="ss-admin-card">
        <div className="ss-admin-header-row" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Products &amp; Variable Inventory ({products.length})</h3>
            <small style={{ color: '#64748b' }}>Create products with independent Colors, Designs, Sizes, Pricing, and Combination Stock.</small>
          </div>
          <button
            type="button"
            className="ss-btn-primary"
            onClick={() => { setForm(EMPTY_PRODUCT); setEditorTab('general'); setShowEditor(true) }}
          >
            <Plus size={16} /> Add Variable Product
          </button>
        </div>

        {products.length === 0 ? (
          <p style={{ color: '#64748b' }}>No products yet. Click &quot;Add Variable Product&quot; to begin.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {products.map((p) => (
              <div key={p.id} className="ss-toggle-row" style={{ flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img src={p.images?.[0] || p.colors?.[0]?.images?.[0] || '/images/logo.png'} alt="" style={{ width: 48, height: 60, borderRadius: 8, objectFit: 'cover', background: '#f1f5f9' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      PKR {Number(p.price).toLocaleString()} · Total Stock: {p.stock} · {p.colors?.length || 0} Colors · {p.designs?.length || 0} Designs · {p.combinations?.length || 0} Variants
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="ss-btn-outline" onClick={() => openEdit(p)}><Edit3 size={14} /> Edit</button>
                  <button type="button" className="ss-btn-outline" onClick={() => handleDuplicate(p.id)} title="Duplicate"><Copy size={14} /></button>
                  <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDelete(p.id)} title="Delete"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Product + Variation Studio */}
      {showEditor && (
        <section className="ss-admin-card" style={{ border: '2px solid #0bb5a6' }}>
          <div className="ss-admin-header-row">
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>{form.id ? `Editing: ${form.name}` : 'Create Variable Product'}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                ['general', '1. General & Badges'],
                ['colors', `2. Colors (${form.colors.length})`],
                ['designs', `3. Designs (${form.designs.length})`],
                ['sizes', `4. Sizes (${form.sizes.length})`],
                ['matrix', `5. Variation Matrix (${form.combinations.length})`],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEditorTab(id)}
                  className={editorTab === id ? 'ss-btn-primary' : 'ss-btn-outline'}
                  style={{ padding: '7px 12px', fontSize: 12.5 }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: GENERAL */}
          {editorTab === 'general' && (
            <div className="ss-admin-grid">
              <div>
                <div className="ss-field"><label>Product Name *</label><input className="ss-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div className="ss-field"><label>Default Price (PKR)</label><input type="number" className="ss-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                  <div className="ss-field"><label>Original Price</label><input type="number" className="ss-input" value={form.compareAtPrice || ''} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} /></div>
                  <div className="ss-field"><label>Base Stock</label><input type="number" className="ss-input" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="ss-field"><label>Base SKU</label><input className="ss-input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
                  <div className="ss-field"><label>Brand / Subtitle</label><input className="ss-input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
                </div>
                <div className="ss-field"><label>Short Description</label><input className="ss-input" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} /></div>
                <div className="ss-field"><label>Full Description</label><textarea className="ss-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="ss-field"><label>Fabric &amp; Material Info</label><input className="ss-input" value={form.fabricInfo} onChange={(e) => setForm({ ...form, fabricInfo: e.target.value })} placeholder="e.g. 100% Swiss Voile Lawn with Chiffon Dupatta" /></div>
              </div>

              <div>
                <div className="ss-field">
                  <label>Default Product Images (Auto WebP)</label>
                  <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0], (url) => setForm((p) => ({ ...p, images: [...p.images, url] })))} />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {form.images.map((im, i) => (
                      <div key={i} style={{ position: 'relative' }}>
                        <img src={im} alt="" style={{ width: 52, height: 66, borderRadius: 6, objectFit: 'cover' }} />
                        <button type="button" onClick={() => setForm((p) => ({ ...p, images: p.images.filter((_, idx) => idx !== i) }))} style={{ position: 'absolute', top: -4, right: -4, width: 18, height: 18, borderRadius: '50%', border: 'none', background: '#dc2626', color: '#fff', fontSize: 10, cursor: 'pointer' }}>×</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ss-field">
                  <label>Size Guide Image (Optional WebP)</label>
                  <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0], (url) => setForm((p) => ({ ...p, sizeGuideUrl: url })))} />
                </div>

                <div className="ss-field">
                  <label>Categories (Multi-select)</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {categories.map((c) => (
                      <label key={c.id} style={{ fontSize: 12.5, display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={(e) => setForm((p) => ({ ...p, categoryIds: e.target.checked ? [...p.categoryIds, c.id] : p.categoryIds.filter((id) => id !== c.id) }))} />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="ss-field">
                  <label>Collections</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {collections.map((c) => (
                      <label key={c.id} style={{ fontSize: 12.5, display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <input type="checkbox" checked={form.collectionIds.includes(c.id)} onChange={(e) => setForm((p) => ({ ...p, collectionIds: e.target.checked ? [...p.collectionIds, c.id] : p.collectionIds.filter((id) => id !== c.id) }))} />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="ss-field">
                  <label>Badges &amp; Visibility</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5 }}>
                    {[['isNew', 'NEW'], ['isBestseller', 'BESTSELLER'], ['isExclusive', 'EXCLUSIVE'], ['isFlashSale', 'FLASH SALE'], ['isTrending', 'TRENDING'], ['isFeatured', 'FEATURED']].map(([k, lbl]) => (
                      <label key={k} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} /> {lbl}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COLORS */}
          {editorTab === 'colors' && (
            <div>
              <button type="button" className="ss-btn-primary" style={{ marginBottom: 14 }} onClick={addColor}><Plus size={15} /> Add Color Variation</button>
              <div className="ss-admin-grid">
                {form.colors.map((c, idx) => (
                  <div key={c.tempId || c.id || idx} className="ss-admin-card">
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <input className="ss-input" placeholder="Color Name (e.g. Maroon)" value={c.name} onChange={(e) => setForm((p) => ({ ...p, colors: p.colors.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} />
                      <input type="color" value={c.hexCode || '#000000'} onChange={(e) => setForm((p) => ({ ...p, colors: p.colors.map((x, i) => i === idx ? { ...x, hexCode: e.target.value } : x) }))} style={{ width: 48, height: 38, padding: 2 }} />
                      <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => setForm((p) => ({ ...p, colors: p.colors.filter((_, i) => i !== idx) }))}><Trash2 size={14} /></button>
                    </div>
                    <div className="ss-field">
                      <label>Color Price Override (Optional PKR)</label>
                      <input type="number" className="ss-input" value={c.priceOverride ?? ''} onChange={(e) => setForm((p) => ({ ...p, colors: p.colors.map((x, i) => i === idx ? { ...x, priceOverride: e.target.value } : x) }))} />
                    </div>
                    <div className="ss-field">
                      <label>Upload Color-Specific Images (Auto WebP)</label>
                      <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0], (url) => setForm((p) => ({ ...p, colors: p.colors.map((x, i) => i === idx ? { ...x, images: [...(x.images || []), url] } : x) })))} />
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                        {(c.images || []).map((im, ii) => (
                          <img key={ii} src={im} alt="" style={{ width: 42, height: 54, borderRadius: 6, objectFit: 'cover' }} />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: DESIGNS */}
          {editorTab === 'designs' && (
            <div>
              <button type="button" className="ss-btn-primary" style={{ marginBottom: 14 }} onClick={addDesign}><Plus size={15} /> Add Design / Pattern</button>
              <div className="ss-admin-grid">
                {form.designs.map((d, idx) => (
                  <div key={d.tempId || d.id || idx} className="ss-admin-card">
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <input className="ss-input" placeholder="Design Name" value={d.name} onChange={(e) => setForm((p) => ({ ...p, designs: p.designs.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} />
                      <input className="ss-input" style={{ width: 90 }} placeholder="Code" value={d.code || ''} onChange={(e) => setForm((p) => ({ ...p, designs: p.designs.map((x, i) => i === idx ? { ...x, code: e.target.value } : x) }))} />
                      <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => setForm((p) => ({ ...p, designs: p.designs.filter((_, i) => i !== idx) }))}><Trash2 size={14} /></button>
                    </div>
                    <div className="ss-field">
                      <label>Design Price Override (Optional PKR)</label>
                      <input type="number" className="ss-input" value={d.priceOverride ?? ''} onChange={(e) => setForm((p) => ({ ...p, designs: p.designs.map((x, i) => i === idx ? { ...x, priceOverride: e.target.value } : x) }))} />
                    </div>
                    <div className="ss-field">
                      <label>Design Thumbnail (Auto WebP)</label>
                      <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0], (url) => setForm((p) => ({ ...p, designs: p.designs.map((x, i) => i === idx ? { ...x, thumbnailUrl: url } : x) })))} />
                    </div>
                    <div className="ss-field">
                      <label>Design Gallery Images (Auto WebP)</label>
                      <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0], (url) => setForm((p) => ({ ...p, designs: p.designs.map((x, i) => i === idx ? { ...x, images: [...(x.images || []), url] } : x) })))} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SIZES */}
          {editorTab === 'sizes' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'].map((sz) => (
                  <button key={sz} type="button" className="ss-btn-outline" onClick={() => addSize(sz)}>+ {sz}</button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {form.sizes.map((s, idx) => (
                  <div key={s.tempId || s.id || idx} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input className="ss-input" style={{ maxWidth: 160 }} value={s.name} onChange={(e) => setForm((p) => ({ ...p, sizes: p.sizes.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) }))} />
                    <input type="number" className="ss-input" style={{ maxWidth: 180 }} placeholder="Price adjustment (PKR)" value={s.priceAdjustment} onChange={(e) => setForm((p) => ({ ...p, sizes: p.sizes.map((x, i) => i === idx ? { ...x, priceAdjustment: Number(e.target.value) } : x) }))} />
                    <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => setForm((p) => ({ ...p, sizes: p.sizes.filter((_, i) => i !== idx) }))}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: VARIATION MATRIX */}
          {editorTab === 'matrix' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
                <button type="button" className="ss-btn-primary" onClick={generateMatrix}><Wand2 size={15} /> Auto-Generate Combinations</button>
                <input className="ss-input" style={{ maxWidth: 180 }} placeholder="Filter SKU..." value={matrixFilter} onChange={(e) => setMatrixFilter(e.target.value)} />
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="number" className="ss-input" style={{ width: 110 }} placeholder="Bulk Price" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} />
                  <button type="button" className="ss-btn-outline" onClick={() => { if (!bulkPrice) return; setForm((p) => ({ ...p, combinations: p.combinations.map((v) => ({ ...v, price: Number(bulkPrice) })) })) }}>Apply Price</button>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="number" className="ss-input" style={{ width: 110 }} placeholder="Bulk Stock" value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} />
                  <button type="button" className="ss-btn-outline" onClick={() => { if (bulkStock === '') return; setForm((p) => ({ ...p, combinations: p.combinations.map((v) => ({ ...v, stock: Number(bulkStock) })) })) }}>Apply Stock</button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
                      <th style={{ padding: 8 }}>Design</th>
                      <th style={{ padding: 8 }}>Color</th>
                      <th style={{ padding: 8 }}>Size</th>
                      <th style={{ padding: 8 }}>SKU</th>
                      <th style={{ padding: 8 }}>Price (PKR)</th>
                      <th style={{ padding: 8 }}>Stock</th>
                      <th style={{ padding: 8 }}>Active</th>
                      <th style={{ padding: 8 }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.combinations
                      .filter((v) => !matrixFilter || (v.sku || '').toLowerCase().includes(matrixFilter.toLowerCase()))
                      .map((v, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: 8 }}>{v.designName || getLabel(form.designs, v.designId)}</td>
                          <td style={{ padding: 8 }}>{v.colorName || getLabel(form.colors, v.colorId)}</td>
                          <td style={{ padding: 8 }}>{v.sizeName || getLabel(form.sizes, v.sizeId)}</td>
                          <td style={{ padding: 8 }}><input className="ss-input" style={{ width: 110 }} value={v.sku} onChange={(e) => setForm((p) => ({ ...p, combinations: p.combinations.map((x, i) => i === idx ? { ...x, sku: e.target.value } : x) }))} /></td>
                          <td style={{ padding: 8 }}><input type="number" className="ss-input" style={{ width: 100 }} value={v.price} onChange={(e) => setForm((p) => ({ ...p, combinations: p.combinations.map((x, i) => i === idx ? { ...x, price: Number(e.target.value) } : x) }))} /></td>
                          <td style={{ padding: 8 }}><input type="number" className="ss-input" style={{ width: 80 }} value={v.stock} onChange={(e) => setForm((p) => ({ ...p, combinations: p.combinations.map((x, i) => i === idx ? { ...x, stock: Number(e.target.value) } : x) }))} /></td>
                          <td style={{ padding: 8 }}><input type="checkbox" checked={v.isActive !== false} onChange={(e) => setForm((p) => ({ ...p, combinations: p.combinations.map((x, i) => i === idx ? { ...x, isActive: e.target.checked } : x) }))} /></td>
                          <td style={{ padding: 8 }}><button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => setForm((p) => ({ ...p, combinations: p.combinations.filter((_, i) => i !== idx) }))}><Trash2 size={13} /></button></td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="ss-btn-outline" onClick={() => setShowEditor(false)}>Cancel</button>
            <button type="button" className="ss-btn-outline" disabled={saving} onClick={() => handleSave('draft')}><Save size={15} /> Save as Draft</button>
            <button type="button" className="ss-btn-primary" disabled={saving || uploading} onClick={() => handleSave('published')}><Send size={15} /> {saving ? 'Publishing...' : 'Save & Publish Live'}</button>
          </div>
        </section>
      )}
    </div>
  )
}
