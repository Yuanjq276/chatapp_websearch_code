const { google } = require('googleapis');
const { YoutubeTranscript } = require('youtube-transcript');

const YOUTUBE_API_KEY = process.env.REACT_APP_YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY;

function parseChannelUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  // Match: https://www.youtube.com/@handle, https://youtube.com/@handle, https://www.youtube.com/channel/UC..., etc.
  const handleMatch = trimmed.match(/youtube\.com\/@([\w-]+)/i);
  if (handleMatch) return { type: 'handle', value: '@' + handleMatch[1] };
  const channelMatch = trimmed.match(/youtube\.com\/channel\/([\w-]+)/i);
  if (channelMatch) return { type: 'channelId', value: channelMatch[1] };
  const userMatch = trimmed.match(/youtube\.com\/user\/([\w-]+)/i);
  if (userMatch) return { type: 'username', value: userMatch[1] };
  return null;
}

async function getChannelId(youtube, parsed) {
  if (parsed.type === 'channelId') return parsed.value;
  const part = 'id,snippet,contentDetails';
  if (parsed.type === 'handle') {
    const res = await youtube.channels.list({ part, forHandle: parsed.value });
    const channel = res.data?.items?.[0];
    if (!channel) throw new Error(`Channel not found for handle ${parsed.value}`);
    return channel.id;
  }
  if (parsed.type === 'username') {
    const res = await youtube.channels.list({ part, forUsername: parsed.value });
    const channel = res.data?.items?.[0];
    if (!channel) throw new Error(`Channel not found for username ${parsed.value}`);
    return channel.id;
  }
  throw new Error('Could not parse channel URL');
}

function parseDuration(iso) {
  if (!iso) return null;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return null;
  const h = parseInt(match[1] || 0, 10);
  const m = parseInt(match[2] || 0, 10);
  const s = parseInt(match[3] || 0, 10);
  return h * 3600 + m * 60 + s;
}

async function fetchTranscript(videoId) {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    if (!segments || !Array.isArray(segments)) return null;
    return segments.map((s) => s.text).join(' ');
  } catch {
    return null;
  }
}

async function downloadChannelData(url, maxVideos, onProgress) {
  if (!YOUTUBE_API_KEY) throw new Error('YouTube API key not configured. Add REACT_APP_YOUTUBE_API_KEY or YOUTUBE_API_KEY to .env');
  const parsed = parseChannelUrl(url);
  if (!parsed) throw new Error('Invalid YouTube channel URL');

  const youtube = google.youtube({ version: 'v3', auth: YOUTUBE_API_KEY });
  const channelId = await getChannelId(youtube, parsed);

  const channelRes = await youtube.channels.list({
    part: 'snippet',
    id: channelId,
  });
  const channelSnippet = channelRes.data?.items?.[0]?.snippet;
  const channelTitle = channelSnippet?.title || 'Unknown';

  const uploadsRes = await youtube.channels.list({
    part: 'contentDetails',
    id: channelId,
  });
  const uploadsPlaylistId = uploadsRes.data?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) throw new Error('Could not find uploads playlist');

  let pageToken = '';
  const allVideoIds = [];
  while (allVideoIds.length < maxVideos) {
    const listRes = await youtube.playlistItems.list({
      part: 'snippet,contentDetails',
      playlistId: uploadsPlaylistId,
      maxResults: Math.min(50, maxVideos - allVideoIds.length),
      pageToken: pageToken || undefined,
    });
    const items = listRes.data?.items || [];
    for (const item of items) {
      const vid = item.contentDetails?.videoId;
      if (vid) allVideoIds.push(vid);
    }
    pageToken = listRes.data?.nextPageToken || '';
    if (!pageToken || allVideoIds.length >= maxVideos) break;
  }

  const videos = [];
  for (let i = 0; i < Math.min(allVideoIds.length, maxVideos); i++) {
    const videoId = allVideoIds[i];
    onProgress?.({ current: i + 1, total: Math.min(allVideoIds.length, maxVideos) });
    const vidRes = await youtube.videos.list({
      part: 'snippet,contentDetails,statistics',
      id: videoId,
    });
    const v = vidRes.data?.items?.[0];
    if (!v) continue;
    const sn = v.snippet || {};
    const stat = v.statistics || {};
    const durationSec = parseDuration(v.contentDetails?.duration);
    let transcript = null;
    try {
      transcript = await fetchTranscript(videoId);
    } catch (_) {}
    videos.push({
      video_id: videoId,
      title: sn.title || '',
      description: sn.description || '',
      transcript: transcript,
      duration_seconds: durationSec,
      release_date: sn.publishedAt || null,
      view_count: parseInt(stat.viewCount || 0, 10),
      like_count: parseInt(stat.likeCount || 0, 10),
      comment_count: parseInt(stat.commentCount || 0, 10),
      video_url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail_url: sn.thumbnails?.high?.url || sn.thumbnails?.default?.url || null,
    });
  }

  return {
    channel_title: channelTitle,
    channel_id: channelId,
    downloaded_at: new Date().toISOString(),
    video_count: videos.length,
    videos,
  };
}

module.exports = { downloadChannelData };
