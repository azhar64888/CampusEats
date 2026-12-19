const mongoose = require('mongoose');

const STATUSES = ['Pending', 'Preparing', 'Ready', 'Collected', 'Cancelled'];

const orderSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true }, // 1042 is shown as CE-1042
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Name and price are copied, so editing or deleting a menu item
    // never changes an old order.
    items: [
      {
        _id: false,
        menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
        name: { type: String, required: true },
        unitPricePkr: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    totalPkr: { type: Number, required: true },
    pickupTime: { type: String, required: true }, // "13:15"
    status: { type: String, enum: STATUSES, default: 'Pending' },
    // Feedback, added once by the student after the order is collected.
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;
