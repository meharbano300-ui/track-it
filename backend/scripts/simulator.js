#!/usr/bin/env node
// Track IT - fake scanner / ERP feed.
// Sends machine-generated records to POST /api/ingest so you can watch them appear on every dashboard with nobody typing.
//
//   node scripts/simulator.js                         one record every 3 s, forever (Ctrl+C to stop)
//   node scripts/simulator.js --count 10 --interval 1 stop after 10 records
//   node scripts/simulator.js --url http://192.168.1.20:5000 --key MY_SECRET --source forklift-gate
//   node scripts/simulator.js --batch 25              send 25 records in ONE request (bulk import)
import zlib from "node:zlib";

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : def; };
const URL_ = arg("url", "http://localhost:5000").replace(/\/$/, "");
const KEY = arg("key", process.env.INGEST_API_KEY || "");
const SOURCE = arg("source", "scanner-sim");
const INTERVAL = Number(arg("interval", 3)) * 1000;
const COUNT = Number(arg("count", 0));
const BATCH = Number(arg("batch", 0));

const CATEGORIES = [["Camera", [124, 58, 237]], ["Lenses", [37, 99, 235]], ["Tripod", [180, 83, 9]], ["Microphones", [14, 116, 144]], ["Lights", [202, 138, 4]], ["Batteries", [194, 65, 12]], ["Cables", [51, 65, 85]], ["Computer", [15, 118, 110]], ["Machinery", [220, 74, 28]], ["Tools", [21, 128, 61]]];
const PLACES = ["Dock A", "Dock B", "Rack 3 / Shelf 2", "Cold room", "Workshop", "Dispatch bay"];
const STATUSES = ["In use", "In use", "In storage", "Under repair"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// tiny PNG encoder (solid-colour gradient) so automated records also carry a photograph
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, sum]); };
function png([r, g, b], w = 160, h = 120) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const f = 0.55 + 0.45 * (x / w) * (1 - y / (2 * h)); const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = r * f; raw[o + 1] = g * f; raw[o + 2] = b * f; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const record = () => { const [category, rgb] = pick(CATEGORIES); return { assetId: `SIM-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`, category, location: pick(PLACES), status: pick(STATUSES), notes: `Scanned by ${SOURCE}`, photoBase64: `data:image/png;base64,${png(rgb).toString("base64")}` }; };

async function send(assets) {
  const res = await fetch(`${URL_}/api/ingest`, { method: "POST", headers: { "Content-Type": "application/json", ...(KEY ? { "x-api-key": KEY } : {}) }, body: JSON.stringify({ source: SOURCE, assets }) });
  const out = await res.json().catch(() => ({}));
  console.log(`${new Date().toLocaleTimeString()}  HTTP ${res.status}  created=${out.created ?? 0} duplicates=${out.duplicates ?? 0} failed=${out.failed ?? 0}${out.error ? "  " + out.error : ""}${out.records?.length ? "  -> " + out.records.slice(0, 3).join(", ") + (out.records.length > 3 ? " ..." : "") : ""}`);
  if (res.status === 401) { console.error("Wrong or missing API key (use --key)."); process.exit(1); }
}

console.log(`Track IT simulator -> ${URL_}  source="${SOURCE}"${KEY ? "  (API key set)" : ""}`);
if (BATCH) { await send(Array.from({ length: BATCH }, record)); process.exit(0); }
let sent = 0;
const tick = async () => { try { await send([record()]); } catch (e) { console.error("Cannot reach server:", e.message); } if (COUNT && ++sent >= COUNT) process.exit(0); };
await tick(); setInterval(tick, INTERVAL);
