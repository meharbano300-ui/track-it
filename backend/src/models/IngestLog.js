import mongoose from "mongoose";

// One row per automated request (scanner, ERP, IoT gateway, script ...). Lets operators see that the integration is alive.
const ingestLogSchema = new mongoose.Schema(
  {
    source: { type: String, default: "api", maxlength: 30 },
    endpoint: { type: String, maxlength: 60 },
    received: { type: Number, default: 0 },
    created: { type: Number, default: 0 },
    duplicates: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    problems: { type: [String], default: [] },
    ip: { type: String, maxlength: 60 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
ingestLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }); // keep 30 days

ingestLogSchema.set("toJSON", {
  transform: (_d, r) => ({ id: r._id, source: r.source, endpoint: r.endpoint, received: r.received, created: r.created, duplicates: r.duplicates, failed: r.failed, problems: r.problems, createdAt: r.createdAt }),
});

export default mongoose.model("IngestLog", ingestLogSchema);
