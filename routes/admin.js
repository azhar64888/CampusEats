const express = require('express');
const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const { validateMenuItem, validateOrder, hasErrors } = require('../utils/validate');
const { formatItem, formatOrder } = require('../utils/format');
const { requireRole } = require('../middleware/auth');
const cancelOld = require('../utils/cancelOld');
const { RANGES, startOf, buildReport } = require('../utils/report');

const router = express.Router();
router.use(requireRole('admin')); // A1: protects every route in this file

router.use(['/orders', '/dashboard'], cancelOld);

// A bad id in the address gives "not found" instead of a server error.
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Not found' });
  next();
});

// A2: menu management
router.post('/menu', async (req, res) => {
  const { fields, data } = validateMenuItem(req.body);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: 'Please fix the highlighted fields', fields });
  }
  res.status(201).json(formatItem(await MenuItem.create(data)));
});

router.put('/menu/:id', async (req, res) => {
  const { fields, data } = validateMenuItem(req.body);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: 'Please fix the highlighted fields', fields });
  }
  const item = await MenuItem.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(formatItem(item));
});

router.patch('/menu/:id/availability', async (req, res) => {
  if (typeof req.body.isAvailable !== 'boolean') {
    return res.status(400).json({ message: 'isAvailable must be true or false' });
  }
  const item = await MenuItem.findByIdAndUpdate(
    req.params.id,
    { isAvailable: req.body.isAvailable },
    { new: true }
  );
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(formatItem(item));
});

router.delete('/menu/:id', async (req, res) => {
  const item = await MenuItem.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.status(204).end();
});

// A3: all orders, late ones first and then newest first, with an optional status filter
router.get('/orders', async (req, res) => {
  const filter = Order.STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  const orders = await Order.find(filter).sort({ number: -1 }).populate('user', 'name rollNumber');

  const counts = Object.fromEntries(Order.STATUSES.map((s) => [s, 0]));
  for (const row of await Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])) {
    counts[row._id] = row.n;
  }
  res.json({
    counts,
    orders: orders.map((o) => ({
      ...formatOrder(o),
      studentName: o.user ? o.user.name : 'Deleted user',
      rollNumber: o.user ? o.user.rollNumber : '',
    })).sort((a, b) => b.isLate - a.isLate || (a.isLate ? a.pickupTime.localeCompare(b.pickupTime) : 0)),
  });
});

// Dashboard: sales, orders and feedback for today, the last 7 days or all time
router.get('/dashboard', async (req, res) => {
  const range = Object.hasOwn(RANGES, req.query.range) ? req.query.range : 'today';
  // The daily chart always needs 7 days, even when "today" is chosen.
  const from = startOf(range === 'all' ? 'all' : 'week');
  const orders = await Order.find({ createdAt: { $gte: from } })
    .sort({ number: -1 })
    .populate('user', 'name')
    .lean();
  res.json(buildReport(orders, range));
});

// Edit an order: change its items, quantities and pickup time until it is collected.
// Items already ordered keep their old price. New items get today's menu price.
router.put('/orders/:id', async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  const { fields, data } = validateOrder(req.body, order.pickupTime);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: Object.values(fields)[0], fields });
  }

  const menuItems = await MenuItem.find({ _id: { $in: [...data.quantities.keys()] } });
  const items = [];
  for (const [id, quantity] of data.quantities) {
    const old = order.items.find((i) => String(i.menuItem) === id);
    const menuItem = menuItems.find((m) => m.id === id);
    // Adding more needs the item to be on the menu and in stock.
    if (!old || quantity > old.quantity) {
      if (!menuItem) return res.status(409).json({ message: 'An item is no longer on the menu' });
      if (!menuItem.isAvailable) return res.status(409).json({ message: 'Sold out: ' + menuItem.name });
    }
    items.push({
      menuItem: id,
      name: old ? old.name : menuItem.name,
      unitPricePkr: old ? old.unitPricePkr : menuItem.pricePkr,
      quantity,
    });
  }
  const totalPkr = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);

  const updated = await Order.findOneAndUpdate(
    { _id: order.id, status: { $nin: ['Collected', 'Cancelled'] } },
    { items, totalPkr, pickupTime: data.pickupTime },
    { new: true }
  );
  if (!updated) return res.status(409).json({ message: 'A collected or cancelled order cannot be edited' });
  res.json(formatOrder(updated));
});

// A4: move one step forward. The update runs only if the order still has the
// previous status, so steps cannot be skipped, reversed or applied twice.
router.patch('/orders/:id/status', async (req, res) => {
  const nextIndex = Order.STATUSES.indexOf(req.body.status);
  // Orders are cancelled only by the 3:00 PM rule, never from here
  if (nextIndex === -1 || req.body.status === 'Cancelled') return res.status(400).json({ message: 'Unknown status' });

  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: Order.STATUSES[nextIndex - 1] || null },
    { status: req.body.status },
    { new: true }
  );
  if (order) return res.json(formatOrder(order));

  const exists = await Order.exists({ _id: req.params.id });
  if (!exists) return res.status(404).json({ message: 'Order not found' });
  res.status(409).json({ message: 'This order cannot move to ' + req.body.status + ' now' });
});

module.exports = router;
