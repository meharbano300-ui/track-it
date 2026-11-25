import crypto from "node:crypto";
import Asset, { keyOf, normStatus, STATUSES } from "../models/Asset.js";
import IngestLog from "../models/IngestLog.js";
import ActivityLog from "../models/ActivityLog.js";
import Profile from "../models/Profile.js";
import { broadcast } from "../events.js";

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._\-/]{0,49}$/;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_PHOTO = 8 * 1024 * 1024;
const LIST_FIELDS = "assetId category location notes status source createdAt updatedAt photoContentType";
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clean = (v, max) => String(v ?? "").trim().slice(0, max);
// audit trail helper: never blocks or breaks the main operation
const logActivity = (action, assetId, category, source, detail = "") => ActivityLog.create({ action, assetId, category, source, detail }).catch((e) => console.error("[activity-log] could not save row:", e.message));
const httpError = (status, message) => Object.assign(new Error(message), { status });

/* ---------- API key (automated clients) ---------- */
export const keyRequired = () => Boolean(process.env.INGEST_API_KEY);
export function keyOk(req) {
  const key = process.env.INGEST_API_KEY;
  if (!key) return true;
  const given = String(req.get("x-api-key") ?? "");
  const h = (s) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(given), h(key));
}
// route guard for endpoints that are only meant for machines
export const requireKey = (req, res, next) => (keyOk(req) ? next() : res.status(401).json({ error: "Invalid or missing x-api-key header" }));

/* ---------- shared create logic (web form AND automated feeds use the same function) ---------- */
function detectImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.length > 6 && buf.toString("ascii", 0, 3) === "GIF") return "image/gif";
  return null;
}

function photoFromBase64(value) {
  const m = /^data:([\w/+.-]+);base64,(.*)$/s.exec(String(value));
  const raw = m ? m[2] : String(value);
  const buf = Buffer.from(raw, "base64");
  if (!buf.length) throw httpError(400, "photoBase64 is empty or invalid");
  if (buf.length > MAX_PHOTO) throw httpError(413, "Image is too large (max 8 MB)");
  const type = detectImage(buf);
  if (!type || !ALLOWED_MIME.has(type)) throw httpError(400, "photoBase64 is not a JPG, PNG, WEBP or GIF image");
  return { photoData: buf, photoContentType: type };
}

export async function createRecord({ assetId, category, source = "manual", location = "", notes = "", status, photoData, photoContentType }) {
  assetId = clean(assetId, 60); category = clean(category, 60);
  if (!ID_RE.test(assetId)) throw httpError(400, "Asset ID is required (letters, numbers, - _ . / only, max 50 chars)");
  if (!category || category.length > 50) throw httpError(400, "Asset category is required");
  if (source === "manual" && !photoData) throw httpError(400, "Asset photograph is required");
  try {
    const doc = await Asset.create({ assetId, category, source, location: clean(location, 80), notes: clean(notes, 300), status: normStatus(status), photoData, photoContentType: photoData ? photoContentType : null });
    console.log(`[MongoDB] saved "${assetId}" (${category}, source=${source}, photo=${Boolean(photoData)}) -> ${Asset.db.name}.${Asset.collection.name}`);
    const dto = doc.toJSON();
    await logActivity("created", assetId, category, source, photoData ? "with photograph" : "no photograph");
    broadcast("asset:created", dto);
    return dto;
  } catch (e) {
    if (e.code === 11000) throw Object.assign(httpError(409, `Asset ID "${assetId}" already exists`), { duplicate: true });
    throw e;
  }
}

/* ---------- assets ---------- */
export const list = wrap(async (req, res) => {
  const q = clean(req.query.search, 60);
  const category = clean(req.query.category, 60);
  const source = clean(req.query.source, 30);
  const status = clean(req.query.status, 20);
  const filter = {};
  if (status) filter.status = normStatus(status) === "In use" ? { $in: ["In use", null] } : normStatus(status); // old rows without a status count as "In use"
  if (q) filter.assetId = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (category) filter.category = category;
  if (source === "automated") filter.source = { $ne: "manual" };
  else if (source) filter.source = source;
  res.json(await Asset.find(filter).select(LIST_FIELDS).sort({ createdAt: -1 }).limit(500));
});

