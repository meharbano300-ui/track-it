import { ScanLine, Tags, ImagePlus, Save, Lightbulb, Clock3, ImageOff } from 'lucide-react'
import { catMeta } from './CategoryChip'
import { timeAgo } from './TopbarRecords'

const STEPS = [
  { Icon: ScanLine, title: 'Enter the Asset ID', text: 'Use a unique tag such as AST-1005 so it is easy to search later.' },
  { Icon: Tags, title: 'Pick category & status', text: 'Colours and icons follow the category everywhere in Track IT.' },
  { Icon: ImagePlus, title: 'Attach a photograph', text: 'A clear photo (max 8 MB) shows up in the gallery and records.' },
  { Icon: Save, title: 'Save to MongoDB', text: 'The record appears instantly on every connected screen.' },
]

/** Companion card under the "Register New Asset" form: quick steps + the latest records, built from live data. */
export default function RegisterGuide({ assets = [], total = 0 }) {
  const recent = assets.slice(0, 2)
  return (
    <div className="panel guide-card">
      <div className="guide-head">
        <div><h3>Registration guide</h3><p>Four quick steps to a perfect record</p></div>
        <span className="guide-count"><b>{total}</b> records</span>
      </div>

      <ol className="guide-steps">
        {STEPS.map(({ Icon, title, text }, i) => (
          <li key={title}>
            <span className="guide-ico"><Icon size={17} strokeWidth={2.3} /><em>{i + 1}</em></span>
            <div><strong>{title}</strong><small>{text}</small></div>
          </li>
        ))}
      </ol>

      <div className="guide-recent">
        <div className="guide-sub"><Clock3 size={14} /> Recently registered</div>
        {recent.map((a) => {
          const { c } = catMeta(a.category)
          return (
            <div className="guide-item" key={a.id} style={{ '--cat': c }}>
              <span className="guide-thumb">{a.photoUrl ? <img src={a.photoUrl} alt="" loading="lazy" /> : <ImageOff size={14} />}</span>
              <span className="guide-text"><strong>{a.assetId}</strong><small><i />{a.category}</small></span>
              <time>{timeAgo(a.createdAt)}</time>
            </div>
          )
        })}
        {!recent.length && <div className="guide-empty">Your first record will show up here.</div>}
      </div>

      <div className="guide-tip"><Lightbulb size={16} /><span><b>Pro tip:</b> scanners and ERP systems can create records automatically through <code>/api/ingest</code>.</span></div>
    </div>
  )
}
