// The user's id and role are kept in the session on the server.
// The browser only holds a signed cookie, so a student cannot change their role.

function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: 'Please log in first' });
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: 'Please log in first' });
    if (req.session.user.role !== role) {
      return res.status(403).json({ message: 'You do not have access to this' });
    }
    next();
  };
}

// The same checks for HTML pages: redirect instead of sending JSON.
function studentPage(req, res, next) {
  if (!req.session.user) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  if (req.session.user.role !== 'student') return res.redirect('/admin/orders');
  next();
}

function adminPage(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  if (req.session.user.role !== 'admin') return res.redirect('/');
  next();
}

module.exports = { requireLogin, requireRole, studentPage, adminPage };
