import { useState } from 'react'
import {
  Plus, Trash2, Copy, Edit3, Eye, EyeOff, GripVertical,
  Save, Send, X, RotateCcw,
} from 'lucide-react'
import { uploadWebpToBackend } from '../../utils/webp'

const EMPTY_CATEGORY = {
  id: null,
  name: '',
  slug: '',
  parentId: '',
  description: '',
  imageUrl: '',
  customUrl: '',
  imagePosition: 'center center',
  isFeatured: true,
  isActive: true,
  status: 'published',
  sortOrder: 0,
}

export default function CategorySliderManager({
  categories = [],
  categoryConfig,
  setCategoryConfig,
  token,
  authFetch,
  onReload,
  notify,
}) {
  const [form, setForm] = useState(EMPTY_CATEGORY)
  const [showEditor, setShowEditor] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')
  const [savingCfg, setSavingCfg] = useState(false)
  const [savingCat, setSavingCat] = useState(false)
  const [dragIdx, setDragIdx] = useState(null)

  const handleUpload = async (file) => {
    if (!file) return
    setUploading(true)
    setUploadErr('')
    try {
      const url = await uploadWebpToBackend(file, 'categories', token, 800)
      setForm((prev) => ({ ...prev, imageUrl: url }))
      notify('Category image converted to WebP and uploaded!')
    } catch (err) {
      setUploadErr(err.message)
      notify(err.message, true)
    } finally {
      setUploading(false)
    }
  }

  const handleSaveConfig = async () => {
    setSavingCfg(true)
    try {
      await authFetch('/api/category-slider-config', {
        method: 'PUT',
        body: JSON.stringify(categoryConfig),
      })
      await onReload()
      notify('Category slider settings saved and applied live!')
    } catch (err) {
      notify(err.message, true)
    } finally {
      setSavingCfg(false)
    }
  }

  const handleSaveCategory = async (targetStatus) => {
    if (!form.name.trim()) {
      notify('Category name is required.', true)
      return
    }
    setSavingCat(true)
    try {
      const payload = {
        ...form,
        parentId: form.parentId || null,
        status: targetStatus,
      }
      if (form.id) {
        await authFetch(`/api/categories/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        notify(targetStatus === 'published' ? 'Category updated and published live!' : 'Category saved as draft.')
      } else {
        await authFetch('/api/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        notify(targetStatus === 'published' ? 'Category created and published live!' : 'Category saved as draft.')
      }
      setShowEditor(false)
      setForm(EMPTY_CATEGORY)
      await onReload()
    } catch (err) {
      notify(err.message, true)
    } finally {
      setSavingCat(false)
    }
  }

  const handleQuickToggle = async (c, field, val) => {
    try {
      await authFetch(`/api/categories/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...c, [field]: val }),
      })
      await onReload()
      notify('Category updated live!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDuplicate = async (id) => {
    try {
      await authFetch(`/api/categories/${id}/duplicate`, { method: 'POST' })
      await onReload()
      notify('Category duplicated as draft!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDelete = async (id) => {
    try {
      await authFetch(`/api/categories/${id}`, { method: 'DELETE' })
      await onReload()
      notify('Category and image deleted.')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDrop = async (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return
    const reordered = [...categories]
    const [moved] = reordered.splice(dragIdx, 1)
    reordered.splice(targetIdx, 0, moved)
    setDragIdx(null)
    try {
      await authFetch('/api/categories/reorder', {
        method: 'PUT',
        body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
      })
      await onReload()
      notify('Category order updated live!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Category Slider Global Settings & Styling */}
      <section className="ss-admin-card">
        <div className="ss-admin-header-row" style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Category Slider Management — Global Controls</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="ss-btn-outline"
              onClick={() =>
                setCategoryConfig({
                  ...categoryConfig,
                  desktopSize: 138,
                  mobileSize: 96,
                  borderColor: '#0bb5a6',
                  borderWidth: 2,
                  gap: 24,
                  autoplaySpeed: 42,
                  bgColor: '#ffffff',
                  fontSize: 14,
                })
              }
            >
              <RotateCcw size={14} /> Reset Style
            </button>
            <button type="button" className="ss-btn-primary" onClick={handleSaveConfig} disabled={savingCfg}>
              <Save size={15} /> {savingCfg ? 'Saving...' : 'Save Slider Settings'}
            </button>
          </div>
        </div>

        {/* Individual ON/OFF Toggles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 10, marginBottom: 16 }}>
          {[
            ['enabled', 'Enable Category Slider'],
            ['showNames', 'Show Category Names'],
            ['autoplay', 'Right-to-Left Autoplay'],
            ['showArrows', 'Show Navigation Arrows'],
            ['pauseOnHover', 'Pause on Mouse Hover'],
            ['enableLinks', 'Enable Category Links'],
          ].map(([key, label]) => (
            <label key={key} className="ss-toggle-row" style={{ border: '1px solid #f1f5f9', padding: '8px 12px', borderRadius: 10 }}>
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(categoryConfig[key])}
                onChange={(e) => setCategoryConfig({ ...categoryConfig, [key]: e.target.checked })}
              />
            </label>
          ))}
        </div>

        {/* Advanced Styling Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Desktop Circle Size (px)</label>
            <input type="number" className="ss-input" value={categoryConfig.desktopSize} onChange={(e) => setCategoryConfig({ ...categoryConfig, desktopSize: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Mobile Circle Size (px)</label>
            <input type="number" className="ss-input" value={categoryConfig.mobileSize} onChange={(e) => setCategoryConfig({ ...categoryConfig, mobileSize: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Border Width (px)</label>
            <input type="number" className="ss-input" min={0} max={8} value={categoryConfig.borderWidth} onChange={(e) => setCategoryConfig({ ...categoryConfig, borderWidth: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Gap Between Circles (px)</label>
            <input type="number" className="ss-input" value={categoryConfig.gap} onChange={(e) => setCategoryConfig({ ...categoryConfig, gap: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Autoplay Speed (px/sec)</label>
            <input type="number" className="ss-input" min={10} max={200} value={categoryConfig.autoplaySpeed} onChange={(e) => setCategoryConfig({ ...categoryConfig, autoplaySpeed: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Name Font Size (px)</label>
            <input type="number" className="ss-input" min={10} max={22} value={categoryConfig.fontSize} onChange={(e) => setCategoryConfig({ ...categoryConfig, fontSize: Number(e.target.value) })} />
          </div>
          <div className="ss-color-box">
            <span>Border Color</span>
            <input type="color" value={categoryConfig.borderColor} onChange={(e) => setCategoryConfig({ ...categoryConfig, borderColor: e.target.value })} />
          </div>
          <div className="ss-color-box">
            <span>Background Color</span>
            <input type="color" value={categoryConfig.bgColor} onChange={(e) => setCategoryConfig({ ...categoryConfig, bgColor: e.target.value })} />
          </div>
        </div>
      </section>

      {/* 2. Drag & Drop Category List */}
      <section className="ss-admin-card">
        <div className="ss-admin-header-row" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Categories ({categories.length})</h3>
            <small style={{ color: '#64748b' }}>Drag rows to reorder. Published &amp; Enabled categories appear immediately in the homepage circular slider.</small>
          </div>
          <button
            type="button"
            className="ss-btn-primary"
            onClick={() => {
              setForm({ ...EMPTY_CATEGORY, sortOrder: categories.length })
              setUploadErr('')
              setShowEditor(true)
            }}
          >
            <Plus size={16} /> Add New Category
          </button>
        </div>

        {categories.length === 0 ? (
          <p style={{ color: '#64748b' }}>No categories yet. Click &quot;Add New Category&quot; to create your first circular category.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categories.map((c, idx) => (
              <div
                key={c.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 12,
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  background: c.isActive && c.status === 'published' ? '#ffffff' : '#f8fafc',
                  cursor: 'grab',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <GripVertical size={18} color="#94a3b8" />
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      border: `2px solid ${categoryConfig.borderColor || '#0bb5a6'}`,
                      padding: 2,
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={c.imageUrl || '/images/logo.png'}
                      alt={c.name}
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', objectPosition: c.imagePosition || 'center center' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{c.customUrl || `/category/${c.slug}`}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: c.status === 'published' ? '#dcfce7' : '#fef3c7',
                        color: c.status === 'published' ? '#166534' : '#92400e',
                      }}>
                        {c.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: c.isActive ? '#e0f2fe' : '#f1f5f9',
                        color: c.isActive ? '#0369a1' : '#64748b',
                      }}>
                        {c.isActive ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button type="button" className="ss-btn-outline" onClick={() => handleQuickToggle(c, 'status', c.status === 'published' ? 'draft' : 'published')}>
                    {c.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button type="button" className="ss-btn-outline" onClick={() => handleQuickToggle(c, 'isActive', !c.isActive)} title={c.isActive ? 'Disable' : 'Enable'}>
                    {c.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button type="button" className="ss-btn-outline" onClick={() => { setForm({ ...EMPTY_CATEGORY, ...c, parentId: c.parentId || '' }); setUploadErr(''); setShowEditor(true) }}>
                    <Edit3 size={14} /> Edit
                  </button>
                  <button type="button" className="ss-btn-outline" onClick={() => handleDuplicate(c.id)} title="Duplicate">
                    <Copy size={14} />
                  </button>
                  <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDelete(c.id)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Create / Edit Category Modal/Panel with Circular Preview */}
      {showEditor && (
        <section className="ss-admin-card" style={{ border: '2px solid #0bb5a6' }}>
          <div className="ss-admin-header-row">
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>
              {form.id ? `Edit Category: ${form.name}` : 'Create New Circular Category'}
            </h3>
            <button type="button" className="ss-btn-outline" onClick={() => setShowEditor(false)}><X size={15} /> Close</button>
          </div>

          {uploadErr && <div className="ss-alert-error">{uploadErr}</div>}

          <div className="ss-admin-grid">
            <div>
              <div className="ss-field">
                <label>Category Name *</label>
                <input className="ss-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kitchen Organizers" />
              </div>
              <div className="ss-field">
                <label>Custom Destination URL (Optional)</label>
                <input className="ss-input" value={form.customUrl} onChange={(e) => setForm({ ...form, customUrl: e.target.value })} placeholder="/category/kitchen-organizers or /shop" />
              </div>
              <div className="ss-field">
                <label>Parent Category (Optional)</label>
                <select className="ss-input" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
                  <option value="">None (Main Category)</option>
                  {categories.filter((c) => c.id !== form.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="ss-field">
                <label>Description</label>
                <textarea className="ss-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>

            <div>
              <div className="ss-field">
                <label>Upload Category Image (Auto WebP)</label>
                <input type="file" accept="image/*" disabled={uploading} onChange={(e) => handleUpload(e.target.files[0])} />
                {uploading && <small style={{ color: '#015f63', display: 'block', marginTop: 4 }}>Converting & uploading to Supabase...</small>}
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <input className="ss-input" placeholder="Or paste image URL..." value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
                  {form.imageUrl && (
                    <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => setForm({ ...form, imageUrl: '' })}>Remove</button>
                  )}
                </div>
              </div>

              <div className="ss-field">
                <label>Image Crop / Position inside Circle</label>
                <select className="ss-input" value={form.imagePosition} onChange={(e) => setForm({ ...form, imagePosition: e.target.value })}>
                  <option value="center center">Center</option>
                  <option value="top center">Top</option>
                  <option value="bottom center">Bottom</option>
                  <option value="left center">Left</option>
                  <option value="right center">Right</option>
                </select>
              </div>

              {/* Live Circular Preview */}
              <div style={{ background: categoryConfig.bgColor || '#ffffff', border: '1px dashed #cbd5e1', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Live Circular Preview</span>
                <div
                  className="ss-circ-avatar"
                  style={{
                    width: `${Number(categoryConfig.desktopSize || 138)}px`,
                    height: `${Number(categoryConfig.desktopSize || 138)}px`,
                    border: `${Number(categoryConfig.borderWidth ?? 2)}px solid ${categoryConfig.borderColor || '#0bb5a6'}`,
                  }}
                >
                  <img
                    src={form.imageUrl || '/images/logo.png'}
                    alt={form.name || 'Preview'}
                    style={{ objectPosition: form.imagePosition || 'center center' }}
                  />
                </div>
                {categoryConfig.showNames !== false && (
                  <span style={{ fontWeight: 700, fontSize: `${Number(categoryConfig.fontSize || 14)}px`, color: '#0f172a' }}>
                    {form.name || 'Category Name'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="ss-btn-outline" onClick={() => setShowEditor(false)}>Cancel</button>
            <button type="button" className="ss-btn-outline" disabled={savingCat} onClick={() => handleSaveCategory('draft')}>
              <Save size={15} /> Save as Draft
            </button>
            <button type="button" className="ss-btn-primary" disabled={savingCat || uploading} onClick={() => handleSaveCategory('published')}>
              <Send size={15} /> {savingCat ? 'Publishing...' : 'Save & Publish Live'}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
