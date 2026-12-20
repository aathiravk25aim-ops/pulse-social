const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const auth = require('../middleware/auth');
const config = require('../config');

const router = express.Router();
const IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Shapes a post for the client (also tells it whether the current user liked / saved it).
function serialize(post, uid, saved = new Set()) {
  const p = post.toObject ? post.toObject() : post;
  return {
    id: String(p._id),
    userId: String(p.user),
    username: p.username,
    text: p.text,
    image: p.image,
    createdAt: p.createdAt,
    likesCount: p.likes.length,
    likedBy: p.likes.map((l) => l.username),
    likedByMe: p.likes.some((l) => String(l.user) === String(uid)),
    savedByMe: saved.has(String(p._id)),
    commentsCount: p.comments.length,
    comments: p.comments.map((c) => ({ id: String(c._id), username: c.username, text: c.text, createdAt: c.createdAt })),
  };
}

async function savedSet(uid) {
  const u = await User.findById(uid).select('saved').lean();
  return new Set((u?.saved || []).map(String));
}

const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(404).json({ message: 'Post not found.' });

// GET /api/posts?tab=latest|popular|mine|saved&tag=&q=&author=&cursor=&limit=
// latest/mine/saved use cursor (last post id) pagination; popular uses page numbers.
router.get('/', auth, async (req, res) => {
  const { tab = 'latest', tag, q, author, cursor } = req.query;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || config.PAGE_SIZE, 1), 30);
  const uid = req.user.id;

  const and = [];
  if (tag) and.push({ text: new RegExp(`(^|[^\\w])#${esc(String(tag).slice(0, 40))}(?![\\w])`, 'i') });
  if (q) {
    const r = new RegExp(esc(String(q).slice(0, 60)), 'i');
    and.push({ $or: [{ text: r }, { username: r }] });
  }
  if (author) and.push({ username: String(author) });

  const saved = await savedSet(uid);
  let rows;
  let nextCursor = null;

  if (tab === 'popular') {
    const page = Math.max(parseInt(cursor, 10) || 0, 0);
    rows = await Post.aggregate([
      ...(and.length ? [{ $match: { $and: and } }] : []),
      { $addFields: { score: { $add: [{ $size: '$likes' }, { $multiply: [2, { $size: '$comments' }] }] } } },
      { $sort: { score: -1, _id: -1 } },
      { $skip: page * limit },
      { $limit: limit + 1 },
    ]);
    if (rows.length > limit) { rows = rows.slice(0, limit); nextCursor = String(page + 1); }
  } else {
    if (tab === 'mine') and.push({ user: uid });
    if (tab === 'saved') and.push({ _id: { $in: [...saved] } });
    if (cursor) {
      if (!mongoose.isValidObjectId(cursor)) return res.status(400).json({ message: 'Invalid cursor.' });
      and.push({ _id: { $lt: cursor } });
    }
    rows = await Post.find(and.length ? { $and: and } : {}).sort({ _id: -1 }).limit(limit + 1).lean();
    if (rows.length > limit) { rows = rows.slice(0, limit); nextCursor = String(rows[rows.length - 1]._id); }
  }
  res.json({ posts: rows.map((p) => serialize(p, uid, saved)), nextCursor });
});

// POST /api/posts - text, image, or both (at least one required)
router.post('/', auth, async (req, res) => {
  const text = String(req.body.text || '').trim();
  const image = String(req.body.image || '');

  if (!text && !image) return res.status(400).json({ message: 'Write something or add a photo to post.' });
  if (text.length > config.MAX_TEXT) return res.status(400).json({ message: `Posts can be up to ${config.MAX_TEXT} characters.` });
  if (image && (!IMAGE_RE.test(image) || image.length > config.MAX_IMAGE_CHARS))
    return res.status(400).json({ message: 'That image is invalid or too large. Try a smaller one.' });

  const post = await Post.create({ user: req.user.id, username: req.user.username, text, image });
  res.status(201).json({ post: serialize(post, req.user.id) });
});

// POST /api/posts/:id/like - toggles like for the current user (atomic, no duplicate likes)
router.post('/:id/like', auth, validId, async (req, res) => {
  const { id } = req.params;
  const me = { user: req.user.id, username: req.user.username };

  let post = await Post.findOneAndUpdate({ _id: id, 'likes.user': { $ne: me.user } }, { $push: { likes: me } }, { new: true });
  if (!post) post = await Post.findOneAndUpdate({ _id: id, 'likes.user': me.user }, { $pull: { likes: { user: me.user } } }, { new: true });
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  res.json({ post: serialize(post, req.user.id, await savedSet(req.user.id)) });
});

// POST /api/posts/:id/save - toggles bookmark (stored on the user document)
router.post('/:id/save', auth, validId, async (req, res) => {
  if (!(await Post.exists({ _id: req.params.id }))) return res.status(404).json({ message: 'Post not found.' });
  let u = await User.findOneAndUpdate({ _id: req.user.id, saved: { $ne: req.params.id } }, { $push: { saved: req.params.id } }, { new: true });
  const nowSaved = !!u;
  if (!u) await User.updateOne({ _id: req.user.id }, { $pull: { saved: req.params.id } });
  res.json({ saved: nowSaved });
});

// POST /api/posts/:id/comments
router.post('/:id/comments', auth, validId, async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Write a comment first.' });
  if (text.length > config.MAX_COMMENT) return res.status(400).json({ message: `Comments can be up to ${config.MAX_COMMENT} characters.` });

  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: { user: req.user.id, username: req.user.username, text } } },
    { new: true }
  );
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  res.status(201).json({ post: serialize(post, req.user.id, await savedSet(req.user.id)) });
});

// DELETE /api/posts/:id - only the author can delete
router.delete('/:id', auth, validId, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  if (String(post.user) !== String(req.user.id)) return res.status(403).json({ message: 'You can only delete your own posts.' });
  await post.deleteOne();
  await User.updateMany({ saved: post._id }, { $pull: { saved: post._id } });
  res.json({ ok: true });
});

module.exports = router;
