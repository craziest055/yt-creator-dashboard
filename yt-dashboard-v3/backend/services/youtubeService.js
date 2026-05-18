// backend/services/youtubeService.js
const { google } = require("googleapis");
const { getAuthenticatedClient } = require("./tokenService");

async function getYouTube() {
  const auth = await getAuthenticatedClient();
  return google.youtube({ version: "v3", auth });
}

async function getChannelInfo() {
  const youtube = await getYouTube();
  const res = await youtube.channels.list({
    part: ["snippet", "statistics", "contentDetails"],
    mine: true,
  });
  const channel = res.data.items?.[0];
  if (!channel) throw new Error("CHANNEL_NOT_FOUND: No YouTube channel found for this account.");
  return {
    id:                channel.id,
    title:             channel.snippet.title,
    description:       channel.snippet.description,
    thumbnail:         channel.snippet.thumbnails?.default?.url,
    thumbnailHigh:     channel.snippet.thumbnails?.high?.url,
    subscribers:       channel.statistics.subscriberCount,
    totalViews:        channel.statistics.viewCount,
    videoCount:        channel.statistics.videoCount,
    uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads,
    publishedAt:       channel.snippet.publishedAt,
    country:           channel.snippet.country,
    customUrl:         channel.snippet.customUrl,
  };
}

async function listRecentVideos(maxResults = 20) {
  const youtube = await getYouTube();
  const channelInfo = await getChannelInfo();

  const playlistRes = await youtube.playlistItems.list({
    part: ["snippet", "contentDetails"],
    playlistId: channelInfo.uploadsPlaylistId,
    maxResults,
  });

  const items = playlistRes.data.items || [];
  if (!items.length) return [];

  const videoIds = items.map(i => i.contentDetails.videoId);
  const videoRes = await youtube.videos.list({
    part: ["snippet", "statistics", "status"],
    id: videoIds.join(","),
  });

  const videoMap = {};
  (videoRes.data.items || []).forEach(v => { videoMap[v.id] = v; });

  return items.map(item => {
    const videoId = item.contentDetails.videoId;
    const video   = videoMap[videoId] || {};
    const stats   = video.statistics || {};
    const snippet = video.snippet || item.snippet;
    const status  = video.status || {};
    return {
      videoId,
      title:         snippet.title,
      description:   snippet.description,
      thumbnail:     snippet.thumbnails?.medium?.url,
      publishedAt:   snippet.publishedAt,
      views:         stats.viewCount   || "0",
      likes:         stats.likeCount   || "0",
      comments:      stats.commentCount || "0",
      privacyStatus: status.privacyStatus || "unknown",
      youtubeUrl:    `https://www.youtube.com/watch?v=${videoId}`,
    };
  });
}

async function uploadVideo({ filePath, title, description, tags, categoryId, privacyStatus, onProgress }) {
  const youtube = await getYouTube();
  const fs = require("fs");
  const fileSize   = fs.statSync(filePath).size;
  const fileStream = fs.createReadStream(filePath);

  const res = await youtube.videos.insert(
    {
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title,
          description,
          tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : [],
          categoryId: categoryId || "22",
          defaultLanguage: "en",
        },
        status: { privacyStatus: privacyStatus || "private" },
      },
      media: { body: fileStream },
    },
    {
      onUploadProgress: evt => {
        const pct = Math.round((evt.bytesRead / fileSize) * 100);
        if (onProgress) onProgress(pct);
      },
    }
  );

  return {
    videoId:       res.data.id,
    title:         res.data.snippet?.title,
    youtubeUrl:    `https://www.youtube.com/watch?v=${res.data.id}`,
    privacyStatus: res.data.status?.privacyStatus,
  };
}

module.exports = { getChannelInfo, listRecentVideos, uploadVideo };
