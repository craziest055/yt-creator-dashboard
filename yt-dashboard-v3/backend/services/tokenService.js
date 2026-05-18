// backend/services/tokenService.js
const { getDb }        = require("../db/database");
const { getOAuthClient } = require("../auth/googleOAuth");

async function saveTokens({ channelId, channelTitle, channelThumbnail, tokens }) {
  const db = await getDb();
  db.namedRun(`
    INSERT INTO oauth_tokens
      (channel_id, channel_title, channel_thumbnail, access_token, refresh_token, token_type, expiry_date, scope)
    VALUES
      (@channelId, @channelTitle, @channelThumbnail, @accessToken, @refreshToken, @tokenType, @expiryDate, @scope)
  `, {
    channelId, channelTitle, channelThumbnail,
    accessToken:  tokens.access_token,
    refreshToken: tokens.refresh_token || null,
    tokenType:    tokens.token_type    || "Bearer",
    expiryDate:   tokens.expiry_date   || null,
    scope:        tokens.scope         || null,
  });
  // If duplicate channel, update instead
  // (sql.js doesn't support ON CONFLICT easily, so we do a separate UPDATE)
  db.namedRun(`
    UPDATE oauth_tokens SET
      channel_title     = @channelTitle,
      channel_thumbnail = @channelThumbnail,
      access_token      = @accessToken,
      refresh_token     = CASE WHEN @refreshToken IS NOT NULL THEN @refreshToken ELSE refresh_token END,
      token_type        = @tokenType,
      expiry_date       = @expiryDate,
      scope             = @scope,
      updated_at        = strftime('%s','now')
    WHERE channel_id = @channelId
  `, {
    channelId, channelTitle, channelThumbnail,
    accessToken:  tokens.access_token,
    refreshToken: tokens.refresh_token || null,
    tokenType:    tokens.token_type    || "Bearer",
    expiryDate:   tokens.expiry_date   || null,
    scope:        tokens.scope         || null,
  });
}

async function loadTokenRecord() {
  const db = await getDb();
  return db.get("SELECT * FROM oauth_tokens LIMIT 1");
}

async function getAuthenticatedClient() {
  const record = await loadTokenRecord();
  if (!record)               throw new Error("NO_TOKEN: No connected YouTube channel. Please connect via OAuth.");
  if (!record.refresh_token) throw new Error("NO_REFRESH_TOKEN: Refresh token missing. Please reconnect.");

  const client = getOAuthClient();
  client.setCredentials({
    access_token:  record.access_token,
    refresh_token: record.refresh_token,
    token_type:    record.token_type,
    expiry_date:   record.expiry_date,
  });

  const isExpired = record.expiry_date && record.expiry_date < Date.now() + 60_000;
  if (isExpired) {
    const { credentials } = await client.refreshAccessToken();
    client.setCredentials(credentials);
    const db = await getDb();
    db.run(
      "UPDATE oauth_tokens SET access_token=?, expiry_date=?, updated_at=strftime('%s','now') WHERE channel_id=?",
      [credentials.access_token, credentials.expiry_date, record.channel_id]
    );
  }

  return client;
}

async function clearTokens() {
  const db = await getDb();
  db.run("DELETE FROM oauth_tokens");
}

async function isConnected() {
  const r = await loadTokenRecord();
  return !!(r && r.refresh_token);
}

module.exports = { saveTokens, loadTokenRecord, getAuthenticatedClient, clearTokens, isConnected };
