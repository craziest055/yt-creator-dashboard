// backend/routes/youtubeRoutes.js
const express = require("express");
const router  = express.Router();
const { getChannelInfo, listRecentVideos } = require("../services/youtubeService");

function handleErr(err, res) {
  const msg = err.message || "";
  if (msg.includes("NO_TOKEN") || msg.includes("NO_REFRESH_TOKEN")) return res.status(401).json({ error: "not_connected", message: msg });
  if (msg.includes("quotaExceeded"))           return res.status(429).json({ error: "quotaExceeded", message: "API quota exceeded. Try again tomorrow." });
  if (msg.includes("insufficientPermissions")) return res.status(403).json({ error: "insufficientPermissions", message: "Reconnect your channel to grant permissions." });
  if (msg.includes("CHANNEL_NOT_FOUND"))       return res.status(404).json({ error: "channelNotFound", message: "No YouTube channel found." });
  res.status(500).json({ error: "youtube_error", message: msg });
}

router.get("/channel", async (req, res) => {
  try { res.json(await getChannelInfo()); } catch (err) { handleErr(err, res); }
});

router.get("/videos", async (req, res) => {
  try {
    const max = Math.min(parseInt(req.query.maxResults) || 20, 50);
    res.json(await listRecentVideos(max));
  } catch (err) { handleErr(err, res); }
});

module.exports = router;
