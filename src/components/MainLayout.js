import { useState } from 'react';
import Chat from './Chat';
import YouTubeChannelDownload from './YouTubeChannelDownload';

export default function MainLayout({ username, firstName, lastName, onLogout }) {
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="main-layout">
      <div className="main-tabs">
        <button
          className={`main-tab ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          Chat
        </button>
        <button
          className={`main-tab ${activeTab === 'youtube' ? 'active' : ''}`}
          onClick={() => setActiveTab('youtube')}
        >
          YouTube Channel Download
        </button>
      </div>
      <div className="main-content">
      {activeTab === 'chat' && (
        <Chat
          username={username}
          firstName={firstName}
          lastName={lastName}
          onLogout={onLogout}
        />
      )}
      {activeTab === 'youtube' && (
        <YouTubeChannelDownload
          username={username}
          firstName={firstName}
          lastName={lastName}
          onLogout={onLogout}
        />
      )}
      </div>
    </div>
  );
}
