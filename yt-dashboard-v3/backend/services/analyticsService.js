// backend/services/analyticsService.js
const { google } = require("googleapis");
const { getAuthenticatedClient } = require("./tokenService");
const { getChannelInfo } = require("./youtubeService");

async function getAnalytics() {
  const auth = await getAuthenticatedClient();
  return google.youtubeAnalytics({ version: "v2", auth });
}

function toApiDate(date) {
  return date.toISOString().split("T")[0];
}

function resolveDateRange(preset, startDate, endDate) {
  const today = new Date();
  const end   = toApiDate(today);

  if (preset === "7days") {
    const start = new Date(today); start.setDate(start.getDate() - 6);
    return { startDate: toApiDate(start), endDate: end };
  }
  if (preset === "thisMonth") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: toApiDate(start), endDate: end };
  }
  if (preset === "custom" && startDate && endDate) {
    return { startDate, endDate };
  }
  // Default: 28 days
  const start = new Date(today); start.setDate(start.getDate() - 27);
  return { startDate: toApiDate(start), endDate: end };
}

async function fetchAnalytics({ preset = "28days", startDate, endDate } = {}) {
  const youtubeAnalytics = await getAnalytics();
  const channelInfo      = await getChannelInfo();
  const { startDate: sd, endDate: ed } = resolveDateRange(preset, startDate, endDate);

  const metrics = [
    "views", "estimatedMinutesWatched", "averageViewDuration",
    "likes", "comments", "shares", "subscribersGained", "subscribersLost",
  ].join(",");

  const res = await youtubeAnalytics.reports.query({
    ids:       `channel==${channelInfo.id}`,
    startDate: sd,
    endDate:   ed,
    metrics,
    dimensions: "day",
    sort:       "day",
  });

  const rows          = res.data.rows          || [];
  const columnHeaders = res.data.columnHeaders || [];

  const data = rows.map(row => {
    const obj = {};
    columnHeaders.forEach((col, i) => { obj[col.name] = row[i]; });
    return obj;
  });

  const totals = {};
  columnHeaders.forEach(col => {
    if (col.name === "day") return;
    totals[col.name] = data.reduce((sum, row) => sum + (Number(row[col.name]) || 0), 0);
  });
  if (data.length > 0 && totals.averageViewDuration) {
    totals.averageViewDuration = Math.round(totals.averageViewDuration / data.length);
  }

  return { startDate: sd, endDate: ed, channelId: channelInfo.id, channelTitle: channelInfo.title, dailyData: data, totals };
}

module.exports = { fetchAnalytics };
