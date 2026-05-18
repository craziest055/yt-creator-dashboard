// backend/auth/googleOAuth.js
const { google } = require("googleapis");

function getOAuthClient() {
  const clientId     = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri  = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientId.endsWith(".apps.googleusercontent.com")) {
    throw new Error("GOOGLE_CLIENT_ID is missing or invalid. It must end with .apps.googleusercontent.com");
  }
  if (!clientSecret) {
    throw new Error("GOOGLE_CLIENT_SECRET is missing. It should start with GOCSPX-");
  }
  if (!redirectUri) {
    throw new Error("GOOGLE_REDIRECT_URI is missing.");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
];

function getAuthUrl() {
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
  });
}

module.exports = { getOAuthClient, getAuthUrl, SCOPES };
