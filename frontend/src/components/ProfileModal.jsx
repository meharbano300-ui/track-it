import { useEffect, useState } from 'react'
import { X, Camera, Save } from 'lucide-react'
import { saveProfile } from '../api'

/** Edit the administrator profile; saved in MongoDB (collection "profiles"), photo included. */
export default function ProfileModal({ profile, onClose, onSaved }) {
  const [f, setF] = useState({ name: '', role: '', email: '', phone: '', department: '', bio: '' })
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (profile) setF({ name: profile.name, role: profile.role, email: profile.email, phone: profile.phone, department: profile.department, bio: profile.bio }) }, [profile])
  useEffect(() => { if (!photo) return setPreview(''); const u = URL.createObjectURL(photo); setPreview(u); return () => URL.revokeObjectURL(u) }, [photo])
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const initials = (f.name || 'SA').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const shown = preview || profile?.photoUrl

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { onSaved(await saveProfile({ ...f, photo })) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="profile-modal" onSubmit={submit}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="pm-head">
          <label className="pm-avatar" title="Change photo">{shown ? <img src={shown} alt="" /> : <span>{initials}</span>}<i><Camera size={14} /></i>
            <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></label>
          <div><h3>{f.name || 'Your profile'}</h3><p>{f.role}</p></div>
        </div>
        <div className="pm-grid">
          <label>Full name<input value={f.name} onChange={set('name')} maxLength={60} required /></label>
          <label>Role<input value={f.role} onChange={set('role')} maxLength={40} /></label>
          <label>Email<input type="email" value={f.email} onChange={set('email')} maxLength={80} placeholder="name@company.com" /></label>
          <label>Phone<input value={f.phone} onChange={set('phone')} maxLength={30} placeholder="+92 ..." /></label>
          <label className="wide">Department / Warehouse<input value={f.department} onChange={set('department')} maxLength={60} /></label>
          <label className="wide">Bio<textarea rows={3} value={f.bio} onChange={set('bio')} maxLength={300} placeholder="A short note about you" /></label>
        </div>
        {err && <div className="pm-err">{err}</div>}
        <div className="pm-actions"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save profile'}</button></div>
      </form>
    </div>
  )
}
