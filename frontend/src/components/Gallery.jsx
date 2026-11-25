import { ArrowUpRight, ImageOff, Plus, Search, X } from 'lucide-react'
import CategoryChip, { catMeta, tileStyle } from './CategoryChip'
import { timeAgo } from './TopbarRecords'
import PageBanner from './PageBanner'

/**
 * Photo gallery built ONLY from the records saved in MongoDB:
 *  - category cards: cover = newest photo of that category, counts are real
 *  - photo grid: every saved photograph (filtered by the selected category / search)
 * Add an asset (by hand or by a scanner) and it shows up here automatically.
 */
export default function Gallery({ gallery, assets, search, onSearch, category, onCategory, onOpen, onAdd, onOpenInTable }) {
  const q = search.trim().toLowerCase()
  const cats = gallery.filter((g) => !q || g.category.toLowerCase().includes(q) || assets.some((a) => a.category === g.category && a.assetId.toLowerCase().includes(q)))
  const items = assets
    .filter((a) => (!category || a.category === category) && (!q || a.assetId.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || (a.location || '').toLowerCase().includes(q)))
    .sort((a, b) => Number(Boolean(b.photoUrl)) - Number(Boolean(a.photoUrl)))
  const withPhotos = items.filter((a) => a.photoUrl).length

  return (
    <>
      <PageBanner image="gallery" eyebrow="LIVE FROM THE DATABASE" title="Photo" accent="Gallery" sub="Every photograph saved in MongoDB, grouped by category.">
        <label className="gallery-search"><Search size={16} /><input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search ID, category, location" />{search && <button type="button" className="gallery-clear" onClick={() => onSearch('')} aria-label="Clear search"><X size={14} /></button>}</label>
        <button className="gallery-add" onClick={onAdd}><Plus size={17} /> Add</button>
      </PageBanner>

      <div className="hardware-gallery">
        <button className={`hardware-card all ${!category ? 'selected' : ''}`} onClick={() => onCategory('')}>
          <div className="hardware-photo all-tile"><div className="all-count">{assets.length}</div></div>
          <div className="hardware-card-info"><strong>All categories</strong><small>{gallery.reduce((n, g) => n + g.withPhoto, 0)} photos</small></div>
        </button>
        {cats.map((g) => {
          const { c, Icon } = catMeta(g.category)
          return (
            <button className={`hardware-card ${category === g.category ? 'selected' : ''}`} key={g.category} onClick={() => onCategory(category === g.category ? '' : g.category)}>
              <div className="hardware-photo">
                {g.coverUrl ? <img src={g.coverUrl} alt={g.category} loading="lazy" /> : <div className="cover-fallback" style={tileStyle(c)}><Icon size={38} strokeWidth={1.8} /></div>}
                <span className="hardware-count">{g.count}</span>
              </div>
              <div className="hardware-card-info"><strong>{g.category}</strong><small>{g.count} item{g.count === 1 ? '' : 's'} · {g.withPhoto} photo{g.withPhoto === 1 ? '' : 's'}</small></div>
            </button>
          )
        })}
        {!cats.length && <div className="gallery-empty">{gallery.length ? `No category matches “${search}”.` : 'No assets yet. Add an asset with a photo and its category appears here automatically.'}</div>}

        <div className="gallery-products-heading">
          <div><h3>{category ? `${category} photos` : 'All photos'}</h3><p>{category ? 'Records in this category' : 'Newest records first'} · {withPhotos} with a photograph</p></div>
          <div className="gallery-head-actions">
            {category && <button className="gallery-link" onClick={() => onOpenInTable(category)}>Open in All Assets <ArrowUpRight size={14} /></button>}
            <span>{items.length} items</span>
          </div>
        </div>
        <div className="gallery-products">
          {items.slice(0, 60).map((a) => (
            <button className="gallery-product" key={a.id} onClick={() => onOpen(a)}>
              <div className="gallery-product-image">{a.photoUrl ? <img src={a.photoUrl} alt={a.assetId} loading="lazy" /> : <ImageOff size={22} />}</div>
              <div><strong>{a.assetId}</strong><CategoryChip category={a.category} /><small>{timeAgo(a.createdAt)}{a.source !== 'manual' ? ` · ⚡ ${a.source}` : ''}</small></div>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {!items.length && <div className="gallery-empty">Nothing to show for this filter.</div>}
        </div>
      </div>
    </>
  )
}
