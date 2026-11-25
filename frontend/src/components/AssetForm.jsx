import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { createAsset } from '../api'
import { catMeta, tileStyle } from './CategoryChip'
import { STATUSES } from './Status'

export const CATEGORIES = ['Macbook', 'Keyboard', 'Camera', 'Lenses', 'Tripod', 'Stabilizers', 'Microphones', 'Lights', 'Filters', 'Memory Cards', 'Cables', 'Batteries', 'Computer', 'Printer', 'Furniture', 'Electronics', 'Machinery', 'Tools', 'Other']
const MAX_MB = 8

export default function AssetForm({ onCreated }) {
  const [assetId, setAssetId] = useState('')
  const [category, setCategory] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('In use')
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [categoryOpen, setCategoryOpen] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    if (!photo) return setPreview(null)
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const pick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Please choose an image file')
    if (f.size > MAX_MB * 1024 * 1024) return setError(`Image must be smaller than ${MAX_MB} MB`)
    setError('')
    setPhoto(f)
  }

  const clearPhoto = () => { setPhoto(null); if (fileRef.current) fileRef.current.value = '' }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!assetId.trim()) return setError('Asset ID is required')
    if (!category) return setError('Please select a category')
    if (!photo) return setError('Please add a photograph')
    setBusy(true)
    try {
      const created = await createAsset({ assetId: assetId.trim(), category, photo, location: location.trim(), notes: notes.trim(), status })
      setAssetId(''); setCategory(''); setLocation(''); setNotes(''); setStatus('In use'); clearPhoto()
      onCreated(created)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel form-panel" onSubmit={submit} noValidate>
      <div className="form-art"><img src="/banners/form-art.svg" alt="" /></div>
      <div className="panel-header">
        <div><h3>Register New Asset</h3><p>Enter the details and attach a photograph</p></div>
        <span className="step-pill">Manual entry</span>
      </div>

      <div className="form-body">
        <label className="field">
          <span>Asset ID / Identification Number</span>
          <input value={assetId} onChange={(e) => setAssetId(e.target.value)} placeholder="e.g. AST-1005" maxLength={50} autoFocus />
        </label>

        <div className="field">
          <span>Asset Category</span>
          <div className={`category-select ${categoryOpen ? 'open' : ''}`}>
            <button type="button" className="category-select-trigger" aria-haspopup="listbox"
              aria-expanded={categoryOpen} onClick={() => setCategoryOpen((v) => !v)}>
              {category ? (() => { const { c, Icon } = catMeta(category); return <><span className="category-select-icon" style={tileStyle(c)}><Icon size={17} /></span><strong>{category}</strong></> })()
                : <><span className="category-select-placeholder">Choose an asset category</span></>}
              <span className="category-select-chevron">⌄</span>
            </button>
            {categoryOpen && <div className="category-select-menu" role="listbox" aria-label="Asset categories">
              {CATEGORIES.map((c) => {
                const { c: col, Icon } = catMeta(c)
                return <button type="button" role="option" aria-selected={category === c} key={c}
                  className={`category-select-option ${category === c ? 'selected' : ''}`}
                  onClick={() => { setCategory(c); setCategoryOpen(false) }}>
                  <span className="category-select-icon" style={tileStyle(col)}><Icon size={16} /></span>
                  <span>{c}</span>
                  {category === c && <span className="category-select-check">✓</span>}
                </button>
              })}
            </div>}
          </div>
        </div>

        <div className="field">
          <span>Status</span>
          <div className="status-pick" role="radiogroup" aria-label="Asset status">
            {STATUSES.map((st) => <button type="button" key={st} role="radio" aria-checked={status === st} className={status === st ? 'on' : ''} onClick={() => setStatus(st)}>{st}</button>)}
          </div>
        </div>

        <div className="field-row">
          <label className="field"><span>Location <em>(optional)</em></span><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Rack 3 / Shelf 2" maxLength={80} /></label>
          <label className="field"><span>Notes <em>(optional)</em></span><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Condition, owner, serial no." maxLength={300} /></label>
        </div>

        <div className="field">
          <span>Asset Photograph</span>
          {preview ? (
            <div className="preview">
              <img src={preview} alt="Selected asset" />
              <button type="button" className="preview-x" onClick={clearPhoto} aria-label="Remove photo"><X size={16} /></button>
            </div>
          ) : (
            <label className="dropzone">
              <ImagePlus size={28} />
              <strong>Tap to take or choose a photo</strong>
              <small>JPG, PNG, WEBP · max {MAX_MB} MB</small>
              <input ref={fileRef} type="file" accept="image/*" onChange={pick} hidden />
            </label>
          )}
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <button className="add-button submit" disabled={busy}>
          {busy ? <><Loader2 size={18} className="spin" /> Saving…</> : 'Save Asset'}
        </button>
      </div>
    </form>
  )
}
