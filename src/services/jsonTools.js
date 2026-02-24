// ── Tool declarations for YouTube channel JSON (sent to Gemini) ─────────────

const JSON_NOTE = 'The channel JSON has a "videos" array. Each video has: title, description, transcript, duration_seconds, release_date, view_count, like_count, comment_count, video_url, thumbnail_url. Use exact field names as shown.';

export const JSON_TOOL_DECLARATIONS = [
  {
    name: 'generateImage',
    description:
      'Generate an image from a text prompt. Optionally use an anchor/reference image that the user has dragged into the chat. ' +
      'Use when the user asks to create, generate, or make an image. The prompt describes what the image should look like.',
    parameters: {
      type: 'OBJECT',
      properties: {
        prompt: {
          type: 'STRING',
          description: 'Text description of the image to generate. Be specific and descriptive.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'plot_metric_vs_time',
    description:
      'REQUIRED when the user asks for a plot or chart of any metric vs time. Call this tool — the plot will only appear if you invoke it. ' +
      'Plot any numeric field (view_count, like_count, comment_count, duration_seconds, etc.) vs time. ' +
      'Creates a React line chart displayed in the chat. The chart shows how the metric changes across videos by release date. ' +
      'The plot enlarges on click and has a download button. ' +
      JSON_NOTE,
    parameters: {
      type: 'OBJECT',
      properties: {
        metric_field: {
          type: 'STRING',
          description:
            'Exact field name from the video objects: view_count, like_count, comment_count, duration_seconds, etc.',
        },
      },
      required: ['metric_field'],
    },
  },
  {
    name: 'play_video',
    description:
      'REQUIRED when the user asks to play, open, or watch a video. You MUST call this tool — the clickable card will NOT appear otherwise. ' +
      'Display a clickable card with video title and thumbnail; clicking opens the video in a new tab on YouTube. ' +
      'User can specify by: title (e.g. "play the asbestos video" → selector: "asbestos"), ordinal (e.g. "play the first video" → selector: "first"), or "most viewed".',
    parameters: {
      type: 'OBJECT',
      properties: {
        selector: {
          type: 'STRING',
          description:
            'How to find the video: "first", "second", "third", "1", "2", etc. for ordinal; "most viewed" for highest view_count; or the video title (partial match OK).',
        },
      },
      required: ['selector'],
    },
  },
  {
    name: 'compute_stats_json',
    description:
      'Compute mean, median, std, min, max for any numeric field in the channel JSON (e.g. view_count, like_count, comment_count, duration_seconds). ' +
      'Call when the user asks for statistics, average, distribution, or summary of a numeric column. ' +
      JSON_NOTE,
    parameters: {
      type: 'OBJECT',
      properties: {
        field: {
          type: 'STRING',
          description:
            'Exact numeric field name: view_count, like_count, comment_count, duration_seconds.',
        },
      },
      required: ['field'],
    },
  },
];

// ── Execute tools for JSON/channel data ────────────────────────────────────

const numericValues = (videos, field) =>
  videos.map((v) => parseFloat(v[field])).filter((v) => !isNaN(v));

const median = (sorted) =>
  sorted.length % 2 === 0
    ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : sorted[Math.floor(sorted.length / 2)];

const fmt = (n) => +Number(n).toFixed(4);

export const executeJsonTool = (toolName, args, videos, generateImageFn) => {
  if (!Array.isArray(videos) || videos.length === 0) {
    return { error: 'No channel video data loaded. Please drag a JSON file into the chat first.' };
  }

  switch (toolName) {
    case 'generateImage':
      // generateImage is async and calls the API - handled by Chat, not here
      return { _needsApiCall: true, prompt: args.prompt };

    case 'plot_metric_vs_time': {
      const field = args.metric_field || args.metric || 'view_count';
      const vals = numericValues(videos, field);
      if (!vals.length) return { error: `No numeric values in field "${field}"` };
      const data = videos
        .filter((v) => !isNaN(parseFloat(v[field])))
        .map((v) => {
          const d = v.release_date ? new Date(v.release_date) : null;
          const dateStr = d ? d.toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' }) : 'Unknown';
          return {
            name: v.title?.slice(0, 25) || dateStr,
            value: parseFloat(v[field]),
            fullDate: v.release_date,
            dateStr,
            title: v.title,
          };
        })
        .sort((a, b) => new Date(a.fullDate || 0) - new Date(b.fullDate || 0));
      return {
        _chartType: 'metric_vs_time',
        data,
        metricField: field,
      };
    }

    case 'play_video': {
      const sel = String(args.selector || '').toLowerCase().trim();
      let chosen = null;
      if (/most\s*viewed|highest\s*view|top\s*view/i.test(sel)) {
        chosen = [...videos].sort((a, b) => (b.view_count || 0) - (a.view_count || 0))[0];
      } else if (/first|1st|^1$/i.test(sel)) {
        chosen = videos[0];
      } else if (/second|2nd|^2$/i.test(sel)) {
        chosen = videos[1];
      } else if (/third|3rd|^3$/i.test(sel)) {
        chosen = videos[2];
      } else if (/^\d+$/.test(sel)) {
        const idx = parseInt(sel, 10) - 1;
        chosen = videos[idx];
      } else if (sel) {
        chosen = videos.find((v) => (v.title || '').toLowerCase().includes(sel));
      }
      if (!chosen) return { error: `Could not find video matching "${args.selector}"` };
      return {
        _chartType: 'play_video',
        title: chosen.title,
        video_url: chosen.video_url,
        thumbnail_url: chosen.thumbnail_url,
      };
    }

    case 'compute_stats_json': {
      const field = args.field || 'view_count';
      const vals = numericValues(videos, field);
      if (!vals.length)
        return { error: `No numeric values in field "${field}". Available: view_count, like_count, comment_count, duration_seconds` };
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sorted = [...vals].sort((a, b) => a - b);
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      return {
        field,
        count: vals.length,
        mean: fmt(mean),
        median: fmt(median(sorted)),
        std: fmt(Math.sqrt(variance)),
        min: Math.min(...vals),
        max: Math.max(...vals),
      };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
};
