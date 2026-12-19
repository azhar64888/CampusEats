const express = require('express');
const MenuItem = require('../models/MenuItem');
const { text } = require('../utils/validate');
const { formatItem } = require('../utils/format');

const router = express.Router();

// S2: the menu, with an optional category filter and search.
router.get('/', async (req, res) => {
  const category = text(req.query.category);
  const search = text(req.query.search).slice(0, 80);
  const filter = {};
  if (category) filter.category = category;
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // treat symbols as plain text
    filter.name = { $regex: safe, $options: 'i' };
  }
  const items = await MenuItem.find(filter).sort({ _id: 1 });
  res.json({ items: items.map(formatItem), categories: MenuItem.CATEGORIES });
});

module.exports = router;
