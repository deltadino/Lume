const multer = require("multer");
const path = require("path");
const fs = require("fs");
const dir = path.join(process.cwd(), "uploads");
fs.mkdirSync(dir, { recursive: true });
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  cb(allowed.includes(file.mimetype) ? null : new Error("Разрешены только JPG, PNG и WEBP"), allowed.includes(file.mimetype));
};
module.exports = multer({ storage, fileFilter, limits: { fileSize: 3 * 1024 * 1024 } });
