// backend/routes/uploadRoutes.js
const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");
const { uploadVideo } = require("../services/youtubeService");
const { getDb }       = require("../db/database");

const UPLOAD_DIR = path.join(__dirname, "../uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename:    (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g,"_")}`),
  }),
  fileFilter: (req, file, cb) => file.mimetype.startsWith("video/") ? cb(null,true) : cb(new Error("Only video files allowed.")),
  limits: { fileSize: 15*1024*1024*1024 },
});

router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video file uploaded." });
  const { title, description, tags, categoryId, privacyStatus } = req.body;
  if (!title?.trim()) { fs.unlink(req.file.path,()=>{}); return res.status(400).json({ error: "Title is required." }); }

  try {
    const result = await uploadVideo({ filePath:req.file.path, title:title.trim(), description:description||"", tags:tags||"", categoryId:categoryId||"22", privacyStatus:privacyStatus||"private", onProgress:p=>process.stdout.write(`\rUpload: ${p}%`) });
    try {
      const db = await getDb();
      db.run("INSERT OR REPLACE INTO upload_history (video_id,title,description,privacy_status,youtube_url) VALUES (?,?,?,?,?)",
        [result.videoId, result.title, description||"", result.privacyStatus, result.youtubeUrl]);
    } catch {}
    fs.unlink(req.file.path,()=>{});
    console.log("\n✅ Uploaded:", result.youtubeUrl);
    res.json({ success:true, ...result });
  } catch (err) {
    fs.unlink(req.file.path,()=>{});
    const msg = err.message||"";
    if (msg.includes("NO_TOKEN"))       return res.status(401).json({ error:"not_connected", message:"Connect your YouTube channel first." });
    if (msg.includes("quotaExceeded"))  return res.status(429).json({ error:"quotaExceeded", message:"Upload quota exceeded." });
    res.status(500).json({ error:"upload_failed", message:msg });
  }
});

router.get("/history", async (req, res) => {
  try {
    const db = await getDb();
    res.json(db.all("SELECT * FROM upload_history ORDER BY uploaded_at DESC LIMIT 50"));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.use((err,req,res,next) => { if(err) res.status(400).json({error:err.message}); else next(); });

module.exports = router;
