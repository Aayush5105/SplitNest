// routes/auth.js - register, login, and the logged-in user's profile.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Makes a login token that is valid for 7 days
function makeToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// What we send back about a user (never the password hash)
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, upiId: user.upiId };
}

// POST /api/auth/register   body: { name, email, password }
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'This email is already registered' });
    }

    // bcrypt turns the password into a one-way hash. 10 = how hard it is to crack.
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    res.status(201).json({ token: makeToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login   body: { email, password }
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });

    // Same message for "no user" and "wrong password", so attackers can't guess emails.
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(400).json({ message: 'Wrong email or password' });
    }

    res.json({ token: makeToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me   (needs token) - who am I?
router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/me   body: { name?, upiId? }  - update my profile
router.put('/me', auth, async (req, res, next) => {
  try {
    const { name, upiId } = req.body;
    const update = {};
    if (name) update.name = name;
    if (upiId !== undefined) update.upiId = upiId;

    const user = await User.findByIdAndUpdate(req.userId, update, { returnDocument: 'after' });
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
