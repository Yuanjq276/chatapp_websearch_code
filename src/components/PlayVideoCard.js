export default function PlayVideoCard({ title, video_url, thumbnail_url }) {
  const handleClick = () => {
    if (video_url) window.open(video_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="play-video-card" onClick={handleClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && handleClick()}>
      {thumbnail_url && (
        <div className="play-video-thumb">
          <img src={thumbnail_url} alt="" />
          <span className="play-video-overlay">▶</span>
        </div>
      )}
      <div className="play-video-info">
        <span className="play-video-title">{title || 'Video'}</span>
        <button type="button" className="play-video-btn">▶ Play on YouTube</button>
      </div>
    </div>
  );
}