export const getOne = wrap(async (req, res) => {
  const row = await Asset.findOne(keyOf(req.params.assetId)).select(LIST_FIELDS);
  if (!row) return res.status(404).json({ error: "Asset not found" });
  res.json(row);
});

export const getPhoto = wrap(async (req, res) => {
  const row = await Asset.findOne(keyOf(req.params.assetId)).select("photoData photoContentType");
  if (!row?.photoData?.length) return res.status(404).json({ error: "Asset photograph not found" });
  res.set("Content-Type", row.photoContentType || "application/octet-stream");
  res.set("Cache-Control", "private, max-age=3600");
  res.send(row.photoData);
});

// Web form (multipart) and machine clients (multipart or JSON) both land here.
export const create = wrap(async (req, res) => {
  const source = clean(req.body.source, 30) || "manual";
  if (source !== "manual" && !keyOk(req)) return res.status(401).json({ error: "Automated sources must send a valid x-api-key header" });
  const dto = await createRecord({
    assetId: req.body.assetId, category: req.body.category, source, location: req.body.location, notes: req.body.notes, status: req.body.status,
    photoData: req.file?.buffer, photoContentType: req.file?.mimetype,
  });
  res.status(201).json(dto);
});

export const update = wrap(async (req, res) => {
  const row = await Asset.findOne(keyOf(req.params.assetId));
  if (!row) return res.status(404).json({ error: "Asset not found" });
  if (req.body.category !== undefined) {
    const category = clean(req.body.category, 60);
    if (!category || category.length > 50) return res.status(400).json({ error: "Asset category is required" });
    row.category = category;
  }
  if (req.body.location !== undefined) row.location = clean(req.body.location, 80);
  if (req.body.notes !== undefined) row.notes = clean(req.body.notes, 300);
  if (req.body.status !== undefined) row.status = normStatus(req.body.status);
  if (req.file) { row.photoData = req.file.buffer; row.photoContentType = req.file.mimetype; }
  await row.save();
  console.log(`[MongoDB] updated "${row.assetId}"`);
  const dto = row.toJSON();
  await logActivity("updated", row.assetId, row.category, row.source, req.file ? "details and photograph changed" : "details changed");
  broadcast("asset:updated", dto);
  res.json(dto);
});

export const remove = wrap(async (req, res) => {
  const row = await Asset.findOneAndDelete(keyOf(req.params.assetId));
  if (!row) return res.status(404).json({ error: "Asset not found" });
  console.log(`[MongoDB] deleted "${row.assetId}"`);
  await logActivity("deleted", row.assetId, row.category, row.source, "record removed");
  broadcast("asset:deleted", { assetId: row.assetId, category: row.category });
  res.status(204).end();
});

export const stats = wrap(async (_req, res) => {
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const [total, thisMonth, automated, cats, sts] = await Promise.all([
    Asset.countDocuments(),
    Asset.countDocuments({ createdAt: { $gte: monthStart } }),
    Asset.countDocuments({ source: { $ne: "manual" } }),
    Asset.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Asset.aggregate([{ $group: { _id: { $ifNull: ["$status", "In use"] }, count: { $sum: 1 } } }]),
  ]);
  const byStatus = new Map(sts.map((x) => [x._id, x.count]));
  res.json({ total, thisMonth, automated, statuses: STATUSES.map((name) => ({ status: name, count: byStatus.get(name) ?? 0 })), categories: cats.map((c) => ({ category: c._id, count: c.count })), db: { name: Asset.db.name, collection: Asset.collection.name } });
});

