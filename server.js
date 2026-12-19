require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');
const { studentPage, adminPage } = require('./middleware/auth');

const PORT = process.env.PORT || 3000;
const { MONGO_URI, SESSION_SECRET } = process.env;

async function start() {
  if (!MONGO_URI || !SESSION_SECRET) {
    throw new Error('Copy .env.example to .env and fill in MONGO_URI and SESSION_SECRET');
  }
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB');

  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use((req, res, next) => {
    req.body = req.body || {}; // a request without a body is treated as an empty form
    next();
  });
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(
    session({
      name: 'campuseats.sid',
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ client: mongoose.connection.getClient() }), // logins survive a restart
      cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 },
    })
  );

  // API
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/menu', require('./routes/menu'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

  // Pages
  const page = (file) => (req, res) => res.sendFile(path.join(__dirname, 'views', file));
  app.get('/', page('menu.html'));
  app.get('/cart', page('cart.html'));
  app.get('/login', page('login.html'));
  app.get('/signup', page('signup.html'));
  app.get('/orders', studentPage, page('orders.html'));
  app.get('/orders/:id', studentPage, page('order.html'));
  app.get('/admin', (req, res) => res.redirect('/admin/orders'));
  app.get('/admin/orders', adminPage, page('admin/orders.html'));
  app.get('/admin/dashboard', adminPage, page('admin/dashboard.html'));
  app.get('/admin/menu', adminPage, page('admin/menu.html'));
  app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'views', '404.html')));

  // Express 5 sends errors from async routes here. Details go to the terminal, not to the user.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });

  app.listen(PORT, () => console.log(`CampusEats is running at http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Could not start:', err.message);
  if (err.name === 'MongooseServerSelectionError') {
    console.error('MongoDB is not running. On Windows, open Command Prompt as administrator and run: net start MongoDB');
  }
  process.exit(1);
});
