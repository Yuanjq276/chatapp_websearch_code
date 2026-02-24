import { useState, useCallback } from 'react';

const API = process.env.REACT_APP_API_URL || '';

export default function YouTubeChannelDownload({ username, firstName, lastName, onLogout }) {
  const [url, setUrl] = useState('https://www.youtube.com/@veritasium');
  const [maxVideos, setMaxVideos] = useState(10);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleDownload = useCallback(async () => {
    setError('');
    setResult(null);
    setProgress({ current: 0, total: maxVideos });
    try {
      const res = await fetch(`${API}/api/youtube/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, maxVideos }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || res.statusText);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.type === 'progress') setProgress({ current: msg.current, total: msg.total });
            if (msg.type === 'done') setResult(msg.data);
            if (msg.type === 'error') setError(msg.error);
          } catch (_) {}
        }
      }
      if (buffer.trim()) {
        try {
          const msg = JSON.parse(buffer);
          if (msg.type === 'done') setResult(msg.data);
          if (msg.type === 'error') setError(msg.error);
        } catch (_) {}
      }
      setProgress(null);
    } catch (err) {
      setError(err.message || 'Download failed');
      setProgress(null);
    }
  }, [url, maxVideos]);

  const handleDownloadFile = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(result.channel_title || 'channel').replace(/\W+/g, '_')}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="youtube-download-layout">
      <aside className="youtube-sidebar">
        <h1 className="youtube-sidebar-title">YouTube Channel Download</h1>
        <div className="youtube-sidebar-footer">
          <span className="youtube-username">{firstName || lastName ? `${firstName} ${lastName}`.trim() : username}</span>
          <button onClick={onLogout} className="youtube-logout">Log out</button>
        </div>
      </aside>
      <main className="youtube-main">
        <div className="youtube-card">
          <h2>Download Channel Data</h2>
          <p className="youtube-hint">Enter a YouTube channel URL (e.g. https://www.youtube.com/@veritasium)</p>
          <input
            type="url"
            placeholder="https://www.youtube.com/@channel"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="youtube-url-input"
          />
          <div className="youtube-max-row">
            <label>Max videos:</label>
            <input
              type="number"
              min={1}
              max={100}
              value={maxVideos}
              onChange={(e) => setMaxVideos(Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 10)))}
              className="youtube-max-input"
            />
          </div>
          <button onClick={handleDownload} disabled={!!progress} className="youtube-download-btn">
            {progress ? `Downloading ${progress.current}/${progress.total}…` : 'Download Channel Data'}
          </button>
          {progress && (
            <div className="youtube-progress-wrap">
              <div
                className="youtube-progress-bar"
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          )}
          {error && <p className="youtube-error">{error}</p>}
          {result && (
            <div className="youtube-result">
              <p className="youtube-result-summary">
                Downloaded {result.video_count} videos from {result.channel_title}
              </p>
              <button onClick={handleDownloadFile} className="youtube-save-btn">
                Download JSON file
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
