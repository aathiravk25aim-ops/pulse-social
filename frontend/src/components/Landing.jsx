import { useEffect, useState } from 'react';
import { api, setToken } from '../lib/api.js';
import { Logo, Eye, Heart, Comment, Moon, Sun } from './Icons.jsx';
import Avatar from './Avatar.jsx';
import Scene from './Scene.jsx';
import { burst } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function CountUp({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1100);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n.toLocaleString()}</>;
}

const FEATURES = [
  ['📸', 'Photo posts', 'Share a thought, a photo, or both. Photos are shrunk in your browser, so uploads are fast.'],
  ['❤️', 'Instant likes', 'Tap the heart and it reacts right away, with a little burst of joy.'],
  ['💬', 'Live comments', 'Reply to anyone. Comments appear the moment you press enter.'],
  ['🔥', 'Trending', 'Hot hashtags and top creators, updated as people post.'],
  ['🔖', 'Save for later', 'Bookmark posts you love and find them again in your Saved tab.'],
  ['🔔', 'Notifications', 'See who liked or commented on your posts, all in one place.'],
];

export default function Landing({ onAuth, theme, onToggleTheme }) {
  const [mode, setMode] = useState('signup');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState(null);
  const signup = mode === 'signup';

  useEffect(() => { api.stats().then(setStats).catch(() => {}); }, []);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
    setServerError('');
  };

  function validate() {
    const er = {};
    if (signup && !/^[a-zA-Z0-9_]{3,20}$/.test(form.username.trim())) er.username = '3-20 characters: letters, numbers or underscore.';
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Enter a valid email address.';
    if (!form.password) er.password = signup ? 'Choose a password.' : 'Enter your password.';
    else if (signup && form.password.length < 6) er.password = 'Use at least 6 characters.';
    setErrors(er);
    return Object.keys(er).length === 0;
  }

  async function run(fn, body) {
    setBusy(true);
    setServerError('');
    try {
      const { token, user } = await fn(body);
      setToken(token);
      onAuth(user, signup && fn === api.signup);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const submit = (e) => {
    e.preventDefault();
    if (busy || !validate()) return;
    run(signup ? api.signup : api.login, signup ? form : { email: form.email, password: form.password });
  };

  const demo = (e) => {
    burst(e.currentTarget, ['✨', '🎉', '💫']);
    run(api.login, { email: 'demo@pulse.app', password: 'demo1234' });
  };

  const switchMode = (m) => { setMode(m); setErrors({}); setServerError(''); };

  return (
    <div className="landing">
      <header className="land-nav glass">
        <span className="brand-row"><Logo size={34} /><span>Pulse</span></span>
        <div className="grow" />
        <button className="icon-btn" onClick={onToggleTheme} aria-label="Toggle dark mode">{theme === 'dark' ? <Sun /> : <Moon />}</button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="pill glass">🌊 The friendliest feed on the internet</span>
          <h1>Say it. Snap it.<br /><span className="grad-text">Share it.</span> ✨</h1>
          <p>Post a thought or a photo, cheer on your friends with a tap, and jump into the conversation. It takes ten seconds to join.</p>
          <div className="hero-cta">
            <button className="btn btn-warm" onClick={demo} disabled={busy}>🚀 Try the live demo</button>
            <span className="muted small">No sign-up needed</span>
          </div>

          {stats && (
            <div className="stat-row">
              <div className="stat glass"><b><CountUp to={stats.members} /></b><span>👥 members</span></div>
              <div className="stat glass"><b><CountUp to={stats.posts} /></b><span>📝 posts</span></div>
              <div className="stat glass"><b><CountUp to={stats.likes} /></b><span>❤️ likes</span></div>
              <div className="stat glass"><b><CountUp to={stats.comments} /></b><span>💬 comments</span></div>
            </div>
          )}

          <div className="float-cards" aria-hidden="true">
            <div className="fc fc1 glass">
              <div className="fc-head"><Avatar name="maya_k" size={34} /><div><b>maya_k</b><small>2m</small></div></div>
              <p>Sunrise from the terrace 🌅 worth the early alarm!</p>
              <div className="fc-act"><span className="liked"><Heart filled width={16} height={16} /> 24</span><span><Comment width={16} height={16} /> 6</span></div>
            </div>
            <div className="fc fc2 glass"><span className="fc-emoji">🔥</span><div><b>#sunset</b><small>trending now</small></div></div>
            <div className="fc fc3 glass"><Avatar name="leo_waves" size={30} /><span>leo_waves liked your post 💖</span></div>
          </div>
        </div>

        <form className="auth-card glass-strong" onSubmit={submit} noValidate>
          <h2>{signup ? 'Join Pulse 🎉' : 'Welcome back 👋'}</h2>
          <p className="muted">{signup ? 'Create your account in under a minute.' : 'Log in to see what’s new.'}</p>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={signup} className={signup ? 'on' : ''} onClick={() => switchMode('signup')}>Sign up</button>
            <button type="button" role="tab" aria-selected={!signup} className={!signup ? 'on' : ''} onClick={() => switchMode('login')}>Log in</button>
          </div>

          {serverError && <div className="alert" role="alert">{serverError}</div>}

          {signup && (
            <label className="field">
              <span>Username</span>
              <input value={form.username} onChange={set('username')} placeholder="e.g. maya_k" autoComplete="username" maxLength={20} aria-invalid={!!errors.username} />
              {errors.username && <em>{errors.username}</em>}
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={!!errors.email} />
            {errors.email && <em>{errors.email}</em>}
          </label>
          <label className="field">
            <span>Password</span>
            <div className="pw">
              <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder={signup ? 'At least 6 characters' : 'Your password'} autoComplete={signup ? 'new-password' : 'current-password'} aria-invalid={!!errors.password} />
              <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}><Eye off={show} /></button>
            </div>
            {errors.password && <em>{errors.password}</em>}
          </label>

          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <span className="spinner" /> : signup ? 'Create my account' : 'Log in'}</button>
          <p className="switch muted small">
            {signup ? 'Already a member?' : 'New to Pulse?'}{' '}
            <button type="button" className="link" onClick={() => switchMode(signup ? 'login' : 'signup')}>{signup ? 'Log in' : 'Create an account'}</button>
          </p>
        </form>
        <Scene />
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...Array(2)].map((_, k) => (
            <span key={k}>📸 Photos · 💬 Comments · ❤️ Likes · 🔥 Trending · 🔖 Saved · 🔔 Alerts · 🌙 Dark mode · ✨ Glassy UI · 🚀 Fast · </span>
          ))}
        </div>
      </div>

      <section className="features">
        <h2>Everything you need, nothing you don’t</h2>
        <div className="feature-grid">
          {FEATURES.map(([e, t, d]) => (
            <div className="feature glass" key={t}><span className="feature-emoji">{e}</span><h3>{t}</h3><p className="muted">{d}</p></div>
          ))}
        </div>
      </section>

      <footer className="land-foot muted small">Made with 💙 using React, Node.js and MongoDB</footer>
    </div>
  );
}
