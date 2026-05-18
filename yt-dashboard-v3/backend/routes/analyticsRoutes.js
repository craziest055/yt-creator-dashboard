// backend/routes/analyticsRoutes.js
const express = require("express");
const router  = express.Router();
const { fetchAnalytics } = require("../services/analyticsService");

router.get("/", async (req, res) => {
  try {
    const { preset = "28days", startDate, endDate } = req.query;
    res.json(await fetchAnalytics({ preset, startDate, endDate }));
  } catch (err) {
    const msg = err.message || "";
    if (msg.includes("NO_TOKEN")) return res.status(401).json({ error: "not_connected", message: msg });
    if (msg.includes("quotaExceeded")) return res.status(429).json({ error: "quotaExceeded", message: "Quota exceeded." });
    res.status(500).json({ error: "analytics_error", message: msg });
  }
});

module.exports = router;
