import { CircleCheck, Archive, Wrench, Ban } from 'lucide-react'

// Lifecycle state of an asset. Must match STATUSES in backend/src/models/Asset.js
export const STATUSES = ['In use', 'In storage', 'Under repair', 'Retired']
export const STATUS = {
  'In use':       { c: '#047857', bg: '#d9f7e8', Icon: CircleCheck },
  'In storage':   { c: '#1d4ed8', bg: '#dfeafe', Icon: Archive },
  'Under repair': { c: '#b45309', bg: '#ffecc7', Icon: Wrench },
  Retired:        { c: '#64748b', bg: '#e8ecf2', Icon: Ban },
}
export const statusMeta = (s) => STATUS[s] || STATUS['In use']
// Blue-only version for the Asset status box
export const statusMetaBlue = (s) => (s === 'Under repair' ? { ...STATUS[s], c: '#0284c7', bg: '#dcf0fd' } : statusMeta(s))

export default function StatusBadge({ status = 'In use' }) {
  const { c, bg, Icon } = statusMeta(status)
  return <span className="chip status" style={{ color: c, background: bg }}><Icon size={13} strokeWidth={2.4} />{status}</span>
}
