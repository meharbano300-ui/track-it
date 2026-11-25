import { Laptop, Monitor, Printer, Armchair, Cpu, Factory, Wrench, Package, Keyboard, Camera, Aperture, Lightbulb, Mic2, Cable, BatteryFull, MemoryStick, Video, Focus, Move3d } from 'lucide-react'

// One colour per category -> instantly recognisable in table, grid, chart and form.
export const CAT = {
  Laptop:      { c: '#2563eb', bg: '#e3ecff', Icon: Laptop },
  Computer:    { c: '#0f766e', bg: '#d5f3ee', Icon: Monitor },
  Printer:     { c: '#7c3aed', bg: '#ece4ff', Icon: Printer },
  Furniture:   { c: '#b45309', bg: '#fdebcf', Icon: Armchair },
  Electronics: { c: '#db2777', bg: '#fde1ef', Icon: Cpu },
  Machinery:   { c: '#dc4a1c', bg: '#fde4d9', Icon: Factory },
  Tools:       { c: '#15803d', bg: '#d8f3e0', Icon: Wrench },
  Other:       { c: '#475569', bg: '#e6eaf0', Icon: Package },
  Macbook:     { c: '#4f46e5', bg: '#e6e5ff', Icon: Laptop },
  Keyboard:    { c: '#0f766e', bg: '#d5f3ee', Icon: Keyboard },
  Camera:      { c: '#7c3aed', bg: '#ece4ff', Icon: Camera },
  Lenses:      { c: '#2563eb', bg: '#e3ecff', Icon: Aperture },
  Tripod:      { c: '#b45309', bg: '#fdebcf', Icon: Focus },
  Stabilizers: { c: '#db2777', bg: '#fde1ef', Icon: Move3d },
  Microphones: { c: '#0e7490', bg: '#d6f1f7', Icon: Mic2 },
  Lights:      { c: '#a16207', bg: '#fdf0c4', Icon: Lightbulb },
  Filters:     { c: '#0369a1', bg: '#dcf0fc', Icon: Video },
  'Memory Cards': { c: '#9333ea', bg: '#f0e3ff', Icon: MemoryStick },
  Cables:      { c: '#334155', bg: '#e3e8ef', Icon: Cable },
  Batteries:   { c: '#c2410c', bg: '#fde4d3', Icon: BatteryFull },
}
// categories sent by automated systems may be unknown -> neutral style
export const catMeta = (name) => CAT[name] || CAT.Other
// Blue-only version, used by the Asset Categories / Asset status / Live activity boxes (no orange / brown there)
const WARM_TO_BLUE = { '#b45309': { c: '#0284c7', bg: '#dcf0fd' }, '#dc4a1c': { c: '#1d4ed8', bg: '#e0e8ff' }, '#a16207': { c: '#0ea5e9', bg: '#dcf3fd' }, '#c2410c': { c: '#3b82f6', bg: '#e0ecff' } }
export const catMetaBlue = (name) => { const m = catMeta(name); return WARM_TO_BLUE[m.c] ? { ...m, ...WARM_TO_BLUE[m.c] } : m }

// Solid gradient tile with a white icon: reads like a real app icon, high contrast on any background.
export const tileStyle = (c) => ({ background: `linear-gradient(135deg, ${c}, ${c}b8)`, color: '#fff', boxShadow: `0 6px 14px ${c}40` })

export default function CategoryChip({ category }) {
  const { c, bg, Icon } = catMeta(category)
  return <span className="chip" style={{ color: c, background: bg }}><Icon size={14} strokeWidth={2.2} />{category}</span>
}
