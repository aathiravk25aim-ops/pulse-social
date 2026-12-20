import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { useToast } from './Toast.jsx';

export default function ProfileModal({ username, me, onClose, onSeePosts, onBioSaved }) {
  const toast = useToast();
  const [p, setP] = useState(null);
  const [bio, setBio] = useState('');
  const [editing, setEditing] = useState(false);
  const mine = username.toLowerCase() === me.username.toLowerCase();

  useEffect(() => {
    api.profile(username).then(({ profile }) => { setP(profile); setBio(profile.bio); }).catch((e) => { toast(e.message, 'error'); onClose(); });
  }, [username]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    try {
      const r = await api.updateBio(bio);
      setP((x) => ({ ...x, bio: r.bio }));
      setEditing(false);
      onBioSaved?.();
      toast('Bio updated ✨', 'success');
    } catch (e) { toast(e.message, 'error'); }
  }

  return (
    <Modal title={mine ? 'Your profile' : `@${username}`} onClose={onClose}>
      {!p ? <div className="center-pad"><span className="spinner dark" /></div> : (
        <div className="profile">
          <Avatar name={p.username} size={92} ring />
          <h3>{p.username}</h3>
          <small className="muted">Joined {new Date(p.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} 🗓️</small>

          {editing ? (
            <div className="bio-edit">
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={2} placeholder="Tell people about yourself..." aria-label="Bio" />
              <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save bio</button></div>
            </div>
          ) : (
            <p className="bio">{p.bio || (mine ? 'Add a short bio so people know you ✍️' : 'No bio yet.')}{mine && <button className="link small" onClick={() => setEditing(true)}> Edit</button>}</p>
          )}

          <div className="pstats">
            <div><b>{p.posts}</b><span>📝 posts</span></div>
            <div><b>{p.likesReceived}</b><span>❤️ likes</span></div>
            <div><b>{p.commentsReceived}</b><span>💬 comments</span></div>
          </div>

          <div className="badges">
            {p.badges.length === 0 ? <span className="muted small">Post something to earn your first badge 🌱</span> : p.badges.map((b) => <span className="chip" key={b.label}>{b.emoji} {b.label}</span>)}
          </div>
          <button className="btn btn-primary btn-block" onClick={() => { onSeePosts(p.username); onClose(); }}>See {mine ? 'my' : 'their'} posts</button>
        </div>
      )}
    </Modal>
  );
}
