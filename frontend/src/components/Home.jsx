import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { burst } from '../lib/utils.js';
import Header from './Header.jsx';
import Composer from './Composer.jsx';
import PostCard from './PostCard.jsx';
import ProfileModal from './ProfileModal.jsx';
import Avatar from './Avatar.jsx';
import { HomeIcon, Plus, Close } from './Icons.jsx';
import { useToast } from './Toast.jsx';

const TABS = [
  { id: 'latest', icon: '🏠', label: 'Home' },
  { id: 'popular', icon: '🔥', label: 'Popular' },
  { id: 'mine', icon: '📝', label: 'My posts' },
  { id: 'saved', icon: '🔖', label: 'Saved' },
];
const EMPTY = {
  latest: ['🌊', 'No posts yet', 'Be the first to share something with everyone.'],
  popular: ['🔥', 'Nothing popular yet', 'Like and comment to get things heating up.'],
  mine: ['📝', 'You haven’t posted yet', 'Share your first thought or photo!'],
  saved: ['🔖', 'No saved posts', 'Tap the bookmark on any post to keep it here.'],
};

function Skeleton() {
  return (
    <div className="post glass skel" aria-hidden="true">
      <div className="post-head"><span className="sk circle" /><div className="sk-col"><span className="sk line w40" /><span className="sk line w20" /></div></div>
      <span className="sk line w90" /><span className="sk line w65" /><span className="sk block" />
    </div>
  );
}

