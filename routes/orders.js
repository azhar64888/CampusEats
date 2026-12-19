const express = require('express');
const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const { nextOrderNumber } = require('../models/Counter');
const { validateOrder, validateFeedback, hasErrors } = require('../utils/validate');
const { formatOrder } = require('../utils/format');
const { requireRole } = require('../middleware/auth');
const cancelOld = require('../utils/cancelOld');

const router = express.Router();
router.use(requireRole('student'));
router.use(cancelOld);

// S3: place an order. The browser sends only item ids, quantities and a pickup time.
// Prices and the total come from the database.
router.post('/', async (req, res) => {
  const { fields, data } = validateOrder(req.body);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: Object.values(fields)[0], fields });
  }

  const ids = [...data.quantities.keys()];
  const menuItems = await MenuItem.find({ _id: { $in: ids } });
  if (menuItems.length !== ids.length) {
    return res.status(409).json({ message: 'An item in your cart is no longer on the menu' });
  }
  const soldOut = menuItems.filter((m) => !m.isAvailable).map((m) => m.name);
  if (soldOut.length > 0) {
    return res.status(409).json({ message: `Sold out: ${soldOut.join(', ')}. Remove it to continue.` });
  }

  const items = menuItems.map((m) => ({
    menuItem: m._id,
    name: m.name,
    unitPricePkr: m.pricePkr,
    quantity: data.quantities.get(m.id),
  }));
  const totalPkr = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);

  const order = await Order.create({
    number: await nextOrderNumber(),
    user: req.session.user.id,
    items,
    totalPkr,
    pickupTime: data.pickupTime,
  });
  res.status(201).json(formatOrder(order));
});

// S5: only the logged-in student's own orders.
router.get('/', async (req, res) => {
  const orders = await Order.find({ user: req.session.user.id }).sort({ number: -1 });
  res.json({ orders: orders.map(formatOrder) });
});

// S4: one order. Searching by id AND user means another student's order is "not found".
router.get('/:id', async (req, res) => {
  const order = mongoose.isValidObjectId(req.params.id)
    ? await Order.findOne({ _id: req.params.id, user: req.session.user.id })
    : null;
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(formatOrder(order));
});

// Feedback on a collected order. The update runs only if the order is the student's own,
// is collected and has no rating yet, so feedback cannot be sent early or twice.
router.post('/:id/feedback', async (req, res) => {
  const { fields, data } = validateFeedback(req.body);
  if (hasErrors(fields)) {
    return res.status(400).json({ message: Object.values(fields)[0], fields });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Order not found' });
  }
  const mine = { _id: req.params.id, user: req.session.user.id };
  const order = await Order.findOneAndUpdate({ ...mine, status: 'Collected', rating: null }, data, { new: true });
  if (order) return res.status(201).json(formatOrder(order));

  const existing = await Order.findOne(mine);
  if (!existing) return res.status(404).json({ message: 'Order not found' });
  res.status(409).json({
    message: existing.rating ? 'You already rated this order' : 'You can rate this order after you collect it',
  });
});

module.exports = router;
