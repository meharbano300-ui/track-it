import { useEffect, useRef, useState } from 'react'
import { X, Trash2, ImageOff, Pencil, Save, Loader2, ImagePlus, MapPin, Printer, Copy, Check, QrCode } from 'lucide-react'
import { fmtDateTime } from './AssetTable'
import CategoryChip from './CategoryChip'
import { CATEGORIES } from './AssetForm'
import StatusBadge, { STATUSES } from './Status'
import { printLabel, qrDataUrl } from './label'
import { updateAsset } from '../api'

export default function AssetModal({ asset, onClose, onDelete, onSaved }) {
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ category: asset.category, location: asset.location || '', notes: asset.notes || '', status: asset.status || 'In use' })
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  useEffect(() => {
    if (!photo) { setPreview(null); return }
    const url = URL.createObjectURL(photo); setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  useEffect(() => { let on = true; qrDataUrl(asset.assetId, 200).then((u) => on && setQr(u)).catch(() => {}); return () => { on = false } }, [asset.assetId])
  const copyId = async () => {
    try { await navigator.clipboard.writeText(asset.assetId); setCopied(true); setTimeout(() => setCopied(false), 1400) } catch { /* clipboard blocked */ }
  }
  const print = () => printLabel(asset).catch((e) => setError(e.message))

  const categories = CATEGORIES.includes(asset.category) ? CATEGORIES : [asset.category, ...CATEGORIES]
  const save = async () => {
    setBusy(true); setError('')
    try { const saved = await updateAsset(asset.assetId, { ...form, photo }); setEditing(false); setPhoto(null); onSaved(saved) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const pickPhoto = (e) => {
    const f = e.target.files?.[0]; if (!f) return
    if (!f.type.startsWith('image/') || f.size > 8 * 1024 * 1024) { setError('Choose an image up to 8 MB'); return }
    setError(''); setPhoto(f)
  }
  const shown = preview || asset.photoUrl

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button>

        <div className="modal-photo">
          {shown
            ? <a href={asset.photoUrl} target="_blank" rel="noreferrer"><img src={shown} alt={asset.assetId} /></a>
            : <div className="no-photo"><ImageOff size={34} /><span>No photograph</span></div>}
        </div>

        <div className="modal-info">
          <small className="eyebrow-text">ASSET RECORD</small>
          <div className="modal-title"><h2>{asset.assetId}</h2><button type="button" className="copy-id" onClick={copyId} aria-label="Copy Asset ID" title="Copy Asset ID">{copied ? <Check size={15} /> : <Copy size={15} />}</button></div>

          {editing ? (
            <div className="edit-form">
              <label className="field"><span>Category</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
              <div className="field"><span>Status</span>
                <div className="status-pick" role="radiogroup" aria-label="Asset status">
                  {STATUSES.map((st) => <button type="button" key={st} role="radio" aria-checked={form.status === st} className={form.status === st ? 'on' : ''} onClick={() => setForm({ ...form, status: st })}>{st}</button>)}
                </div>
              </div>
              <label className="field"><span>Location</span><input value={form.location} maxLength={80} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Rack 3" /></label>
              <label className="field"><span>Notes</span><input value={form.notes} maxLength={300} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Condition, owner, serial no." /></label>
              <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}><ImagePlus size={16} /> {photo ? 'Change selected photo' : asset.photoUrl ? 'Replace photograph' : 'Add photograph'}</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="confirm-row">
                <button className="btn-primary" onClick={save} disabled={busy}>{busy ? <><Loader2 size={16} className="spin" /> Saving…</> : <><Save size={16} /> Save changes</>}</button>
                <button className="btn-ghost" onClick={() => { setEditing(false); setPhoto(null); setError('') }}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <dl>
                <div><dt>Category</dt><dd><CategoryChip category={asset.category} /></dd></div>
                <div><dt>Status</dt><dd><StatusBadge status={asset.status} /></dd></div>
                <div><dt>Location</dt><dd>{asset.location ? <><MapPin size={14} className="dd-icon" /> {asset.location}</> : <span className="dash">Not set</span>}</dd></div>
                <div><dt>Notes</dt><dd className="dd-text">{asset.notes || <span className="dash">—</span>}</dd></div>
                <div><dt>Date added</dt><dd>{fmtDateTime(asset.createdAt)}</dd></div>
                <div><dt>Source</dt><dd>{asset.source === 'manual' ? 'Manual (web form)' : `⚡ ${asset.source}`}</dd></div>
              </dl>
              <div className="qr-tile">
                {qr ? <img src={qr} alt={`QR code for ${asset.assetId}`} /> : <QrCode size={40} />}
                <div><strong>Asset label</strong><small>QR contains the Asset ID. Print it and stick it on the item.</small>
                  <button type="button" className="btn-ghost" onClick={print}><Printer size={15} /> Print label</button></div>
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              {confirm ? (
                <div className="confirm-row">
                  <span>Delete this record?</span>
                  <button className="btn-danger" onClick={() => onDelete(asset)}>Yes, delete</button>
                  <button className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
                </div>
              ) : (
                <div className="modal-actions">
                  <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil size={16} /> Edit</button>
                  <button className="btn-ghost danger" onClick={() => setConfirm(true)}><Trash2 size={16} /> Delete</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
