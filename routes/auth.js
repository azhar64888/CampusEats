const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { text, validateSignup, hasErrors } = require('../utils/validate');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// A new session id is made at login, then the user is stored in it.
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = { id: user.id, name: user.name, role: user.role };
      req.session.save((err2) => (err2 ? reject(err2) : resolve(req.session.user)));
    });
  });
}

// S1: sign up. The role is always "student", whatever the browser sends.
router.post('/signup', async (req, res) => {
  const { fields, data } = validateSignup(req.body);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: 'Please fix the highlighted fields', fields });
  }
  const taken = { message: 'Please fix the highlighted fields', fields: { email: 'This email is already registered' } };
  if (await User.exists({ email: data.email })) return res.status(409).json(taken);

  const passwordHash = await bcrypt.hash(data.password, 10);
  try {
    const user = await User.create({
      name: data.name,
      rollNumber: data.rollNumber,
      email: data.email,
      passwordHash,
      role: 'student',
    });
    res.status(201).json({ user: await startSession(req, user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json(taken); // the unique index caught it
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = email ? await User.findOne({ email }) : null;
  const correct = user && (await bcrypt.compare(password, user.passwordHash));
  if (!correct) return res.status(401).json({ message: 'Incorrect email or password' });
  res.json({ user: await startSession(req, user) });
});

router.post('/logout', requireLogin, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('campuseats.sid');
    res.status(204).end();
  });
});

// The page header uses this to know who is logged in.
router.get('/me', (req, res) => res.json({ user: req.session.user || null }));

module.exports = router;
