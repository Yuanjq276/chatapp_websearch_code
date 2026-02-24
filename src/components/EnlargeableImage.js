import { useState } from 'react';

export default function EnlargeableImage({ src, alt = 'Generated image' }) {
  const [enlarged, setEnlarged] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = src;
    link.download = `generated-image-${Date.now()}.png`;
    link.click();
  };

  return (
    <>
      <div
        className="enlargeable-image-wrap"
        onClick={() => setEnlarged(true)}
        role="button"
        tabIndex={0}
      >
        <img src={src} alt={alt} className="enlargeable-image-thumb" />
        <span className="enlargeable-hint">Click to enlarge</span>
      </div>
      {enlarged && (
        <div className="enlargeable-modal" onClick={() => setEnlarged(false)}>
          <div className="enlargeable-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="enlargeable-modal-header">
              <button onClick={handleDownload} className="enlargeable-download-btn">Download</button>
              <button onClick={() => setEnlarged(false)} className="enlargeable-close-btn">×</button>
            </div>
            <img src={src} alt={alt} className="enlargeable-modal-img" />
          </div>
        </div>
      )}
    </>
  );
}
