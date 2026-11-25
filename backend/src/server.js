import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import assets from "./routes/assets.js";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { liveClients } from "./events.js";
import Asset from "./models/Asset.js";

const app = express();
const PORT = process.env.PORT || 5000;
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "frontend", "dist");

app.use(cors());
app.use(express.json({ limit: "14mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", async (_req, res) => {
  const up = mongoose.connection.readyState === 1;
  res.status(up ? 200 : 503).json({
    status: up ? "ok" : "database-down", database: mongoose.connection.name, host: mongoose.connection.host,
    collection: Asset.collection.name, records: up ? await Asset.estimatedDocumentCount() : null, liveClients: liveClients(),
  });
});
// never pretend to save when MongoDB is down
app.use("/api", (req, res, next) =>
  req.path === "/events" || mongoose.connection.readyState === 1 ? next() : res.status(503).json({ error: "Database is not connected" }));
app.use("/api", assets);

// Production: serve the built React app from this same server -> one URL for every device on the LAN.
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(DIST, "index.html")));
}

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.code === "LIMIT_FILE_SIZE" ? 413 : err.status || 500;
  const msg = err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 8 MB)" : status === 500 ? "Internal server error" : err.message;
  if (status === 500) console.error(err);
  res.status(status).json({ error: msg });
});

await connectDB();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Track IT server running on port ${PORT}`);
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list ?? []) if (i.family === "IPv4" && !i.internal) console.log(`  Network: http://${i.address}:${PORT}`);
});
