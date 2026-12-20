// Extra social features: profiles, trending, notifications and public stats.
const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const auth = require('../middleware/auth');

const users = express.Router();
const insights = express.Router();

// Fun badges earned from activity (computed, not stored).
function badges(s) {
  const b = [];
  if (s.posts >= 1) b.push({ emoji: '🌱', label: 'First post' });
  if (s.posts >= 5) b.push({ emoji: '✍️', label: 'Storyteller' });
  if (s.likesReceived >= 10) b.push({ emoji: '🔥', label: 'On fire' });
  if (s.commentsReceived >= 5) b.push({ emoji: '💬', label: 'Conversation starter' });
  if (s.likesReceived >= 50) b.push({ emoji: '🏆', label: 'Legend' });
  return b;
}

async function statsFor(userId) {
  const [row] = await Post.aggregate([
    { $match: { user: userId } },
    { $group: { _id: null, posts: { $sum: 1 }, likesReceived: { $sum: { $size: '$likes' } }, commentsReceived: { $sum: { $size: '$comments' } } } },
  ]);
  const s = { posts: row?.posts || 0, likesReceived: row?.likesReceived || 0, commentsReceived: row?.commentsReceived || 0 };
  return { ...s, badges: badges(s) };
}

// PATCH /api/users/me  { bio }
users.patch('/me', auth, async (req, res) => {
  const bio = String(req.body.bio || '').trim().slice(0, 160);
  await User.updateOne({ _id: req.user.id }, { bio });
  res.json({ bio });
});

// GET /api/users/:username  (use "me" for the current user)
users.get('/:username', auth, async (req, res) => {
  const user =
    req.params.username === 'me'
      ? await User.findById(req.user.id)
      : await User.findOne({ usernameLower: req.params.username.toLowerCase() });
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ profile: { username: user.username, bio: user.bio || '', joinedAt: user.createdAt, ...(await statsFor(user._id)) } });
});

// GET /api/insights/stats - public numbers for the landing page
insights.get('/stats', async (_req, res) => {
  const [t] = await Post.aggregate([
    { $group: { _id: null, posts: { $sum: 1 }, likes: { $sum: { $size: '$likes' } }, comments: { $sum: { $size: '$comments' } } } },
  ]);
  res.json({ members: await User.estimatedDocumentCount(), posts: t?.posts || 0, likes: t?.likes || 0, comments: t?.comments || 0 });
});

// GET /api/insights/trending - top hashtags and creators
insights.get('/trending', auth, async (_req, res) => {
  const recent = await Post.find({ text: /#\w/ }).sort({ _id: -1 }).limit(300).select('text likes').lean();
  const tags = new Map();
  for (const p of recent) {
    const seen = new Set((p.text.match(/#[A-Za-z0-9_]{2,30}/g) || []).map((t) => t.slice(1).toLowerCase()));
    for (const t of seen) tags.set(t, (tags.get(t) || 0) + 1 + p.likes.length * 0.2);
  }
  const hashtags = [...tags.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tag, score]) => ({ tag, score: Math.round(score) }));

  const creators = await Post.aggregate([
    { $group: { _id: '$username', posts: { $sum: 1 }, likes: { $sum: { $size: '$likes' } } } },
    { $sort: { likes: -1, posts: -1 } },
    { $limit: 5 },
    { $project: { _id: 0, username: '$_id', posts: 1, likes: 1 } },
  ]);
  res.json({ hashtags, creators });
});

// GET /api/insights/notifications - likes and comments other people left on my posts
insights.get('/notifications', auth, async (req, res) => {
  const mine = await Post.find({ user: req.user.id }).sort({ _id: -1 }).limit(50).lean();
  const events = [];
  for (const p of mine) {
    const snippet = (p.text || '📷 your photo').slice(0, 60);
    for (const l of p.likes) if (String(l.user) !== req.user.id) events.push({ id: `l-${p._id}-${l.user}`, type: 'like', username: l.username, at: l.at || p.createdAt, snippet });
    for (const c of p.comments) if (String(c.user) !== req.user.id) events.push({ id: `c-${c._id}`, type: 'comment', username: c.username, at: c.createdAt, snippet, text: c.text.slice(0, 80) });
  }
  events.sort((a, b) => new Date(b.at) - new Date(a.at));
  res.json({ events: events.slice(0, 30) });
});

module.exports = { users, insights };