export default function Home({ user, theme, onToggleTheme, onLogout, welcome }) {
  const toast = useToast();
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [more, setMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('latest');
  const [tag, setTag] = useState('');
  const [author, setAuthor] = useState('');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [profileOf, setProfileOf] = useState(null);
  const [me, setMe] = useState(null);
  const [trend, setTrend] = useState({ hashtags: [], creators: [] });

  const reqId = useRef(0);
  const loadingMore = useRef(false);
  const sentinel = useRef(null);
  const composerInput = useRef(null);
  const searchRef = useRef(null);

  const filters = useMemo(() => ({ tab, tag, q, author }), [tab, tag, q, author]);

  // Debounce the search box so we don't hit the API on every keystroke.
  useEffect(() => { const t = setTimeout(() => setQ(query.trim()), 350); return () => clearTimeout(t); }, [query]);

  const loadSide = useCallback(() => {
    api.profile('me').then((r) => setMe(r.profile)).catch(() => {});
    api.trending().then(setTrend).catch(() => {});
  }, []);
  useEffect(() => { loadSide(); }, [loadSide]);

  const loadFirst = useCallback(async (manual = false) => {
    const id = ++reqId.current; // newer requests supersede older ones (fast filter changes)
    manual ? setRefreshing(true) : setStatus('loading');
    try {
      const data = await api.feed(filters);
      if (id !== reqId.current) return;
      setPosts(data.posts);
      setCursor(data.nextCursor);
      setStatus('ready');
    } catch (err) {
      if (id !== reqId.current) return;
      if (manual) toast(err.message, 'error');
      else { setError(err.message); setStatus('error'); }
    } finally {
      if (id === reqId.current) setRefreshing(false);
    }
  }, [filters, toast]);

  useEffect(() => { loadFirst(); }, [loadFirst]);

  const loadMore = useCallback(async () => {
    if (loadingMore.current || !cursor) return;
    const id = reqId.current;
    loadingMore.current = true;
    setMore(true);
    try {
      const data = await api.feed(filters, cursor);
      if (id !== reqId.current) return;
      setPosts((cur) => {
        const seen = new Set(cur.map((p) => p.id)); // de-duplicate if new posts shifted the pages
        return [...cur, ...data.posts.filter((p) => !seen.has(p.id))];
      });
      setCursor(data.nextCursor);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      loadingMore.current = false;
      setMore(false);
    }
  }, [cursor, filters, toast]);

  // Infinite scroll: load the next page when the sentinel nears the viewport.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || status !== 'ready') return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: '500px' });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, status, loadMore, posts.length]);

  // Keyboard shortcuts: "/" search, "n" new post.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey) return;
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'n') { e.preventDefault(); composerInput.current?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { if (welcome) setTimeout(() => burst(composerInput.current, ['🎉', '✨', '🥳', '🌟'], 18), 400); }, [welcome]);

  const update = useCallback((p) => setPosts((l) => (tab === 'saved' && !p.savedByMe ? l.filter((x) => x.id !== p.id) : l.map((x) => (x.id === p.id ? p : x)))), [tab]);
  const remove = useCallback((id) => { setPosts((l) => l.filter((x) => x.id !== id)); loadSide(); }, [loadSide]);
  const prepend = useCallback((p) => {
    if (tab === 'popular' || tab === 'saved' || tag || author || q) { setTab('latest'); setTag(''); setAuthor(''); setQuery(''); setQ(''); } // jump back so the new post is visible
    else setPosts((l) => [p, ...l]);
    loadSide();
  }, [tab, tag, author, q, loadSide]);

  const go = (t) => { setTab(t); setTag(''); setAuthor(''); setQuery(''); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const pickTag = (t) => { setTag(t); setAuthor(''); setTab('latest'); setQuery(''); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const seePosts = (name) => { setAuthor(name); setTag(''); setTab('latest'); setQuery(''); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const compose = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => composerInput.current?.focus(), 250); };
  const refresh = () => { loadFirst(true); loadSide(); };

  const filtered = tag || author || q;
  const [emoji, title, hint] = filtered ? ['🔍', 'No matches', 'Try a different word or clear the filter.'] : EMPTY[tab];

  return (
    <>
      <Header user={user} theme={theme} onToggleTheme={onToggleTheme} onRefresh={refresh} refreshing={refreshing} onLogout={onLogout} query={query} onQuery={setQuery} searchRef={searchRef} onProfile={setProfileOf} />

      <div className="layout">
        <aside className="rail left">
          <div className="glass card-pad profile-card">
            <button className="avatar-link" onClick={() => setProfileOf(user.username)}><Avatar name={user.username} size={72} ring /></button>
            <h3>{user.username}</h3>
            <p className="muted small bio-line">{me?.bio || 'Add a bio from your profile ✍️'}</p>
            <div className="mini-stats">
              <div><b>{me?.posts ?? '–'}</b><span>posts</span></div>
              <div><b>{me?.likesReceived ?? '–'}</b><span>likes</span></div>
              <div><b>{me?.commentsReceived ?? '–'}</b><span>replies</span></div>
            </div>
            <div className="badges">{me?.badges?.map((b) => <span className="chip" key={b.label} title={b.label}>{b.emoji}</span>)}</div>
          </div>
          <nav className="glass card-pad nav" aria-label="Feed sections">
            {TABS.map((t) => (
              <button key={t.id} className={`nav-item ${tab === t.id && !filtered ? 'on' : ''}`} onClick={() => go(t.id)}><span>{t.icon}</span>{t.label}</button>
            ))}
          </nav>
          <p className="hint muted small">⌨️ Press <kbd>n</kbd> to post, <kbd>/</kbd> to search</p>
        </aside>

        <main className="feed">
          <Composer user={user} onPosted={prepend} inputRef={composerInput} suggestions={trend.hashtags.map((h) => h.tag)} />

          {(filtered || tab !== 'latest') && (
            <div className="filters">
              {!filtered && <span className="chip active">{TABS.find((t) => t.id === tab).icon} {TABS.find((t) => t.id === tab).label}</span>}
              {tag && <button className="chip active" onClick={() => setTag('')}>#{tag} <Close width={12} height={12} /></button>}
              {author && <button className="chip active" onClick={() => setAuthor('')}>🙋 {author} <Close width={12} height={12} /></button>}
              {q && <button className="chip active" onClick={() => setQuery('')}>🔍 “{q}” <Close width={12} height={12} /></button>}
            </div>
          )}

          {status === 'loading' && <><Skeleton /><Skeleton /></>}

          {status === 'error' && (
            <div className="glass empty"><span className="empty-emoji">😵</span><h3>Couldn't load the feed</h3><p className="muted">{error}</p><button className="btn btn-primary" onClick={() => loadFirst()}>Try again</button></div>
          )}

          {status === 'ready' && posts.length === 0 && (
            <div className="glass empty"><span className="empty-emoji">{emoji}</span><h3>{title}</h3><p className="muted">{hint}</p>
              {!filtered && (tab === 'latest' || tab === 'mine') && <button className="btn btn-primary" onClick={compose}>Write a post</button>}
            </div>
          )}

          {posts.map((p) => (<PostCard key={p.id} post={p} me={user} onUpdate={update} onDelete={remove} onTag={pickTag} onProfile={setProfileOf} />))}

          {status === 'ready' && cursor && (
            <div ref={sentinel} className="more">{more ? <span className="spinner dark" /> : <button className="btn btn-soft" onClick={loadMore}>Load more</button>}</div>
          )}
          {status === 'ready' && !cursor && posts.length > 0 && <p className="end muted">You're all caught up 🎈</p>}
        </main>

        <aside className="rail right">
          <div className="glass card-pad">
            <h4>🔥 Trending tags</h4>
            {trend.hashtags.length === 0 && <p className="muted small">Use #hashtags in a post to start a trend.</p>}
            <div className="tag-list">
              {trend.hashtags.map((h, i) => (<button key={h.tag} className={`trend ${tag === h.tag ? 'on' : ''}`} onClick={() => pickTag(h.tag)}><span className="rank">{i + 1}</span>#{h.tag}</button>))}
            </div>
          </div>
          <div className="glass card-pad">
            <h4>🏆 Top creators</h4>
            {trend.creators.map((c) => (
              <button key={c.username} className="creator" onClick={() => setProfileOf(c.username)}>
                <Avatar name={c.username} size={36} /><span className="grow"><b>{c.username}</b><small className="muted">{c.posts} posts</small></span><span className="chip">❤️ {c.likes}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      <nav className="bottom-nav glass-strong" aria-label="Primary">
        {TABS.slice(0, 2).map((t) => (<button key={t.id} className={tab === t.id && !filtered ? 'on' : ''} onClick={() => go(t.id)}><span>{t.icon}</span>{t.label}</button>))}
        <button className="bn-fab" onClick={compose} aria-label="Write a post"><Plus width={26} height={26} /></button>
        {TABS.slice(2).map((t) => (<button key={t.id} className={tab === t.id && !filtered ? 'on' : ''} onClick={() => go(t.id)}><span>{t.icon}</span>{t.label}</button>))}
      </nav>

      {profileOf && <ProfileModal username={profileOf} me={user} onClose={() => setProfileOf(null)} onSeePosts={seePosts} onBioSaved={loadSide} />}
    </>
  );
}
