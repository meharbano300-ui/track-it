import mongoose from "mongoose";

// Audit trail: one row for every create / update / delete of an asset (who/what/when/where it came from).
// Unlike the asset itself, this row survives deletion, so the history of removed records is never lost.
const activitySchema = new mongoose.Schema(
  {
    action: { type: String, enum: ["created", "updated", "deleted"], required: true, index: true },
    assetId: { type: String, required: true, maxlength: 60, index: true },
    category: { type: String, default: "", maxlength: 60 },
    source: { type: String, default: "manual", maxlength: 30 },
    detail: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
activitySchema.index({ createdAt: -1 });

activitySchema.set("toJSON", {
  transform: (_d, r) => ({ id: r._id, action: r.action, assetId: r.assetId, category: r.category, source: r.source, detail: r.detail, createdAt: r.createdAt }),
});

export default mongoose.model("ActivityLog", activitySchema);
