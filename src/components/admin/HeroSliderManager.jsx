import { useState } from 'react'
import {
  Plus, Trash2, Copy, Edit3, Eye, EyeOff, GripVertical,
  Monitor, Tablet, Smartphone, Save, Send, CheckCircle2,
} from 'lucide-react'
import HeroSlider from '../HeroSlider'
import { uploadWebpToBackend } from '../../utils/webp'

const EMPTY_SLIDE = {
  id: null,
  label: 'NEW COLLECTION',
  title: '',
  subtitle: '',
  description: '',
  primaryCtaText: 'Shop Now',
  primaryCtaUrl: '/shop',
  secondaryCtaText: 'Explore Categories',
  secondaryCtaUrl: '/categories',
  desktopImage: '',
  tabletImage: '',
  mobileImage: '',
  overlayType: 'gradient',
  overlayOpacity: 0.45,
  animationStyle: 'fade-up',
  durationMs: 5200,
  sortOrder: 0,
  isActive: true,
  status: 'published',
  publishAt: '',
  expireAt: '',
  config: {
    showLabel: true,
    showHeading: true,
    showSubtitle: true,
    showDescription: false,
    showPrimaryCta: true,
    showSecondaryCta: false,
    primaryCtaStyle: 'filled',
    secondaryCtaStyle: 'glass',
    textColor: '#ffffff',
    primaryBtnBg: '#7ba62d',
    primaryBtnColor: '#ffffff',
    secondaryBtnColor: '#ffffff',
    desktopAlign: 'left',
    desktopVPos: 'center',
    desktopImgPos: 'center center',
    mobileLayout: 'overlay',
    mobileAlign: 'center',
    mobileImgPos: 'center center',
  },
}

