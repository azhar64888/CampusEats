const mongoose = require('mongoose');

const CATEGORIES = ['Fast Food', 'Desi', 'Snacks', 'Drinks', 'Desserts'];

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: CATEGORIES },
  pricePkr: { type: Number, required: true, min: 1 },
  imageUrl: { type: String, default: '/images/placeholder.svg' },
  isAvailable: { type: Boolean, default: true }, // false = sold out
});

module.exports = mongoose.model('MenuItem', menuItemSchema);
module.exports.CATEGORIES = CATEGORIES;
