// backend/server.js
require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const path    = require("path");

const required = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"];
const missing  = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error("❌ Missing env vars:", missing.join(", "));
  console.error("   Copy .env.example to .env and fill in your values.");
  process.exit(1);
}

const app  = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "../frontend/public")));

const authRoutes      = require("./routes/authRoutes");
const youtubeRoutes   = require("./routes/youtubeRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const uploadRoutes    = require("./routes/uploadRoutes");

app.use("/api/auth",      authRoutes);
app.use("/api/youtube",   youtubeRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/upload",    uploadRoutes);

// OAuth callback — Google redirects here
app.get("/oauth2callback", (req, res, next) => {
  req.url = "/callback";
  authRoutes(req, res, next);
});

// Serve frontend for all other routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/public/index.html"));
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Internal server error", message: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🎬 YouTube Creator Dashboard`);
  console.log(`   → http://localhost:${PORT}`);
  console.log(`   → OAuth callback: http://localhost:${PORT}/oauth2callback\n`);
});
