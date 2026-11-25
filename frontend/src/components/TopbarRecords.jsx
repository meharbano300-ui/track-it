import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardList, Clock, History, Plus, Trash2, FilePlus2, ChevronRight, ImageOff, Pencil } from 'lucide-react'
import { catMeta, tileStyle } from './CategoryChip'

export const timeAgo = (iso, now = Date.now()) => {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`
  if (s < 86400 * 7) return `${Math.round(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

/**
 * Top-bar record book.
 *  - "Recent" : newest records read live from MongoDB (photo, ID, category, time)
 *  - "Activity": add / delete history. Adds come from MongoDB timestamps, deletes are logged on this device.
 */
export default function TopbarRecords({ assets, total, deleteLog, onClearLog, onOpen, onAdd, onViewAll }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('recent')
  const [, tick] = useState(0)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    const t = setInterval(() => tick((n) => n + 1), 30000) // keep "x min ago" fresh only while open
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); clearInterval(t) }
  }, [open])

  const recent = assets.slice(0, 8)
  const activity = useMemo(() => {
    const added = assets.slice(0, 20).map((a) => ({ type: 'added', assetId: a.assetId, category: a.category, at: a.createdAt, source: a.source, asset: a }))
    // edits are read from MongoDB timestamps too (updatedAt later than createdAt)
    const edited = assets.filter((a) => a.updatedAt && new Date(a.updatedAt) - new Date(a.createdAt) > 2000).slice(0, 20).map((a) => ({ type: 'updated', assetId: a.assetId, category: a.category, at: a.updatedAt }))
    const removed = deleteLog.map((d) => ({ type: 'deleted', assetId: d.assetId, category: d.category, at: d.at }))
    return [...added, ...edited, ...removed].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 20)
  }, [assets, deleteLog])

  return (
    <div className="records-menu" ref={box}>
      <button className={`records-btn ${open ? 'on' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="dialog">
        <ClipboardList size={18} strokeWidth={2.2} />
        <span>Records</span>
        <b>{total}</b>
      </button>

      {open && (
        <div className="records-pop" role="dialog" aria-label="Records">
          <div className="records-head">
            <div><h4>Record Book</h4><p>{total} records saved in MongoDB</p></div>
            <button className="records-add" onClick={() => { setOpen(false); onAdd() }}><Plus size={15} strokeWidth={2.6} /> New</button>
          </div>

          <div className="records-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'recent'} className={tab === 'recent' ? 'on' : ''} onClick={() => setTab('recent')}><Clock size={14} /> Recent</button>
            <button role="tab" aria-selected={tab === 'activity'} className={tab === 'activity' ? 'on' : ''} onClick={() => setTab('activity')}><History size={14} /> Activity</button>
          </div>

          <div className="records-list">
            {tab === 'recent' && recent.map((a) => {
              const { c } = catMeta(a.category)
              return (
                <button className="records-row" key={a.id} onClick={() => { setOpen(false); onOpen(a) }}>
                  <span className="records-thumb">{a.photoUrl ? <img src={a.photoUrl} alt="" loading="lazy" /> : <ImageOff size={16} />}</span>
                  <span className="records-text"><strong>{a.assetId}</strong><small>{a.category}</small></span>
                  <span className="records-time">{timeAgo(a.createdAt)}</span>
                  <ChevronRight size={15} className="records-chev" style={{ color: c }} />
                </button>
              )
            })}

            {tab === 'activity' && activity.map((e, i) => {
              const { c } = catMeta(e.category)
              const del = e.type === 'deleted'
              return (
                <div className="records-row static" key={`${e.type}-${e.assetId}-${e.at}-${i}`}>
                  <span className="records-badge" style={del ? { background: 'linear-gradient(135deg,#e11d48,#f472b6)' } : e.type === 'updated' ? { background: 'linear-gradient(135deg,#f59e0b,#fbbf24)' } : tileStyle(c)}>
                    {del ? <Trash2 size={15} strokeWidth={2.2} /> : e.type === 'updated' ? <Pencil size={15} strokeWidth={2.2} /> : <FilePlus2 size={15} strokeWidth={2.2} />}
                  </span>
                  <span className="records-text">
                    <strong>{e.assetId}</strong>
                    <small>{del ? 'Record deleted' : e.type === 'updated' ? 'Record updated' : `Record added${e.source && e.source !== 'manual' ? ` by ${e.source}` : ''}`}{e.category ? ` · ${e.category}` : ''}</small>
                  </span>
                  <span className="records-time">{timeAgo(e.at)}</span>
                </div>
              )
            })}

            {((tab === 'recent' && !recent.length) || (tab === 'activity' && !activity.length)) && <div className="records-empty">No records yet. Add your first asset.</div>}
          </div>

          <div className="records-foot">
            <button onClick={() => { setOpen(false); onViewAll() }}>View all records <ChevronRight size={15} /></button>
            {tab === 'activity' && deleteLog.length > 0 && <button className="muted" onClick={onClearLog}>Clear delete log</button>}
          </div>
        </div>
      )}
    </div>
  )
}
