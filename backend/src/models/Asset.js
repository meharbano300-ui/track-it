import mongoose from "mongoose";

const assetSchema = new mongoose.Schema(
  {
    assetId: { type: String, required: true, trim: true, maxlength: 50 },
    // lower-case copy of assetId: gives a case-insensitive UNIQUE key that works on every MongoDB-compatible server (no collation needed)
    assetKey: { type: String, required: true, maxlength: 50 },
    category: { type: String, required: true, trim: true, maxlength: 50, index: true },
    location: { type: String, trim: true, maxlength: 80, default: "" },
    notes: { type: String, trim: true, maxlength: 300, default: "" },
    // The photograph itself is stored as BSON binary in MongoDB (not on the server filesystem).
    photoData: { type: Buffer, default: undefined },
    photoContentType: { type: String, default: null },
    // lifecycle state of the asset (records created before this field existed are treated as "In use")
    status: { type: String, default: "In use", trim: true, maxlength: 20, index: true },
    // where the record came from: "manual" (web form) or the name of an automated system (scanner, erp, api, ...)
    source: { type: String, default: "manual", trim: true, maxlength: 30, index: true },
  },
  { timestamps: true, autoIndex: false } // indexes are built in config/db.js after existing rows are migrated
);

assetSchema.pre("validate", function () { if (this.assetId) this.assetKey = String(this.assetId).trim().toLowerCase(); });
assetSchema.index({ assetKey: 1 }, { unique: true });
assetSchema.index({ createdAt: -1 });

export const STATUSES = ["In use", "In storage", "Under repair", "Retired"];
export const normStatus = (v) => STATUSES.find((s) => s.toLowerCase() === String(v ?? "").trim().toLowerCase()) || "In use";

export const keyOf = (assetId) => ({ assetKey: String(assetId ?? "").trim().toLowerCase() });

assetSchema.set("toJSON", {
  transform: (_doc, r) => ({
    id: r._id,
    assetId: r.assetId,
    category: r.category,
    location: r.location || "",
    notes: r.notes || "",
    status: r.status || "In use",
    source: r.source,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    // updatedAt in the query string busts the browser cache when the photo is replaced
    photoUrl: r.photoContentType ? `/api/assets/${encodeURIComponent(r.assetId)}/photo?v=${new Date(r.updatedAt).getTime()}` : null,
  }),
});

export default mongoose.model("Asset", assetSchema);
