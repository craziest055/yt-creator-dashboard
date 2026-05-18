// backend/routes/authRoutes.js
const express = require("express");
const router  = express.Router();
const { getAuthUrl, getOAuthClient } = require("../auth/googleOAuth");
const { saveTokens, loadTokenRecord, clearTokens } = require("../services/tokenService");
const { google } = require("googleapis");

router.get("/url", (req, res) => {
  try { res.json({ url: getAuthUrl() }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get("/callback", async (req, res) => {
  const { code, error } = req.query;
  if (error) {
    const m = { access_denied:"You denied access. Please try again.", redirect_uri_mismatch:"Redirect URI mismatch — check Google Cloud Console.", invalid_client:"Invalid credentials — check CLIENT_ID and CLIENT_SECRET." };
    return res.redirect(`/?error=${encodeURIComponent(m[error]||`OAuth error: ${error}`)}`);
  }
  if (!code) return res.redirect(`/?error=${encodeURIComponent("Authorization code missing. Please try again.")}`);

  try {
    const client = getOAuthClient();
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    const youtube    = google.youtube({ version: "v3", auth: client });
    const channelRes = await youtube.channels.list({ part: ["snippet"], mine: true });
    const channel    = channelRes.data.items?.[0];
    if (!channel) return res.redirect(`/?error=${encodeURIComponent("No YouTube channel found for this Google account.")}`);

    await saveTokens({ channelId: channel.id, channelTitle: channel.snippet.title, channelThumbnail: channel.snippet.thumbnails?.default?.url, tokens });
    res.redirect("/?connected=true");
  } catch (err) {
    let msg = "OAuth failed. ";
    if (err.message.includes("invalid_grant"))  msg += "Code expired — try connecting again.";
    else if (err.message.includes("invalid_client")) msg += "Invalid credentials — check CLIENT_ID and CLIENT_SECRET.";
    else msg += err.message;
    res.redirect(`/?error=${encodeURIComponent(msg)}`);
  }
});

router.get("/status", async (req, res) => {
  const record = await loadTokenRecord();
  if (!record || !record.refresh_token) return res.json({ connected: false });
  res.json({ connected: true, channelId: record.channel_id, channelTitle: record.channel_title, channelThumbnail: record.channel_thumbnail });
});

router.post("/disconnect", async (req, res) => {
  await clearTokens();
  res.json({ success: true });
});

module.exports = router;
