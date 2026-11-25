import { Search, ImageOff, ChevronRight, List, LayoutGrid } from 'lucide-react'
import { useMemo } from 'react'
import CategoryChip from './CategoryChip'
import StatusBadge, { STATUSES } from './Status'

export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function Thumb({ asset }) {
  return <div className="asset-image">{asset.photoUrl ? <img src={asset.photoUrl} alt="" loading="lazy" /> : <ImageOff size={18} />}</div>
}

const Source = ({ s }) => <span className={`src ${s === 'manual' ? '' : 'auto'}`}>{s === 'manual' ? 'manual' : `⚡ ${s}`}</span>

const SORTS = { newest: 'Newest first', oldest: 'Oldest first', id: 'Asset ID A → Z', category: 'Category A → Z' }
const sorters = {
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  id: (a, b) => a.assetId.localeCompare(b.assetId, undefined, { numeric: true, sensitivity: 'base' }),
  category: (a, b) => a.category.localeCompare(b.category) || a.assetId.localeCompare(b.assetId, undefined, { numeric: true }),
}

export default function AssetTable({ assets: rows, search, onSearch, onOpen, loading, error, view = 'table', onView, flashId, sourceFilter, onSourceFilter, compact, categories, categoryFilter, onCategoryFilter, statusFilter, onStatusFilter, sort, onSort }) {
  const assets = useMemo(() => {
    const filtered = statusFilter ? rows.filter((a) => (a.status || 'In use') === statusFilter) : rows
    return sort && sort !== 'newest' ? [...filtered].sort(sorters[sort]) : filtered
  }, [rows, statusFilter, sort])
  const empty = !error && !loading && assets.length === 0
  return (
    <>
      <div className="table-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input type="text" placeholder="Search by Asset ID..." value={search} onChange={(e) => onSearch(e.target.value)} />
        </div>
        <div className="toolbar-right">
          {onSourceFilter && (
            <div className="seg txt" role="group" aria-label="Filter by source">
              {[['', 'All'], ['manual', 'Manual'], ['automated', '⚡ Automated']].map(([v, label]) => <button key={v} className={sourceFilter === v ? 'on' : ''} onClick={() => onSourceFilter(v)}>{label}</button>)}
            </div>
          )}
          {onCategoryFilter && (
            <select className="mini-select" aria-label="Filter by category" value={categoryFilter} onChange={(e) => onCategoryFilter(e.target.value)}>
              <option value="">All categories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {onStatusFilter && (
            <select className="mini-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => onStatusFilter(e.target.value)}>
              <option value="">Any status</option>{STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          )}
          {onSort && (
            <select className="mini-select" aria-label="Sort records" value={sort} onChange={(e) => onSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          )}
          <span className="results-count">{assets.length} records</span>
          {onView && (
            <div className="seg">
              <button className={view === 'table' ? 'on' : ''} onClick={() => onView('table')} aria-label="Table view"><List size={16} /></button>
              <button className={view === 'grid' ? 'on' : ''} onClick={() => onView('grid')} aria-label="Photo grid"><LayoutGrid size={16} /></button>
            </div>
          )}
        </div>
      </div>

      {view === 'grid' ? (
        <div className="asset-grid">
          {assets.map((a) => (
            <button key={a.id} className={`asset-card ${flashId === a.assetId ? 'flash' : ''}`} onClick={() => onOpen(a)}>
              <div className="card-photo">{a.photoUrl ? <img src={a.photoUrl} alt={a.assetId} loading="lazy" /> : <ImageOff size={28} />}</div>
              <div className="card-body">
                <strong>{a.assetId}</strong>
                <CategoryChip category={a.category} />
                <StatusBadge status={a.status} />
                <small>{fmtDate(a.createdAt)} · <Source s={a.source} /></small>
              </div>
            </button>
          ))}
          {error && <div className="empty-state error full">{error}</div>}
          {empty && <div className="empty-state full"><Empty search={search} /></div>}
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>ASSET ID</th><th>CATEGORY</th><th className="hide-sm">STATUS</th>{!compact && <th className="hide-sm">LOCATION</th>}<th className="hide-sm">DATE ADDED</th><th className="hide-sm">SOURCE</th><th></th></tr></thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id} className={`clickable ${flashId === a.assetId ? 'flash' : ''}`} onClick={() => onOpen(a)}>
                  <td><div className="asset-cell"><Thumb asset={a} /><div><strong>{a.assetId}</strong></div></div></td>
                  <td><CategoryChip category={a.category} /></td>
                  <td className="hide-sm"><StatusBadge status={a.status} /></td>
                  {!compact && <td className="hide-sm">{a.location || <span className="dash">—</span>}</td>}
                  <td className="hide-sm">{fmtDate(a.createdAt)}</td>
                  <td className="hide-sm"><Source s={a.source} /></td>
                  <td><ChevronRight size={18} className="chev" /></td>
                </tr>
              ))}
              {error && <tr><td colSpan={compact ? 6 : 7} className="empty-state error">{error}</td></tr>}
              {empty && <tr><td colSpan={compact ? 6 : 7} className="empty-state"><Empty search={search} /></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function Empty({ search }) {
  return <div className="empty-art"><img src="/banners/empty.svg" alt="" /><span>{search ? 'No assets found for this ID.' : 'No assets match. Add the first one.'}</span></div>
}
