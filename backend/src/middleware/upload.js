import multer from "multer";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

// Memory storage lets the controller persist the image bytes in MongoDB with the asset record.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.has(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Only JPG, PNG, WEBP or GIF images are allowed"), { status: 400 })),
});
