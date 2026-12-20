import { useEffect, useRef, useState } from 'react';
import { Logo, Moon, Sun, Refresh, Logout, Search, Close } from './Icons.jsx';
import Avatar from './Avatar.jsx';
import Notifications from './Notifications.jsx';

export default function Header({ user, theme, onToggleTheme, onRefresh, refreshing, onLogout, query, onQuery, searchRef, onProfile }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="topbar glass">
      <div className="topbar-inner">
        <a className="brand-row" href="/" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <Logo size={34} /><span className="brand-text">Pulse</span>
        </a>

        <label className="search">
          <Search width={18} height={18} />
          <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search posts and people   ( / )" aria-label="Search posts and people" maxLength={60} />
          {query && <button type="button" className="icon-btn tiny" onClick={() => onQuery('')} aria-label="Clear search"><Close width={14} height={14} /></button>}
        </label>

        <div className="topbar-actions">
          <Notifications user={user} />
          <button className="icon-btn" onClick={onRefresh} aria-label="Refresh feed" title="Refresh"><Refresh className={refreshing ? 'spin' : ''} /></button>
          <button className="icon-btn" onClick={onToggleTheme} aria-label="Toggle dark mode" title="Dark / light">{theme === 'dark' ? <Sun /> : <Moon />}</button>
          <div className="menu" ref={ref}>
            <button className="avatar-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"><Avatar name={user.username} size={38} ring /></button>
            {open && (
              <div className="menu-pop glass-strong" role="menu">
                <div className="menu-user"><b>{user.username}</b><small>{user.email}</small></div>
                <button role="menuitem" onClick={() => { setOpen(false); onProfile(user.username); }}>🙋 My profile</button>
                <button role="menuitem" onClick={onLogout}><Logout /> Log out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
