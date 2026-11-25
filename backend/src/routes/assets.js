import { Router } from "express";
import { upload } from "../middleware/upload.js";
import * as c from "../controllers/assetController.js";
import { sseHandler } from "../events.js";

const r = Router();
r.get("/events", sseHandler);
r.get("/stats", c.stats);
r.get("/gallery", c.gallery);
r.get("/export.csv", c.exportCsv);

// Records
r.get("/assets", c.list);
r.get("/assets/:assetId/photo", c.getPhoto);
r.get("/assets/:assetId", c.getOne);
r.post("/assets", upload.single("photo"), c.create);            // web form (manual) or machines (needs x-api-key when configured)
r.patch("/assets/:assetId", upload.single("photo"), c.update);
r.delete("/assets/:assetId", c.remove);

// Activity log + profile
r.get("/activity", c.activity);
r.get("/profile", c.getProfile);
r.get("/profile/photo", c.getProfilePhoto);
r.put("/profile", upload.single("photo"), c.saveProfile);

// Automated data feeds (scanner / ERP / IoT / scripts)
r.post("/ingest", c.requireKey, c.ingest);
r.get("/automation", c.automation);
r.post("/automation/demo-scan", c.demoScan);
export default r;