/* ---------- gallery: one entry per category, cover photo = newest record that has a photograph ---------- */
export const gallery = wrap(async (_req, res) => {
  const [cats, photos] = await Promise.all([
    Asset.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }]),
    Asset.aggregate([{ $match: { photoContentType: { $ne: null } } }, { $group: { _id: "$category", withPhoto: { $sum: 1 } } }]),
  ]);
  const photoCount = new Map(photos.map((p) => [p._id, p.withPhoto]));
  const covers = await Promise.all(cats.map((c) => Asset.findOne({ category: c._id, photoContentType: { $ne: null } }).sort({ createdAt: -1 }).select("assetId updatedAt")));
  res.json(cats.map((c, i) => ({
    category: c._id, count: c.count, withPhoto: photoCount.get(c._id) ?? 0,
    coverUrl: covers[i] ? `/api/assets/${encodeURIComponent(covers[i].assetId)}/photo?v=${new Date(covers[i].updatedAt).getTime()}` : null,
  })));
});

/* ---------- automation ---------- */
const logRequest = (req, endpoint, source, r) =>
  IngestLog.create({ source, endpoint, received: r.received, created: r.created, duplicates: r.duplicates, failed: r.failed, problems: r.errors.slice(0, 5), ip: req.ip }).catch(() => {});

// POST /api/ingest   JSON: one record, an array, or { source, assets: [...] }.  Photo optional (photoBase64).
// Idempotent: an Asset ID that already exists is reported as "duplicate" and skipped, so a scanner can safely retry.
export const ingest = wrap(async (req, res) => {
  const body = req.body ?? {};
  const items = Array.isArray(body) ? body : Array.isArray(body.assets) ? body.assets : body.assetId ? [body] : null;
  if (!items?.length) return res.status(400).json({ error: "Send a record {assetId, category}, an array, or {assets:[...]}" });
  if (items.length > 500) return res.status(413).json({ error: "Maximum 500 records per request" });
  const defaultSource = clean(body.source ?? req.get("x-source"), 30) || "api";
  const result = { received: items.length, created: 0, duplicates: 0, failed: 0, errors: [], records: [] };
  for (const [i, item] of items.entries()) {
    try {
      let src = clean(item?.source, 30) || defaultSource;
      if (src === "manual") src = "api"; // "manual" is reserved for the web form
      const photo = item?.photoBase64 ? photoFromBase64(item.photoBase64) : {};
      const dto = await createRecord({ assetId: item?.assetId, category: item?.category, source: src, location: item?.location, notes: item?.notes, status: item?.status, ...photo });
      result.created++; result.records.push(dto.assetId);
    } catch (e) {
      if (e.duplicate) result.duplicates++;
      else { result.failed++; result.errors.push(`#${i + 1} ${item?.assetId ?? ""}: ${e.message}`); }
    }
  }
  await logRequest(req, "/api/ingest", defaultSource, result);
  res.status(result.created ? 201 : result.failed ? 400 : 200).json(result);
});

