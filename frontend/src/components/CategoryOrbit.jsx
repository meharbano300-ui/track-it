import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { catMetaBlue as catMeta, tileStyle } from './CategoryChip'

/**
 * Centre of the rotating Asset Categories ring.
 * The ring itself spins (CSS) while this centre stays upright and automatically cycles through the real categories
 * (name, count, share and a live Asset ID of that category) taken from MongoDB. Tap it to open that category's records.
 */
export default function CategoryOrbit({ categories = [], assets = [], total = 0, onPick }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = categories.length

  useEffect(() => {
    if (n < 2 || paused) return
    const t = setInterval(() => setI((v) => v + 1), 2800)
    return () => clearInterval(t)
  }, [n, paused])

  const cat = n ? categories[i % n] : null
  const sample = useMemo(() => {
    if (!cat) return null
    const list = assets.filter((a) => a.category === cat.category)
    return list.length ? list[Math.floor(i / n) % list.length] : null
  }, [cat, assets, i, n])

  if (!cat) return <div className="orbit-center"><strong>{total}</strong><small>assets</small></div>

  const { c, Icon } = catMeta(cat.category)
  const pct = total ? Math.round((cat.count / total) * 100) : 0
  return (
    <button type="button" className="orbit-center" onClick={() => onPick && onPick(cat.category)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} aria-live="polite" aria-label={`${cat.category}: ${cat.count} assets, ${pct}%. Open these records`}>
      <span className="orbit-swap" key={cat.category} style={{ '--cat': c }}>
        <span className="orbit-ico" style={tileStyle(c)}><Icon size={16} strokeWidth={2.3} /></span>
        <strong style={{ color: c }}>{cat.count}<em>{pct}%</em></strong>
        <small>{cat.category}</small>
        {sample && <i className="orbit-id">{sample.assetId}</i>}
      </span>
      <ArrowUpRight size={12} className="orbit-go" />
    </button>
  )
}
