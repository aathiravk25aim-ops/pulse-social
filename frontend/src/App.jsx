import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from './lib/api.js';
import { ToastProvider } from './components/Toast.jsx';
import Background from './components/Background.jsx';
import Landing from './components/Landing.jsx';
import Home from './components/Home.jsx';
import { Logo } from './components/Icons.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [welcome, setWelcome] = useState(false);
  const [booting, setBooting] = useState(!!getToken());
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light');

  // Restore the session from a saved token.
  useEffect(() => {
    if (!getToken()) return;
    api.me().then(({ user }) => setUser(user)).catch(() => setToken(null)).finally(() => setBooting(false));
  }, []);

  const logout = useCallback(() => { setToken(null); setUser(null); setWelcome(false); }, []);

  // Any 401 from the API (expired token) logs the user out.
  useEffect(() => {
    window.addEventListener('pulse:unauthorized', logout);
    return () => window.removeEventListener('pulse:unauthorized', logout);
  }, [logout]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('pulse_theme', next); } catch { /* storage unavailable */ }
  };

  return (
    <ToastProvider>
      <Background />
      {booting ? (
        <div className="splash"><span className="splash-logo"><Logo size={64} /></span></div>
      ) : user ? (
        <Home user={user} theme={theme} onToggleTheme={toggleTheme} onLogout={logout} welcome={welcome} />
      ) : (
        <Landing onAuth={(u, isNew) => { setUser(u); setWelcome(!!isNew); }} theme={theme} onToggleTheme={toggleTheme} />
      )}
    </ToastProvider>
  );
}
