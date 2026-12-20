import { useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { timeAgo, burst } from '../lib/utils.js';
import { Heart, Comment, Send, Trash, Bookmark, Share } from './Icons.jsx';
import Avatar from './Avatar.jsx';
import Modal from './Modal.jsx';
import RichText from './RichText.jsx';
import { useToast } from './Toast.jsx';

export default function PostCard({ post, me, onUpdate, onDelete, onTag, onProfile }) {
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [modal, setModal] = useState(null); // 'likes' | 'image' | 'delete'
  const inflight = useRef(0);
  const likeBtn = useRef(null);
  const commentInput = useRef(null);
  const latest = useRef(post);
  latest.current = post;

  // Like: update the UI immediately, then reconcile with the server's answer.
  async function toggleLike() {
    const before = latest.current;
    const liked = !before.likedByMe;
    onUpdate({
      ...before,
      likedByMe: liked,
      likesCount: before.likesCount + (liked ? 1 : -1),
      likedBy: liked ? [...before.likedBy, me.username] : before.likedBy.filter((n) => n !== me.username),
    });
    if (liked) burst(likeBtn.current, ['❤️', '💖', '✨', '💕']);
    inflight.current += 1;
    try {
      const { post: fresh } = await api.toggleLike(before.id);
      if (inflight.current === 1) onUpdate(fresh); // ignore stale replies while the user is tapping fast
    } catch (err) {
      if (inflight.current === 1) onUpdate(before);
      toast(err.message, 'error');
    } finally {
      inflight.current -= 1;
    }
  }

  async function toggleSave() {
    const before = latest.current;
    onUpdate({ ...before, savedByMe: !before.savedByMe });
    try {
      const { saved } = await api.toggleSave(before.id);
      onUpdate({ ...latest.current, savedByMe: saved });
      toast(saved ? 'Saved 🔖' : 'Removed from saved');
    } catch (err) {
      onUpdate(before);
      toast(err.message, 'error');
    }
  }

  async function share() {
    const msg = `${post.username} on Pulse: ${post.text || '📷 a photo'}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Pulse', text: msg });
      else { await navigator.clipboard.writeText(msg); toast('Copied to clipboard 📋', 'success'); }
    } catch { /* share dismissed */ }
  }

  async function sendComment(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    const before = latest.current;
    const temp = { id: `tmp-${Date.now()}`, username: me.username, text, createdAt: new Date().toISOString(), pending: true };
    onUpdate({ ...before, comments: [...before.comments, temp], commentsCount: before.commentsCount + 1 });
    setDraft('');
    setSending(true);
    try {
      const { post: fresh } = await api.addComment(before.id, text);
      onUpdate(fresh);
    } catch (err) {
      const cur = latest.current;
      onUpdate({ ...cur, comments: cur.comments.filter((c) => c.id !== temp.id), commentsCount: cur.commentsCount - 1 });
      setDraft(text);
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  }

  async function confirmDelete() {
    try {
      await api.deletePost(post.id);
      onDelete(post.id);
      toast('Post deleted', 'success');
    } catch (err) {
      toast(err.message, 'error');
      setModal(null);
    }
  }

  const openComments = () => { setExpanded(true); setTimeout(() => commentInput.current?.focus(), 30); };

  const shown = expanded ? post.comments : post.comments.slice(-2);
  const hidden = post.commentsCount - shown.length;
  const first = post.likedBy.includes(me.username) ? me.username : post.likedBy[0];
  const others = post.likesCount - 1;
  const hot = post.likesCount >= 5;

  return (
    <article className="post glass">
      <header className="post-head">
        <button className="avatar-link" onClick={() => onProfile(post.username)} aria-label={`View ${post.username}'s profile`}><Avatar name={post.username} size={46} ring /></button>
        <div className="post-who">
          <b><button className="name-link" onClick={() => onProfile(post.username)}>{post.username}</button>{post.userId === me.id && <span className="you">You</span>}{hot && <span className="hot">🔥 Hot</span>}</b>
          <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString()}>{timeAgo(post.createdAt)}</time>
        </div>
        {post.userId === me.id && (<button className="icon-btn" onClick={() => setModal('delete')} aria-label="Delete post" title="Delete post"><Trash /></button>)}
      </header>

      {post.text && <p className="post-text"><RichText text={post.text} onTag={onTag} onUser={onProfile} /></p>}
      {post.image && (
        <button className="post-img" onClick={() => setModal('image')} onDoubleClick={() => !post.likedByMe && toggleLike()} aria-label="View photo full size">
          <img src={post.image} alt={`Photo posted by ${post.username}`} loading="lazy" />
        </button>
      )}

      {post.likesCount > 0 && (
        <button className="liked-by" onClick={() => setModal('likes')}>
          <span className="stack">{post.likedBy.slice(0, 3).map((n, i) => (<Avatar key={n + i} name={n} size={20} />))}</span>
          <span>Liked by <b>{first === me.username ? 'you' : first}</b>{others > 0 && <> and <b>{others} {others === 1 ? 'other' : 'others'}</b></>}</span>
        </button>
      )}

      <div className="actions">
        <button ref={likeBtn} className={`act like ${post.likedByMe ? 'on' : ''}`} onClick={toggleLike} aria-pressed={post.likedByMe} aria-label={post.likedByMe ? 'Unlike' : 'Like'}>
          <Heart filled={post.likedByMe} /><span>{post.likesCount}</span>
        </button>
        <button className={`act ${expanded ? 'on-brand' : ''}`} onClick={() => (expanded ? setExpanded(false) : openComments())} aria-expanded={expanded} aria-label="Comments">
          <Comment /><span>{post.commentsCount}</span>
        </button>
        <button className="act" onClick={share} aria-label="Share post"><Share /></button>
        <div className="grow" />
        <button className={`act save ${post.savedByMe ? 'on' : ''}`} onClick={toggleSave} aria-pressed={post.savedByMe} aria-label={post.savedByMe ? 'Remove bookmark' : 'Save post'}><Bookmark filled={post.savedByMe} /></button>
      </div>

      {(shown.length > 0 || expanded) && (
        <div className="comments">
          {hidden > 0 && <button className="link small" onClick={openComments}>View all {post.commentsCount} comments</button>}
          {shown.map((c) => (
            <div className={`comment ${c.pending ? 'pending' : ''}`} key={c.id}>
              <Avatar name={c.username} size={32} />
              <div className="bubble">
                <div><b>{c.username}</b><time>{c.pending ? 'sending…' : timeAgo(c.createdAt)}</time></div>
                <p><RichText text={c.text} onTag={onTag} onUser={onProfile} /></p>
              </div>
            </div>
          ))}
          {expanded && (
            <form className="comment-form" onSubmit={sendComment}>
              <Avatar name={me.username} size={32} />
              <input ref={commentInput} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a comment…" maxLength={300} aria-label="Write a comment" />
              <button className="icon-btn send" disabled={!draft.trim() || sending} aria-label="Send comment"><Send /></button>
            </form>
          )}
        </div>
      )}

      {modal === 'likes' && (
        <Modal title={`Liked by ${post.likesCount} ❤️`} onClose={() => setModal(null)}>
          <ul className="people">
            {post.likedBy.map((n, i) => (
              <li key={n + i}><Avatar name={n} size={38} /><button className="name-link" onClick={() => { setModal(null); onProfile(n); }}>{n}{n === me.username && ' (you)'}</button></li>
            ))}
          </ul>
        </Modal>
      )}
      {modal === 'image' && (
        <Modal title={`Photo by ${post.username}`} onClose={() => setModal(null)} wide>
          <img className="lightbox" src={post.image} alt={`Photo posted by ${post.username}`} />
        </Modal>
      )}
      {modal === 'delete' && (
        <Modal title="Delete this post? 🗑️" onClose={() => setModal(null)}>
          <p className="muted modal-copy">This removes the post, its likes and comments for everyone. You can't undo this.</p>
          <div className="modal-actions">
            <button className="btn btn-soft" onClick={() => setModal(null)}>Keep post</button>
            <button className="btn btn-danger" onClick={confirmDelete}>Delete post</button>
          </div>
        </Modal>
      )}
    </article>
  );
}
