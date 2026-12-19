const Order = require('../models/Order');
const { timeNow } = require('./validate');

// Cancels every order that was not collected by 3:00 PM on its own day (Asia/Karachi).
// Runs before each order request, so no timer is needed.
async function cancelOld(req, res, next) {
  const now = new Date();
  const today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); // "2026-12-19"
  // After 3:00 PM today's orders are cancelled too. Before that, only those from earlier days.
  const before = timeNow() > '15:00' ? now : new Date(today + 'T00:00:00+05:00');
  await Order.updateMany(
    { status: { $in: ['Pending', 'Preparing', 'Ready'] }, createdAt: { $lt: before } },
    { status: 'Cancelled' }
  );
  next();
}

module.exports = cancelOld;
