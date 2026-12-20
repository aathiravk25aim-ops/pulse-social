import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { timeAgo } from '../lib/utils.js';
import { Bell } from './Icons.jsx';
import Avatar from './Avatar.jsx';

// Bell with an unread dot. Polls every 25s so new likes/comments show up without refreshing.
export default function Notifications({ user }) {
  const key = `pulse_seen_${user.id}`;
  const [events, setEvents] = useState([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(key)) || 0);
  const ref = useRef(null);

  const load = useCallback(() => api.notifications().then((d) => setEvents(d.events)).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 25000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const unread = events.filter((e) => new Date(e.at).getTime() > seen).length;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      load();
      const now = Date.now();
      setTimeout(() => { localStorage.setItem(key, String(now)); setSeen(now); }, 1200);
    }
  }

  return (
    <div className="menu" ref={ref}>
      <button className="icon-btn bell" onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} aria-expanded={open}>
        <Bell />{unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="menu-pop notif glass-strong" role="dialog" aria-label="Notifications">
          <div className="notif-head">🔔 Notifications</div>
          {events.length === 0 && <p className="muted small pad">Nothing yet. When people like or comment on your posts, you’ll see it here ✨</p>}
          {events.map((e) => (
            <div className={`notif-item ${new Date(e.at).getTime() > seen ? 'new' : ''}`} key={e.id}>
              <Avatar name={e.username} size={34} />
              <div>
                <p><b>{e.username}</b> {e.type === 'like' ? 'liked' : 'commented on'} <span className="muted">“{e.snippet}”</span> {e.type === 'like' ? '💖' : '💬'}</p>
                {e.text && <p className="notif-quote">{e.text}</p>}
                <small className="muted">{timeAgo(e.at)}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