export const automation = wrap(async (_req, res) => {
  const [bySource, logs, last] = await Promise.all([
    Asset.aggregate([{ $group: { _id: "$source", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    IngestLog.find().sort({ createdAt: -1 }).limit(15),
    Asset.findOne({ source: { $ne: "manual" } }).sort({ createdAt: -1 }).select("assetId createdAt source"),
  ]);
  const lasts = await Promise.all(bySource.map((s) => Asset.findOne({ source: s._id }).sort({ createdAt: -1 }).select("createdAt")));
  res.json({
    keyRequired: keyRequired(),
    demoTools: process.env.ENABLE_DEMO_TOOLS !== "false",
    bySource: bySource.map((s, i) => ({ source: s._id, count: s.count, last: lasts[i]?.createdAt ?? null })),
    logs, lastAutomated: last ? { assetId: last.assetId, source: last.source, at: last.createdAt } : null,
  });
});

// Demo "scanner": lets you press a button and watch a machine-generated record arrive without typing.
const DEMO_CATEGORIES = ["Camera", "Lenses", "Tripod", "Microphones", "Lights", "Batteries", "Cables", "Computer", "Machinery", "Tools"];
const DEMO_PLACES = ["Dock A", "Dock B", "Rack 3 / Shelf 2", "Cold room", "Workshop", "Dispatch bay"];
export const demoScan = wrap(async (req, res) => {
  if (process.env.ENABLE_DEMO_TOOLS === "false") return res.status(404).json({ error: "Demo tools are disabled" });
  const pick = (a) => a[crypto.randomInt(a.length)];
  const result = { received: 1, created: 0, duplicates: 0, failed: 0, errors: [], records: [] };
  for (let attempt = 0; attempt < 5 && !result.created; attempt++) {
    try {
      const dto = await createRecord({ assetId: `SCN-${crypto.randomInt(1000, 9999)}`, category: pick(DEMO_CATEGORIES), source: "scanner-demo", location: pick(DEMO_PLACES), notes: "Auto-registered by the demo scanner" });
      result.created = 1; result.records.push(dto.assetId);
    } catch (e) { if (!e.duplicate) { result.failed = 1; result.errors.push(e.message); break; } }
  }
  await logRequest(req, "/api/automation/demo-scan", "scanner-demo", result);
  res.status(result.created ? 201 : 500).json(result);
});

/* ---------- CSV export ---------- */
const csvCell = (v) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
export const exportCsv = wrap(async (_req, res) => {
  res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="track-it-assets-${new Date().toISOString().slice(0, 10)}.csv"` });
  res.write("﻿Asset ID,Category,Status,Location,Notes,Source,Has photo,Created at\r\n");
  for await (const a of Asset.find().select(LIST_FIELDS).sort({ createdAt: -1 }).lean().cursor())
    res.write([a.assetId, a.category, a.status || "In use", a.location, a.notes, a.source, a.photoContentType ? "yes" : "no", a.createdAt].map(csvCell).join(",") + "\r\n");
  res.end();
});

/* ---------- activity log (audit trail, stored in MongoDB collection "activitylogs") ---------- */
export const activity = wrap(async (req, res) => {
  const action = clean(req.query.action, 10);
  const q = clean(req.query.search, 60);
  const filter = {};
  if (["created", "updated", "deleted"].includes(action)) filter.action = action;
  if (q) filter.assetId = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const limit = Math.min(Number(req.query.limit) || 100, 300);
  const [rows, counts] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).limit(limit),
    ActivityLog.aggregate([{ $group: { _id: "$action", count: { $sum: 1 } } }]),
  ]);
  const c = Object.fromEntries(counts.map((x) => [x._id, x.count]));
  res.json({ rows, totals: { created: c.created ?? 0, updated: c.updated ?? 0, deleted: c.deleted ?? 0 } });
});

/* ---------- profile (MongoDB collection "profiles") ---------- */
const getProfileDoc = async () => (await Profile.findOne({ key: "admin" })) || Profile.create({ key: "admin" });
export const getProfile = wrap(async (_req, res) => res.json(await getProfileDoc()));
export const saveProfile = wrap(async (req, res) => {
  const p = await getProfileDoc();
  for (const [f, max] of [["name", 60], ["role", 40], ["email", 80], ["phone", 30], ["department", 60], ["bio", 300]]) {
    if (req.body[f] !== undefined) p[f] = clean(req.body[f], max);
  }
  if (!p.name) return res.status(400).json({ error: "Name is required" });
  if (req.file) {
    if (!ALLOWED_MIME.has(detectImage(req.file.buffer) || "")) return res.status(400).json({ error: "Photo must be a JPG, PNG, WEBP or GIF image" });
    p.photoData = req.file.buffer; p.photoContentType = req.file.mimetype;
  }
  await p.save();
  res.json(p);
});
export const getProfilePhoto = wrap(async (_req, res) => {
  const p = await Profile.findOne({ key: "admin" }).select("photoData photoContentType");
  if (!p?.photoData?.length) return res.status(404).json({ error: "No profile photo" });
  res.set("Content-Type", p.photoContentType || "application/octet-stream");
  res.set("Cache-Control", "private, max-age=3600");
  res.send(p.photoData);
});
