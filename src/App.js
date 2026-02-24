import { useState } from 'react';
import Auth from './components/Auth';
import MainLayout from './components/MainLayout';
import './App.css';

function App() {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('chatapp_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const handleLogin = (userData) => {
    const u = typeof userData === 'string' ? { username: userData, firstName: '', lastName: '' } : userData;
    localStorage.setItem('chatapp_user', JSON.stringify(u));
    setUser(u);
  };

  const handleLogout = () => {
    localStorage.removeItem('chatapp_user');
    setUser(null);
  };

  if (user) {
    const username = typeof user === 'string' ? user : user.username;
    return (
      <MainLayout
        username={username}
        firstName={user.firstName}
        lastName={user.lastName}
        onLogout={handleLogout}
      />
    );
  }
  return <Auth onLogin={handleLogin} />;
}

export default App;