export default function HeroSliderManager({
  slides = [],
  heroConfig,
  setHeroConfig,
  token,
  authFetch,
  onReload,
  notify,
}) {
  const [form, setForm] = useState(EMPTY_SLIDE)
  const [showEditor, setShowEditor] = useState(false)
  const [previewDevice, setPreviewDevice] = useState('desktop')
  const [uploadingField, setUploadingField] = useState('')
  const [uploadErr, setUploadErr] = useState('')
  const [savingConfig, setSavingConfig] = useState(false)
  const [savingSlide, setSavingSlide] = useState(false)
  const [dragIdx, setDragIdx] = useState(null)

  const updateCfg = (key, val) => {
    setForm((prev) => ({
      ...prev,
      config: { ...(prev.config || {}), [key]: val },
    }))
  }

  const handleUpload = async (file, field) => {
    if (!file) return
    setUploadingField(field)
    setUploadErr('')
    try {
      const maxW = field === 'mobileImage' ? 900 : field === 'tabletImage' ? 1280 : 1920
      const url = await uploadWebpToBackend(file, 'hero', token, maxW)
      setForm((prev) => ({ ...prev, [field]: url }))
      notify('Banner converted to WebP and uploaded!')
    } catch (err) {
      setUploadErr(err.message)
      notify(err.message, true)
    } finally {
      setUploadingField('')
    }
  }

  const handleSaveGlobalConfig = async () => {
    setSavingConfig(true)
    try {
      await authFetch('/api/hero-config', {
        method: 'PUT',
        body: JSON.stringify(heroConfig),
      })
      await onReload()
      notify('Global slider settings saved and applied live!')
    } catch (err) {
      notify(err.message, true)
    } finally {
      setSavingConfig(false)
    }
  }

  const handleSaveSlide = async (targetStatus) => {
    setSavingSlide(true)
    try {
      const payload = {
        ...form,
        status: targetStatus,
        publishAt: form.publishAt || null,
        expireAt: form.expireAt || null,
      }
      if (form.id) {
        await authFetch(`/api/hero-slides/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        notify(targetStatus === 'published' ? 'Slide updated and published live!' : 'Slide saved as draft.')
      } else {
        await authFetch('/api/hero-slides', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        notify(targetStatus === 'published' ? 'New slide created and published live!' : 'New slide saved as draft.')
      }
      setShowEditor(false)
      setForm(EMPTY_SLIDE)
      await onReload()
    } catch (err) {
      notify(err.message, true)
    } finally {
      setSavingSlide(false)
    }
  }

  const handleDuplicate = async (id) => {
    try {
      await authFetch(`/api/hero-slides/${id}/duplicate`, { method: 'POST' })
      await onReload()
      notify('Slide duplicated as draft!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleQuickToggle = async (s, field, value) => {
    try {
      await authFetch(`/api/hero-slides/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...s, [field]: value }),
      })
      await onReload()
      notify('Slide updated live!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDelete = async (id) => {
    try {
      await authFetch(`/api/hero-slides/${id}`, { method: 'DELETE' })
      await onReload()
      notify('Slide deleted.')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const handleDrop = async (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return
    const reordered = [...slides]
    const [moved] = reordered.splice(dragIdx, 1)
    reordered.splice(targetIdx, 0, moved)
    setDragIdx(null)
    try {
      await authFetch('/api/hero-slides/reorder', {
        method: 'PUT',
        body: JSON.stringify({ orderedIds: reordered.map((s) => s.id) }),
      })
      await onReload()
      notify('Slide order updated!')
    } catch (err) {
      notify(err.message, true)
    }
  }

  const openEdit = (s) => {
    setForm({
      ...EMPTY_SLIDE,
      ...s,
      publishAt: s.publishAt ? String(s.publishAt).slice(0, 16) : '',
      expireAt: s.expireAt ? String(s.expireAt).slice(0, 16) : '',
      config: { ...EMPTY_SLIDE.config, ...(s.config || {}) },
    })
    setUploadErr('')
    setShowEditor(true)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Global Slider Settings */}
      <section className="ss-admin-card">
        <div className="ss-admin-header-row" style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Global Hero Slider Controls</h3>
          <button type="button" className="ss-btn-primary" onClick={handleSaveGlobalConfig} disabled={savingConfig}>
            <Save size={15} />
            {savingConfig ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, alignItems: 'center' }}>
          <label className="ss-toggle-row" style={{ border: 'none' }}>
            <span>Enable Slider Section</span>
            <input type="checkbox" checked={Boolean(heroConfig.enabled)} onChange={(e) => setHeroConfig({ ...heroConfig, enabled: e.target.checked })} />
          </label>
          <label className="ss-toggle-row" style={{ border: 'none' }}>
            <span>Autoplay</span>
            <input type="checkbox" checked={Boolean(heroConfig.autoplay)} onChange={(e) => setHeroConfig({ ...heroConfig, autoplay: e.target.checked })} />
          </label>
          <label className="ss-toggle-row" style={{ border: 'none' }}>
            <span>Navigation Arrows</span>
            <input type="checkbox" checked={Boolean(heroConfig.showArrows)} onChange={(e) => setHeroConfig({ ...heroConfig, showArrows: e.target.checked })} />
          </label>
          <label className="ss-toggle-row" style={{ border: 'none' }}>
            <span>Pagination Dots</span>
            <input type="checkbox" checked={Boolean(heroConfig.showDots)} onChange={(e) => setHeroConfig({ ...heroConfig, showDots: e.target.checked })} />
          </label>
          <label className="ss-toggle-row" style={{ border: 'none' }}>
            <span>Progress Bar</span>
            <input type="checkbox" checked={Boolean(heroConfig.showProgressBar)} onChange={(e) => setHeroConfig({ ...heroConfig, showProgressBar: e.target.checked })} />
          </label>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Transition Effect</label>
            <select className="ss-input" value={heroConfig.transitionEffect} onChange={(e) => setHeroConfig({ ...heroConfig, transitionEffect: e.target.value })}>
              <option value="slide">Slide</option>
              <option value="fade">Fade</option>
              <option value="zoom">Zoom Fade</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Autoplay Duration (ms)</label>
            <input type="number" className="ss-input" value={heroConfig.autoplayDuration} onChange={(e) => setHeroConfig({ ...heroConfig, autoplayDuration: Number(e.target.value) })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Transition Speed (ms)</label>
            <input type="number" className="ss-input" value={heroConfig.transitionSpeed} onChange={(e) => setHeroConfig({ ...heroConfig, transitionSpeed: Number(e.target.value) })} />
          </div>
        </div>
      </section>

      {/* 2. Slide List (Drag & Drop Reorder) */}
      <section className="ss-admin-card">
        <div className="ss-admin-header-row" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Hero Slides ({slides.length})</h3>
            <small style={{ color: '#64748b' }}>Drag slides to reorder. Only Active + Published slides appear live on the storefront.</small>
          </div>
          <button
            type="button"
            className="ss-btn-primary"
            onClick={() => {
              setForm({ ...EMPTY_SLIDE, sortOrder: slides.length })
              setUploadErr('')
              setShowEditor(true)
            }}
          >
            <Plus size={16} /> Create New Slide
          </button>
        </div>

        {slides.length === 0 ? (
          <p style={{ color: '#64748b' }}>No slides yet. Click &quot;Create New Slide&quot; to add your first banner.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {slides.map((s, idx) => (
              <div
                key={s.id}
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
                  background: s.isActive && s.status === 'published' ? '#ffffff' : '#f8fafc',
                  cursor: 'grab',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <GripVertical size={18} color="#94a3b8" />
                  <img
                    src={s.desktopImage || s.mobileImage || '/images/logo.png'}
                    alt={s.title}
                    style={{ width: 84, height: 48, borderRadius: 8, objectFit: 'cover', background: '#e2e8f0' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{s.title || '(No Heading)'}</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: s.status === 'published' ? '#dcfce7' : '#fef3c7',
                        color: s.status === 'published' ? '#166534' : '#92400e',
                      }}>
                        {s.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: s.isActive ? '#e0f2fe' : '#f1f5f9',
                        color: s.isActive ? '#0369a1' : '#64748b',
                      }}>
                        {s.isActive ? 'Enabled' : 'Disabled'}
                      </span>
                      {!s.desktopImage && (
                        <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>No Desktop Image</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className="ss-btn-outline"
                    onClick={() => handleQuickToggle(s, 'status', s.status === 'published' ? 'draft' : 'published')}
                  >
                    {s.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    className="ss-btn-outline"
                    onClick={() => handleQuickToggle(s, 'isActive', !s.isActive)}
                    title={s.isActive ? 'Disable slide' : 'Enable slide'}
                  >
                    {s.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button type="button" className="ss-btn-outline" onClick={() => openEdit(s)}>
                    <Edit3 size={14} /> Edit
                  </button>
                  <button type="button" className="ss-btn-outline" onClick={() => handleDuplicate(s.id)} title="Duplicate slide">
                    <Copy size={14} />
                  </button>
                  <button type="button" className="ss-btn-outline" style={{ color: '#dc2626' }} onClick={() => handleDelete(s.id)} title="Delete slide">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Slide Editor + Live Responsive Preview */}
      {showEditor && (
        <section className="ss-admin-card" style={{ border: '2px solid #0bb5a6' }}>
          <div className="ss-admin-header-row">
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>
              {form.id ? `Editing Slide #${form.id}` : 'Create New Hero Slide'}
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className={`ss-btn-outline`} style={previewDevice === 'desktop' ? { background: '#015f63', color: '#fff' } : undefined} onClick={() => setPreviewDevice('desktop')}>
                <Monitor size={14} /> Desktop
              </button>
              <button type="button" className={`ss-btn-outline`} style={previewDevice === 'tablet' ? { background: '#015f63', color: '#fff' } : undefined} onClick={() => setPreviewDevice('tablet')}>
                <Tablet size={14} /> Tablet
              </button>
              <button type="button" className={`ss-btn-outline`} style={previewDevice === 'mobile' ? { background: '#015f63', color: '#fff' } : undefined} onClick={() => setPreviewDevice('mobile')}>
                <Smartphone size={14} /> Mobile
              </button>
            </div>
          </div>

          {/* Live Preview Frame */}
          <div style={{
            background: '#e2e8f0',
            padding: 14,
            borderRadius: 14,
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'center',
          }}>
            <div style={{
              width: previewDevice === 'mobile' ? 390 : previewDevice === 'tablet' ? 768 : '100%',
              maxWidth: '100%',
              transition: 'width 0.25s ease',
            }}>
              <HeroSlider slides={[form]} heroConfig={heroConfig} previewDevice={previewDevice} isPreview />
            </div>
          </div>

          {uploadErr && <div className="ss-alert-error">{uploadErr}</div>}

          <div className="ss-admin-grid">
            {/* Images */}
            <div className="ss-admin-card">
              <h3>Responsive Banner Images (Auto WebP)</h3>
              <div className="ss-field">
                <label>Desktop Banner (1920×700 recommended)</label>
                <input type="file" accept="image/*" disabled={Boolean(uploadingField)} onChange={(e) => handleUpload(e.target.files[0], 'desktopImage')} />
                {uploadingField === 'desktopImage' && <small style={{ color: '#015f63', display: 'block' }}>Converting & uploading...</small>}
                <input type="text" className="ss-input" style={{ marginTop: 6 }} placeholder="Or paste image URL..." value={form.desktopImage} onChange={(e) => setForm({ ...form, desktopImage: e.target.value })} />
              </div>

              <div className="ss-field">
                <label>Tablet Banner (Optional)</label>
                <input type="file" accept="image/*" disabled={Boolean(uploadingField)} onChange={(e) => handleUpload(e.target.files[0], 'tabletImage')} />
                <input type="text" className="ss-input" style={{ marginTop: 6 }} placeholder="Optional tablet URL..." value={form.tabletImage} onChange={(e) => setForm({ ...form, tabletImage: e.target.value })} />
              </div>

              <div className="ss-field">
                <label>Mobile Banner (Optional Portrait 4:5)</label>
                <input type="file" accept="image/*" disabled={Boolean(uploadingField)} onChange={(e) => handleUpload(e.target.files[0], 'mobileImage')} />
                {uploadingField === 'mobileImage' && <small style={{ color: '#015f63', display: 'block' }}>Converting & uploading...</small>}
                <input type="text" className="ss-input" style={{ marginTop: 6 }} placeholder="Optional mobile URL..." value={form.mobileImage} onChange={(e) => setForm({ ...form, mobileImage: e.target.value })} />
              </div>
            </div>

            {/* Individual Element ON/OFF & Content */}
            <div className="ss-admin-card">
              <h3>Content &amp; Individual Element Toggles</h3>
              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Eyebrow Label</span>
                  <input type="checkbox" checked={form.config.showLabel !== false} onChange={(e) => updateCfg('showLabel', e.target.checked)} />
                </label>
                <input className="ss-input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
              </div>

              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Main Heading</span>
                  <input type="checkbox" checked={form.config.showHeading !== false} onChange={(e) => updateCfg('showHeading', e.target.checked)} />
                </label>
                <input className="ss-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>

              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtitle</span>
                  <input type="checkbox" checked={form.config.showSubtitle !== false} onChange={(e) => updateCfg('showSubtitle', e.target.checked)} />
                </label>
                <input className="ss-input" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>

              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Extra Description</span>
                  <input type="checkbox" checked={Boolean(form.config.showDescription)} onChange={(e) => updateCfg('showDescription', e.target.checked)} />
                </label>
                <textarea className="ss-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="ss-admin-card">
              <h3>CTA Buttons &amp; Colors</h3>
              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Show Primary CTA Button</span>
                  <input type="checkbox" checked={form.config.showPrimaryCta !== false} onChange={(e) => updateCfg('showPrimaryCta', e.target.checked)} />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input className="ss-input" placeholder="Button Text" value={form.primaryCtaText} onChange={(e) => setForm({ ...form, primaryCtaText: e.target.value })} />
                  <input className="ss-input" placeholder="/shop" value={form.primaryCtaUrl} onChange={(e) => setForm({ ...form, primaryCtaUrl: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginTop: 6 }}>
                  <select className="ss-input" value={form.config.primaryCtaStyle} onChange={(e) => updateCfg('primaryCtaStyle', e.target.value)}>
                    <option value="filled">Filled</option>
                    <option value="pill">Pill</option>
                    <option value="outline">Outline</option>
                    <option value="glass">Glass</option>
                  </select>
                  <input type="color" title="Button BG" value={form.config.primaryBtnBg} onChange={(e) => updateCfg('primaryBtnBg', e.target.value)} style={{ height: 38, width: '100%' }} />
                  <input type="color" title="Button Text" value={form.config.primaryBtnColor} onChange={(e) => updateCfg('primaryBtnColor', e.target.value)} style={{ height: 38, width: '100%' }} />
                </div>
              </div>

              <div className="ss-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Show Secondary CTA Button</span>
                  <input type="checkbox" checked={Boolean(form.config.showSecondaryCta)} onChange={(e) => updateCfg('showSecondaryCta', e.target.checked)} />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input className="ss-input" placeholder="Secondary Text" value={form.secondaryCtaText} onChange={(e) => setForm({ ...form, secondaryCtaText: e.target.value })} />
                  <input className="ss-input" placeholder="/categories" value={form.secondaryCtaUrl} onChange={(e) => setForm({ ...form, secondaryCtaUrl: e.target.value })} />
                </div>
              </div>

              <div className="ss-color-row">
                <div className="ss-color-box">
                  <span>Text Color</span>
                  <input type="color" value={form.config.textColor} onChange={(e) => updateCfg('textColor', e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Overlay</label>
                  <select className="ss-input" value={form.overlayType} onChange={(e) => setForm({ ...form, overlayType: e.target.value })}>
                    <option value="gradient">Gradient</option>
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Opacity ({form.overlayOpacity})</label>
                  <input type="range" min={0} max={0.9} step={0.05} value={form.overlayOpacity} onChange={(e) => setForm({ ...form, overlayOpacity: Number(e.target.value) })} style={{ width: '100%' }} />
                </div>
              </div>
            </div>

            {/* Responsive Layout & Scheduling */}
            <div className="ss-admin-card">
              <h3>Layout, Animation &amp; Schedule</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="ss-field">
                  <label>Desktop Text Align</label>
                  <select className="ss-input" value={form.config.desktopAlign} onChange={(e) => updateCfg('desktopAlign', e.target.value)}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div className="ss-field">
                  <label>Desktop Vertical Pos</label>
                  <select className="ss-input" value={form.config.desktopVPos} onChange={(e) => updateCfg('desktopVPos', e.target.value)}>
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </div>
                <div className="ss-field">
                  <label>Mobile Layout</label>
                  <select className="ss-input" value={form.config.mobileLayout} onChange={(e) => updateCfg('mobileLayout', e.target.value)}>
                    <option value="overlay">Text Over Image</option>
                    <option value="below">Text Below Image</option>
                  </select>
                </div>
                <div className="ss-field">
                  <label>Text Animation</label>
                  <select className="ss-input" value={form.animationStyle} onChange={(e) => setForm({ ...form, animationStyle: e.target.value })}>
                    <option value="fade-up">Fade Up</option>
                    <option value="slide-left">Slide From Left</option>
                    <option value="slide-right">Slide From Right</option>
                    <option value="zoom-in">Zoom In</option>
                    <option value="fade-in">Fade In</option>
                    <option value="none">No Animation</option>
                  </select>
                </div>
                <div className="ss-field">
                  <label>Publish Date (Optional)</label>
                  <input type="datetime-local" className="ss-input" value={form.publishAt} onChange={(e) => setForm({ ...form, publishAt: e.target.value })} />
                </div>
                <div className="ss-field">
                  <label>Expiration Date (Optional)</label>
                  <input type="datetime-local" className="ss-input" value={form.expireAt} onChange={(e) => setForm({ ...form, expireAt: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="ss-btn-outline" onClick={() => setShowEditor(false)}>Cancel</button>
            <button type="button" className="ss-btn-outline" disabled={savingSlide} onClick={() => handleSaveSlide('draft')}>
              <Save size={15} /> Save as Draft
            </button>
            <button type="button" className="ss-btn-primary" disabled={savingSlide || Boolean(uploadingField)} onClick={() => handleSaveSlide('published')}>
              <Send size={15} /> {savingSlide ? 'Publishing...' : 'Save & Publish Live'}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
