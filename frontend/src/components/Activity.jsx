import { useCallback, useEffect, useState } from 'react'
import { History, PlusCircle, Pencil, Trash2, Search, Zap, User } from 'lucide-react'
import { getActivity } from '../api'
import { timeAgo } from './TopbarRecords'
import PageBanner from './PageBanner'

const ACTIONS = {
  created: { label: 'Created', Icon: PlusCircle, cls: 'act-created' },
  updated: { label: 'Updated', Icon: Pencil, cls: 'act-updated' },
  deleted: { label: 'Deleted', Icon: Trash2, cls: 'act-deleted' },
}

/** Audit trail read from MongoDB (collection "activitylogs"): every create / edit / delete, even for records that no longer exist. */
export default function Activity({ version }) {
  const [data, setData] = useState({ rows: [], totals: { created: 0, updated: 0, deleted: 0 } })
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => getActivity(search, action).then((d) => { setData(d); setError('') }).catch((e) => setError(e.message)), [search, action])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load, version])

  return (
    <>
      <PageBanner image="assets" eyebrow="AUDIT TRAIL" title="Activity" accent="Log" sub="Every record created, edited or deleted is saved in MongoDB, so nothing disappears without a trace." />
      <section className="act-totals">
        {Object.entries(ACTIONS).map(([k, { label, Icon, cls }]) => (
          <button key={k} className={`act-total ${cls} ${action === k ? 'on' : ''}`} onClick={() => setAction(action === k ? '' : k)}>
            <span className="act-ico"><Icon size={18} /></span><div><small>{label}</small><strong>{data.totals[k]}</strong></div>
          </button>
        ))}
      </section>
      <div className="panel">
        <div className="panel-header">
          <div><h3>History</h3><p>Newest first · stored permanently in the database</p></div>
          <label className="search-box act-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Asset ID" /></label>
        </div>
        {error && <div className="empty-state">{error}</div>}
        {!error && !data.rows.length && <div className="empty-state"><History size={20} /> No activity recorded yet</div>}
        <ul className="act-list">
          {data.rows.map((r) => {
            const { label, Icon, cls } = ACTIONS[r.action]
            return (
              <li key={r.id} className={cls}>
                <span className="act-ico"><Icon size={16} /></span>
                <div className="act-main"><strong>{r.assetId}</strong> <em>{label.toLowerCase()}</em>{r.category && <span className="act-cat">{r.category}</span>}
                  <small>{r.detail}</small></div>
                <span className="act-src">{r.source === 'manual' ? <><User size={12} /> manual</> : <><Zap size={12} /> {r.source}</>}</span>
                <time title={new Date(r.createdAt).toLocaleString()}>{timeAgo(r.createdAt)}</time>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
