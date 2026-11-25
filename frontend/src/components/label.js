import QRCode from 'qrcode'

// QR code that contains the Asset ID: a phone / scanner reads it and the ID can be pasted into the search box.
export const qrDataUrl = (text, size = 220) => QRCode.toDataURL(text, { width: size, margin: 1, color: { dark: '#1e1b4b', light: '#ffffff' } })

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/** Opens a clean print window with a small sticker label (QR + Asset ID + category + location). */
export async function printLabel(asset) {
  const qr = await qrDataUrl(asset.assetId, 360)
  const w = window.open('', '_blank', 'width=460,height=360')
  if (!w) throw new Error('Allow pop-ups to print the label')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Label ${esc(asset.assetId)}</title>
<style>
  @page { size: 80mm 40mm; margin: 0 }
  * { box-sizing: border-box; margin: 0 }
  body { font-family: system-ui, Arial, sans-serif; width: 80mm; height: 40mm; padding: 3.5mm; display: flex; gap: 4mm; align-items: center; color: #1e1b4b }
  .box { border: .4mm solid #1e1b4b; border-radius: 2.5mm; width: 100%; height: 100%; padding: 2.5mm; display: flex; gap: 3.5mm; align-items: center }
  img { width: 28mm; height: 28mm }
  .brand { font-size: 2.6mm; letter-spacing: .35mm; font-weight: 700; color: #6d3fd8 }
  .id { font-size: 5.6mm; font-weight: 800; margin: 1mm 0; word-break: break-all; line-height: 1.1 }
  .meta { font-size: 3mm; color: #3b3868; line-height: 1.35 }
</style></head><body><div class="box"><img src="${qr}" alt="QR"><div>
  <div class="brand">TRACK IT · ASSET</div><div class="id">${esc(asset.assetId)}</div>
  <div class="meta">${esc(asset.category)}${asset.location ? `<br>${esc(asset.location)}` : ''}</div></div></div>
<script>window.onload = () => setTimeout(() => { window.print(); window.close() }, 200)<\/script></body></html>`)
  w.document.close()
}
