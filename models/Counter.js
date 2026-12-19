const mongoose = require('mongoose');

// One small document that remembers the last order number used.
const counterSchema = new mongoose.Schema({ _id: String, value: { type: Number, default: 0 } });
const Counter = mongoose.model('Counter', counterSchema);

// $inc is atomic, so two orders placed together can never get the same number.
async function nextOrderNumber() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'orders' },
    { $inc: { value: 1 } },
    { new: true, upsert: true }
  );
  return 1000 + counter.value;
}

module.exports = { nextOrderNumber };
