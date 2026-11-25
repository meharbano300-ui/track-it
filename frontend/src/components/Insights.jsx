import { useMemo } from 'react'
import { Activity, Hand, Zap, ImageOff, Radio } from 'lucide-react'
import { catMetaBlue as catMeta } from './CategoryChip'
import { statusMetaBlue as statusMeta, STATUSES } from './Status'
import { timeAgo } from './TopbarRecords'

const DAYS = 14
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/** Stacked bar chart of records added per day (manual vs automated) for the last 14 days. Built from the live record list. */
export function ActivityChart({ assets }) {
  const { days, max, week } = useMemo(() => {
    const list = []
    const today = new Date(); today.setHours(0, 0, 0, 0)
    for (let i = DAYS - 1; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); list.push({ d, key: dayKey(d), manual: 0, auto: 0 }) }
    const byKey = new Map(list.map((x) => [x.key, x]))
    for (const a of assets) { const hit = byKey.get(dayKey(new Date(a.createdAt))); if (hit) a.source === 'manual' ? hit.manual++ : hit.auto++ }
    return { days: list, max: Math.max(3, ...list.map((x) => x.manual + x.auto)), week: list.slice(-7).reduce((n, x) => n + x.manual + x.auto, 0) }
  }, [assets])

  return (
    <div className="panel chart-panel">
      <div className="panel-header">
        <div><h3>Registration activity</h3><p>Records added per day · last {DAYS} days</p></div>
        <div className="legend"><span><i className="lg-manual" /> Manual</span><span><i className="lg-auto" /> Automated</span></div>
      </div>
      <div className="bars" role="img" aria-label="Records added per day">
        {days.map((x) => {
          const total = x.manual + x.auto
          return (
            <div className="bar-col" key={x.key} title={`${x.d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: ${x.manual} manual, ${x.auto} automated`}>
              <em>{total || ''}</em>
              <div className="bar-track"><div className="bar-stack" style={{ height: `${(total / max) * 100}%` }}>
                <span className="seg-auto" style={{ flex: x.auto }} /><span className="seg-manual" style={{ flex: x.manual }} />
              </div></div>
              <small>{x.d.getDate()}</small>
            </div>
          )
        })}
      </div>
      <div className="chart-foot"><Activity size={14} /> {week} record{week === 1 ? '' : 's'} added in the last 7 days</div>
    </div>
  )
}

/** Status breakdown: one bar per lifecycle state, numbers come from the /api/stats aggregation. */
export function StatusPanel({ statuses = [], total }) {
  const map = new Map(statuses.map((s) => [s.status, s.count]))
  return (
    <div className="panel status-panel fancy-status">
      <div className="panel-header"><div><h3>Asset status</h3><p>Where your inventory stands</p></div></div>
      <div className="status-split" role="img" aria-label="Status share of inventory">
        {STATUSES.map((s) => { const n = map.get(s) ?? 0; return n > 0 && total ? <span key={s} style={{ flex: n, background: statusMeta(s).c }} title={`${s}: ${n}`} /> : null })}
        {!total && <span style={{ flex: 1, background: '#e6e2f7' }} />}
      </div>
      <div className="status-list">
        {STATUSES.map((s) => {
          const { c, bg, Icon } = statusMeta(s)
          const n = map.get(s) ?? 0
          const pct = total ? Math.round((n / total) * 100) : 0
          return (
            <div className="status-row" key={s} style={{ '--st': c, '--st-bg': bg }}>
              <span className="status-ico" style={{ background: bg, color: c }}><Icon size={17} strokeWidth={2.3} /></span>
              <div className="status-info"><div><strong>{s}</strong><b style={{ color: c }}>{n}<small>{pct}%</small></b></div><div className="bar"><span style={{ width: `${pct}%`, background: c }} /></div></div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Live feed of the newest records, with a marker for who created them (person or machine). */
export function LiveFeed({ assets, onOpen }) {
  const items = assets.slice(0, 7)
  return (
    <div className="panel feed-panel fancy-feed">
      <div className="panel-header"><div><h3>Live activity</h3><p>Newest records from people and machines</p></div><span className="feed-live"><i /> LIVE</span></div>
      <div className="feed-summary">
        <span><Zap size={13} /> {items.filter((a) => a.source !== 'manual').length} automated</span>
        <span><Hand size={13} /> {items.filter((a) => a.source === 'manual').length} manual</span>
        <span><Radio size={13} /> latest {items.length}</span>
      </div>
      <ul className="feed">
        {items.map((a) => {
          const auto = a.source !== 'manual'
          const { c } = catMeta(a.category)
          return (
            <li key={a.id} className={auto ? 'is-auto' : 'is-manual'} style={{ '--cat': c }}><button type="button" onClick={() => onOpen(a)}>
              <span className={`feed-dot ${auto ? 'auto' : ''}`}>{auto ? <Zap size={14} /> : <Hand size={14} />}</span>
              <span className="feed-thumb">{a.photoUrl ? <img src={a.photoUrl} alt="" loading="lazy" /> : <ImageOff size={14} />}</span>
              <span className="feed-text"><strong>{a.assetId}</strong><small><i style={{ background: c }} />{a.category}{auto ? ` · ${a.source}` : ''}</small></span>
              <time><Radio size={11} /> {timeAgo(a.createdAt)}</time>
            </button></li>
          )
        })}
        {!items.length && <li className="feed-empty"><img src="/banners/empty.svg" alt="" /><span>No activity yet</span></li>}
      </ul>
    </div>
  )
}
