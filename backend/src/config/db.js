import mongoose from "mongoose";
import Asset from "../models/Asset.js";
import IngestLog from "../models/IngestLog.js";
import ActivityLog from "../models/ActivityLog.js";
import Profile from "../models/Profile.js";

// Older databases have no assetKey yet: fill it in, then build the indexes.
async function migrate() {
  let fixed = 0;
  for await (const a of Asset.find({ assetKey: { $exists: false } }).select("assetId").lean().cursor()) {
    await Asset.updateOne({ _id: a._id }, { $set: { assetKey: String(a.assetId).trim().toLowerCase() } }); fixed++;
  }
  if (fixed) console.log(`[migrate] added assetKey to ${fixed} existing record(s)`);
  try { await Asset.createIndexes(); }
  catch (e) { throw new Error(`Cannot build the unique Asset ID index - duplicate Asset IDs (ignoring upper/lower case) already exist. Remove the duplicates and restart. (${e.message.slice(-120)})`); }
  await ActivityLog.createIndexes().catch((e) => console.warn("[migrate] activity-log index skipped:", e.message));
  await Profile.createIndexes().catch((e) => console.warn("[migrate] profile index skipped:", e.message));
  await IngestLog.createIndexes().catch((e) => console.warn("[migrate] ingest-log TTL index skipped:", e.message)); // optional (30-day auto cleanup)
}

// Records that were saved before the Activity Log existed have no history rows, so the page looked empty.
// Create the missing "created" (and "updated") rows once from the records themselves. Safe to run on every start.
async function backfillActivity() {
  const done = new Set(await ActivityLog.distinct("assetId", { action: "created" }));
  const rows = [];
  for await (const a of Asset.find().select("assetId category source createdAt updatedAt photoContentType").lean().cursor()) {
    if (done.has(a.assetId)) continue;
    rows.push({ action: "created", assetId: a.assetId, category: a.category || "", source: a.source || "manual", detail: a.photoContentType ? "with photograph" : "no photograph", createdAt: a.createdAt || new Date() });
    if (a.updatedAt && a.createdAt && new Date(a.updatedAt) - new Date(a.createdAt) > 2000)
      rows.push({ action: "updated", assetId: a.assetId, category: a.category || "", source: a.source || "manual", detail: "details changed", createdAt: a.updatedAt });
  }
  if (rows.length) { await ActivityLog.collection.insertMany(rows); console.log(`[migrate] restored ${rows.length} activity-log row(s) from existing records`); }
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/asset_management", { serverSelectionTimeoutMS: 5000 });
    console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    await migrate();
    await backfillActivity().catch((e) => console.warn("[migrate] activity-log backfill skipped:", e.message));
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    console.error("Is MongoDB running? Check MONGO_URI in backend/.env");
    process.exit(1);
  }
};

export default connectDB;
