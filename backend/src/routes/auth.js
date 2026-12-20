const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const config = require('../config');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

const sign = (user) =>
  jwt.sign({ id: user._id, username: user.username }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });

const publicUser = (u) => ({ id: u._id, username: u.username, email: u.email, bio: u.bio || '', joinedAt: u.createdAt });

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!USERNAME_RE.test(username))
    return res.status(400).json({ message: 'Username must be 3-20 characters: letters, numbers or underscore.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

  if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists.' });
  if (await User.exists({ usernameLower: username.toLowerCase() }))
    return res.status(409).json({ message: 'That username is taken. Try another one.' });

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ username, usernameLower: username.toLowerCase(), email, password: hash });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) return res.status(400).json({ message: 'Enter your email and password.' });

  const user = await User.findOne({ email });
  // Same message for both failures so we don't reveal which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: 'Incorrect email or password.' });

  res.json({ token: sign(user), user: publicUser(user) });
});

// GET /api/auth/me - validates a stored token and returns the user
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Account no longer exists.' });
  res.json({ user: publicUser(user) });
});

module.exports = router;
