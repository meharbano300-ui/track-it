import { useCallback, useEffect, useRef, useState } from 'react'
import { LayoutDashboard, Package, Plus, Menu, X, Boxes, ArrowUpRight, CalendarDays, Hash, CheckCircle2, Zap, Database, Radio, WifiOff, Images, RefreshCw, Crown, Camera, TrendingUp, Workflow, Download, History, Bell, ChevronDown } from 'lucide-react'
import { getAssets, getStats, getGallery, deleteAsset, getProfile } from './api'
import AssetTable from './components/AssetTable'
import AssetForm from './components/AssetForm'
import AssetModal from './components/AssetModal'
import { catMeta, catMetaBlue, tileStyle } from './components/CategoryChip'
import TopbarRecords from './components/TopbarRecords'
import Logo from './components/Logo'
import RegisterGuide from './components/RegisterGuide'
import Gallery from './components/Gallery'
import Automation from './components/Automation'
import Activity from './components/Activity'
import ProfileModal from './components/ProfileModal'
import PageBanner from './components/PageBanner'
import IngestCard from './components/IngestCard'
import CategoryOrbit from './components/CategoryOrbit'
import AnimatedNumber from './components/AnimatedNumber'
import { ActivityChart, StatusPanel, LiveFeed } from './components/Insights'
import './App.css'

const PAGES = [
  { key: 'Overview', icon: LayoutDashboard },
  { key: 'All Assets', icon: Package },
  { key: 'Photo Gallery', icon: Images },
  { key: 'Add Asset', icon: Plus },
  { key: 'Automation', icon: Workflow },
  { key: 'Activity Log', icon: History },
]

const PAGE_INFO = {
  'Overview': { icon: LayoutDashboard, sub: 'Live summary of your warehouse inventory' },
  'All Assets': { icon: Package, sub: 'Search, filter and manage every record' },
  'Photo Gallery': { icon: Images, sub: 'Browse assets by category and photograph' },
  'Add Asset': { icon: Plus, sub: 'Register a new asset in seconds' },
  'Automation': { icon: Workflow, sub: 'Scanner, ERP and API data feeds' },
  'Activity Log': { icon: History, sub: 'Full audit trail of every change' },
}

