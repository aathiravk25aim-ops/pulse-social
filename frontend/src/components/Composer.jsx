import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { compressImage, burst, EMOJIS } from '../lib/utils.js';
import { ImageIcon, Close, Smile } from './Icons.jsx';
import Avatar from './Avatar.jsx';
import { useToast } from './Toast.jsx';

const MAX = 1000;

export default function Composer({ user, onPosted, inputRef, suggestions = [] }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const postBtn = useRef(null);
  const toast = useToast();

  // Auto-grow the textarea with its content.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 260) + 'px';
  }, [text, inputRef]);

  const canPost = (text.trim() || image) && text.length <= MAX && !busy && !processing;

  async function attach(file) {
    if (!file) return;
    setProcessing(true);
    try { setImage(await compressImage(file)); } catch (err) { toast(err.message, 'error'); } finally { setProcessing(false); }
  }

  const insert = (s) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText((t) => t.slice(0, start) + s + t.slice(end));
    setTimeout(() => { el?.focus(); el?.setSelectionRange(start + s.length, start + s.length); }, 0);
  };

  async function submit() {
    if (!canPost) return;
    setBusy(true);
    try {
      const { post } = await api.createPost({ text, image });
      burst(postBtn.current, ['🎉', '✨', '🌟', '💙'], 14);
      setText(''); setImage(''); setEmojiOpen(false);
      onPosted(post);
      toast('Posted to the feed 🎉', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const left = MAX - text.length;

  return (
    <section
      className={`composer glass ${drag ? 'drag' : ''}`}
      aria-label="Create a post"
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); attach([...e.dataTransfer.files].find((f) => f.type.startsWith('image/'))); }}
    >
      <div className="composer-row">
        <Avatar name={user.username} size={46} ring />
        <textarea
          ref={inputRef}
          value={text}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit()}
          onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); attach(f); } }}
          placeholder={`What's happening, ${user.username}? 🌟`}
          aria-label="Post text"
        />
      </div>

      {image && (
        <div className="preview">
          <img src={image} alt="Selected upload preview" />
          <button className="preview-x" onClick={() => setImage('')} aria-label="Remove photo"><Close width={16} height={16} /></button>
        </div>
      )}
      {processing && <div className="muted small">Preparing photo… 📸</div>}

      {emojiOpen && (
        <div className="emoji-grid" role="listbox" aria-label="Emoji picker">
          {EMOJIS.map((e) => (<button key={e} type="button" onClick={() => insert(e)} aria-label={`Insert ${e}`}>{e}</button>))}
        </div>
      )}

      {suggestions.length > 0 && !text && (
        <div className="suggest">
          <span className="muted small">Trending:</span>
          {suggestions.slice(0, 4).map((t) => (<button key={t} className="chip chip-btn" onClick={() => insert(`#${t} `)}>#{t}</button>))}
        </div>
      )}

      <div className="composer-bar">
        <button className="btn btn-soft" type="button" onClick={() => fileRef.current?.click()} disabled={busy}><ImageIcon /> Photo</button>
        <button className="btn btn-soft" type="button" onClick={() => setEmojiOpen((o) => !o)} aria-expanded={emojiOpen}><Smile /> Emoji</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="grow" />
        {text.length > MAX * 0.8 && <span className={`count ${left < 0 ? 'over' : ''}`}>{left}</span>}
        <button ref={postBtn} className="btn btn-primary" onClick={submit} disabled={!canPost}>{busy ? <span className="spinner" /> : 'Post 🚀'}</button>
      </div>
    </section>
  );
}