export default function App() {
  const [page, setPage] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [gallerySearch, setGallerySearch] = useState('')
  const [galleryCategory, setGalleryCategory] = useState('')
  const [galleryData, setGalleryData] = useState([])
  const [sourceFilter, setSourceFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sort, setSort] = useState('newest')
  const [tick, setTick] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('trackit-profile-photo') || '')
  const [view, setView] = useState('table')
  const [assets, setAssets] = useState([])
  const [galleryAssets, setGalleryAssets] = useState([])
  const [stats, setStats] = useState({ total: 0, thisMonth: 0, categories: [], db: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [toast, setToast] = useState('')
  const [online, setOnline] = useState(true)
  const [live, setLive] = useState(false)
  const [flashId, setFlashId] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [deleteLog, setDeleteLog] = useState(() => { try { return JSON.parse(localStorage.getItem('trackit-delete-log') || '[]') } catch { return [] } })
  const [profile, setProfile] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const assetsRef = useRef([])
  const searchRef = useRef('')
  const categoryRef = useRef('')
  const sourceRef = useRef('')
  const mine = useRef(new Set())

  const refresh = useCallback(async (q = searchRef.current, category = categoryRef.current, source = sourceRef.current) => {
    try {
      const [list, st, allItems, gal] = await Promise.all([getAssets(q, category, source), getStats(), getAssets('', ''), getGallery()])
      assetsRef.current = allItems
      setAssets(list); setGalleryAssets(allItems); setGalleryData(gal); setStats(st); setError(''); setOnline(true); setTick((n) => n + 1)
    } catch (e) {
      setError(e.message); setOnline(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { getProfile().then(setProfile).catch(() => {}) }, [])

  // debounced search against the API (MongoDB regex query on assetId)
  useEffect(() => {
    searchRef.current = search
    const t = setTimeout(() => refresh(search), 250)
    return () => clearTimeout(t)
  }, [search, refresh])

  useEffect(() => { categoryRef.current = categoryFilter; sourceRef.current = sourceFilter; refresh(searchRef.current, categoryFilter, sourceFilter) }, [categoryFilter, sourceFilter, refresh])

  // record book: remember what was deleted (a deleted row no longer exists in MongoDB, so it is logged here)
  const logDelete = useCallback((assetId) => {
    setDeleteLog((prev) => {
      if (prev.some((d) => d.assetId === assetId && Date.now() - new Date(d.at).getTime() < 8000)) return prev
      const category = assetsRef.current.find((a) => a.assetId.toLowerCase() === assetId.toLowerCase())?.category || ''
      const next = [{ assetId, category, at: new Date().toISOString() }, ...prev].slice(0, 30)
      try { localStorage.setItem('trackit-delete-log', JSON.stringify(next)) } catch { /* storage unavailable */ }
      return next
    })
  }, [])
  const clearDeleteLog = () => { setDeleteLog([]); try { localStorage.removeItem('trackit-delete-log') } catch { /* ignore */ } }
  const manualRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 450) }

  const updateProfilePhoto = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 1.5 * 1024 * 1024) { setToast('Please choose an image smaller than 1.5 MB'); return }
    const reader = new FileReader()
    reader.onload = () => { const value = String(reader.result); setProfilePhoto(value); localStorage.setItem('trackit-profile-photo', value) }
    reader.readAsDataURL(file)
  }

  // REAL-TIME: server pushes an event the moment any device / automated system writes to MongoDB
  useEffect(() => {
    const es = new EventSource('/api/events')
    es.onopen = () => { setLive(true); refresh() }
    es.onerror = () => setLive(false)
    es.addEventListener('asset:created', (e) => {
      const a = JSON.parse(e.data)
      refresh()
      setFlashId(a.assetId); setTimeout(() => setFlashId(''), 4000)
      if (!mine.current.has(a.assetId)) setToast(`⚡ New asset ${a.assetId} (${a.category}) added${a.source !== 'manual' ? ` by ${a.source}` : ''}`)
    })
    es.addEventListener('asset:updated', () => refresh())
    es.addEventListener('asset:deleted', (e) => { try { logDelete(JSON.parse(e.data).assetId) } catch { /* ignore */ } refresh() })
    return () => es.close()
  }, [refresh, logDelete])

  // safety net if the live connection is interrupted
  useEffect(() => { const t = setInterval(() => refresh(), 10000); return () => clearInterval(t) }, [refresh])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t) } }, [toast])

  const go = (p) => { setPage(p); setMenuOpen(false) }
  const onCreated = async (a) => {
    mine.current.add(a.assetId)
    setSearch(''); setCategoryFilter(''); setSourceFilter(''); setStatusFilter(''); await refresh('', '', ''); setToast(`Asset ${a.assetId} saved to MongoDB`); setSelected(a); setPage('All Assets')
  }
  const onDelete = async (a) => {
    try { await deleteAsset(a.assetId); logDelete(a.assetId); setSelected(null); await refresh(); setToast(`Asset ${a.assetId} deleted`) }
    catch (e) { setToast(e.message) }
  }

  const tableProps = { search, onSearch: setSearch, onOpen: setSelected, loading, error, flashId }
  const categoryNames = stats.categories.map((c) => c.category)
  const lastAdded = galleryAssets[0] ? galleryAssets[0].assetId : '—'
  const topCat = stats.categories[0]
  const withPhotos = galleryAssets.filter((a) => a.photoUrl).length
  const automated = galleryAssets.filter((a) => a.source !== 'manual').length

  // donut chart from real category counts
  let acc = 0
  const stops = stats.categories.map((c) => {
    const from = (acc / stats.total) * 100; acc += c.count
    return `${catMetaBlue(c.category).c} ${from}% ${(acc / stats.total) * 100}%`
  })
  const donut = stats.total ? `conic-gradient(${stops.join(',')})` : 'conic-gradient(#e6e3f7 0 100%)'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <Logo size={46} />
          <div><h2>Track <span>IT</span></h2><p>ASSET MANAGEMENT</p></div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}><X size={20} /></button>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="navigation">
          {PAGES.map(({ key, icon: Icon }) => (
            <button key={key} className={`nav-link ${page === key ? 'active' : ''}`} onClick={() => go(key)}>
              <Icon size={19} /> {key}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="storage-card luxe">
            <div className="luxe-top"><div className="storage-icon"><Database size={19} /></div><span className="luxe-badge"><i /> SECURED · ONLINE</span></div>
            <p>MONGODB</p>
            <h3>{stats.total} records stored</h3>
            <div className="storage-line"><span /></div>
            <div className="luxe-spark" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /></div>
          </div>
          <div className="profile">
            <label className="avatar-upload" title="Upload your profile photo">{profilePhoto ? <img src={profilePhoto} alt="Samra Amir profile" /> : <span>SA</span>}<input type="file" accept="image/*" onChange={updateProfilePhoto} /></label>
            <div className="profile-info"><strong>{profile?.name || 'Samra Amir'}</strong><small>{profile?.role || 'Administrator'}</small></div>
          </div>
        </div>
      </aside>

      {menuOpen && <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(true)}><Menu size={22} /></button>
          <div className="topbar-title">
            <span className="tb-icon">{(() => { const I = (PAGE_INFO[page] || PAGE_INFO.Overview).icon; return <I size={20} strokeWidth={2.2} /> })()}</span>
            <div>
              <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{page}</strong></div>
              <p className="tb-sub">{(PAGE_INFO[page] || PAGE_INFO.Overview).sub}</p>
            </div>
          </div>
          <div className="topbar-right">
            <TopbarRecords assets={galleryAssets} total={stats.total} deleteLog={deleteLog} onClearLog={clearDeleteLog}
              onOpen={setSelected} onAdd={() => go('Add Asset')} onViewAll={() => { setSearch(''); setCategoryFilter(''); go('All Assets') }} />
            {online
              ? <div className={`live-pill ${live ? '' : 'idle'}`}><span /> {live ? 'MongoDB Live' : 'Connecting…'}</div>
              : <div className="live-pill down"><WifiOff size={14} /> Server offline</div>}
            <button className={`icon-btn ${refreshing ? 'busy' : ''}`} onClick={manualRefresh} aria-label="Refresh records" title="Refresh from MongoDB"><RefreshCw size={18} strokeWidth={2.2} /></button>
            <button className="user-chip" onClick={() => setProfileOpen(true)} title="Edit profile">
              <span className="top-avatar">{(profile?.photoUrl || profilePhoto) ? <img src={profile?.photoUrl || profilePhoto} alt="Profile" /> : <span>{(profile?.name || 'Samra Amir').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>}</span>
              <span className="uc-text"><strong>{profile?.name || 'Samra Amir'}</strong><small>{profile?.role || 'Administrator'}</small></span>
              <ChevronDown size={15} />
            </button>
          </div>
        </header>

        {!online && <div className="offline-banner">Cannot reach the server or MongoDB. Make sure MongoDB is running and the backend is started (<code>npm start</code> in /backend), then open the app on port 5000.</div>}

        <div className="page-content" key={page}>
          {page === 'Overview' && (
            <>
              <section className="hero">
                <div className="hero-main">
                  <div className="hero-eyebrow"><Radio size={14} /> REAL-TIME WAREHOUSE INVENTORY</div>
                  <div className="hero-label">TOTAL ASSETS</div>
                  <h1><AnimatedNumber value={stats.total} /></h1>
                  <div className="hero-sub">
                    <div><small>ADDED THIS MONTH</small><strong><TrendingUp size={15} /> {stats.thisMonth}</strong></div>
                    <div><small>CATEGORIES IN USE</small><strong><Boxes size={15} /> {stats.categories.length}</strong></div>
                    <div><small>LAST ADDED</small><strong><Hash size={15} /> {lastAdded}</strong></div>
                  </div>
                  <button className="add-button light hero-cta" onClick={() => go('Add Asset')}><Plus size={19} strokeWidth={2.6} /> Add New Asset</button>
                </div>
              </section>

              <section className="stats-grid">
                <Stat label="Added this month" value={stats.thisMonth} tone="green" icon={<CalendarDays size={21} />} foot="Since the 1st" />
                <Stat label="Automated records" value={stats.automated ?? automated} tone="violet" icon={<Zap size={21} />} foot="Sent by scanners / APIs" />
                <Stat label="With photos" value={withPhotos} tone="orange" icon={<Camera size={21} />} foot={`${galleryAssets.length ? Math.round((withPhotos / galleryAssets.length) * 100) : 0}% photographed`} />
                <Stat label="Top category" value={topCat ? topCat.category : '—'} tone="blue" icon={<Crown size={21} />} small foot={topCat ? `${topCat.count} asset${topCat.count === 1 ? '' : 's'} in this category` : 'No data'} />
              </section>

              <section className="content-grid">
                <div className="panel assets-panel">
                  <div className="panel-header">
                    <div><h3>Recent Assets</h3><p>Latest registered inventory</p></div>
                    <button className="view-all" onClick={() => go('All Assets')}>View all <ArrowUpRight size={15} /></button>
                  </div>
                  <AssetTable {...tableProps} assets={assets.slice(0, 6)} compact />
                </div>

                <div className="panel category-panel fancy-cat">
                  <div className="panel-header"><div><h3>Asset Categories</h3><p>Inventory distribution</p></div><span className="cat-count-pill"><Boxes size={13} /> {stats.categories.length} types</span></div>
                  <div className="donut-wrap">
                    <div className="donut-glow" style={{ background: donut }} />
                    <span className="donut-orbit" aria-hidden="true" />
                    <div className="donut spin-ring" style={{ background: donut }}><div>
                      <CategoryOrbit categories={stats.categories} assets={galleryAssets} total={stats.total} onPick={(c) => { setSearch(''); setSourceFilter(''); setStatusFilter(''); setCategoryFilter(c); go('All Assets') }} />
                    </div></div>
                  </div>
                  {topCat && <div className="cat-top"><Crown size={14} /><span>Leading category</span><b>{topCat.category}</b></div>}
                  <div className="category-list">
                    {stats.categories.slice(0, 5).map((c) => {
                      const { c: col, Icon } = catMetaBlue(c.category)
                      const pct = Math.round((c.count / stats.total) * 100)
                      return (
                        <div className="category-item" key={c.category} style={{ '--cat': col }}>
                          <span className="cat-rank">{stats.categories.indexOf(c) + 1}</span>
                          <div className="category-icon" style={tileStyle(col)}><Icon size={18} strokeWidth={2.2} /></div>
                          <div className="category-info">
                            <strong>{c.category}</strong>
                            <div className="bar"><span style={{ width: `${pct}%`, background: col }} /></div>
                          </div>
                          <strong className="category-number" style={{ color: col }}>{c.count} <small>{pct}%</small></strong>
                        </div>
                      )
                    })}
                    {stats.categories.length > 5 && <button className="more-cats" onClick={() => go('Photo Gallery')}>+{stats.categories.length - 5} more categories <ArrowUpRight size={14} /></button>}
                    {!stats.categories.length && <div className="empty-state">No data yet</div>}
                  </div>
                </div>
              </section>

              <section className="insight-grid">
                <ActivityChart assets={galleryAssets} />
                <StatusPanel statuses={stats.statuses} total={stats.total} />
                <LiveFeed assets={galleryAssets} onOpen={setSelected} />
              </section>
            </>
          )}

          {page === 'All Assets' && (
            <>
              <PageBanner image="assets" eyebrow="WAREHOUSE INVENTORY" title="All" accent="Assets" sub="Search by Asset ID, filter, sort, and tap a record to view its photograph.">
                <a className="btn-ghost link light" href="/api/export.csv" download><Download size={16} /> Export CSV</a>
                <button className="add-button light" onClick={() => go('Add Asset')}><Plus size={19} /> Add New Asset</button>
              </PageBanner>
              <div className="panel"><AssetTable {...tableProps} assets={assets} view={view} onView={setView} sourceFilter={sourceFilter} onSourceFilter={setSourceFilter}
                categories={categoryNames} categoryFilter={categoryFilter} onCategoryFilter={setCategoryFilter} statusFilter={statusFilter} onStatusFilter={setStatusFilter} sort={sort} onSort={setSort} /></div>
            </>
          )}

          {page === 'Photo Gallery' && (
            <Gallery gallery={galleryData} assets={galleryAssets} search={gallerySearch} onSearch={setGallerySearch}
              category={galleryCategory} onCategory={setGalleryCategory} onOpen={setSelected} onAdd={() => go('Add Asset')}
              onOpenInTable={(c) => { setSearch(''); setSourceFilter(''); setCategoryFilter(c); go('All Assets') }} />
          )}

          {page === 'Add Asset' && (
            <>
              <PageBanner image="add" eyebrow="NEW RECORD" title="Add" accent="Asset" sub="Type a record by hand, or let a scanner / ERP create it through the same API." />
              <div className="form-layout">
                <div className="form-col"><AssetForm onCreated={onCreated} /><RegisterGuide assets={galleryAssets} total={stats.total} /></div>
                <IngestCard onOpenAutomation={() => go('Automation')} onToast={setToast} />
              </div>
            </>
          )}

          {page === 'Automation' && <Automation version={tick} onToast={setToast} />}

          {page === 'Activity Log' && <Activity version={tick} />}

          <footer className="footer"><span>© 2026 TRACK IT · ASSET MANAGEMENT</span><span>ON-PREMISES · MONGODB · REAL-TIME</span></footer>
        </div>
      </main>

      {selected && <AssetModal key={selected.assetId} asset={selected} onClose={() => setSelected(null)} onDelete={onDelete} onSaved={(a) => { setSelected(a); refresh(); setToast(`Asset ${a.assetId} updated`) }} />}
      {profileOpen && <ProfileModal profile={profile} onClose={() => setProfileOpen(false)} onSaved={(p) => { setProfile(p); setProfileOpen(false); setToast('Profile saved to MongoDB') }} />}
      {toast && <div className="toast"><CheckCircle2 size={17} /> {toast}</div>}
    </div>
  )
}

function Stat({ label, value, icon, tone, foot, small }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <span className="stat-label">{label}</span>
      <h2 className={small ? 'small' : ''}>{typeof value === 'number' ? <AnimatedNumber value={value} /> : value}</h2>
      <div className="stat-footer"><TrendingUp size={13} /> {foot}</div>
    </div>
  )
}
