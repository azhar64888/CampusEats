// Every function returns { fields, data }.
// fields holds the error messages; if it is empty, data is clean and safe to save.
const { CATEGORIES } = require('../models/MenuItem');

// Anything that is not a string becomes '', so an object such as {"$ne": null}
// can never reach a database query.
const text = (value) => (typeof value === 'string' ? value.trim() : '');

function validateSignup(body) {
  const fields = {};
  const data = {
    name: text(body.name),
    rollNumber: text(body.rollNumber),
    email: text(body.email).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  };
  if (!data.name || data.name.length > 80) fields.name = 'Enter your name (up to 80 characters)';
  if (!data.rollNumber || data.rollNumber.length > 30) fields.rollNumber = 'Enter your roll number';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 120) {
    fields.email = 'Enter a valid email address';
  }
  if (data.password.length < 8 || data.password.length > 72) {
    fields.password = 'Use 8 to 72 characters';
  }
  return { fields, data };
}

function validateMenuItem(body) {
  const fields = {};
  const price = body.pricePkr === '' || body.pricePkr === null ? NaN : Number(body.pricePkr);
  const data = {
    name: text(body.name),
    category: text(body.category),
    pricePkr: price,
    imageUrl: text(body.imageUrl) || '/images/placeholder.svg',
  };
  if (!data.name || data.name.length > 80) fields.name = 'Enter the item name (up to 80 characters)';
  if (!CATEGORIES.includes(data.category)) fields.category = 'Choose a category';
  if (!Number.isInteger(price) || price < 1 || price > 100000) {
    fields.pricePkr = 'Enter a whole price from PKR 1 to 100,000';
  }
  if (!/^(\/images\/|https?:\/\/)\S+$/.test(data.imageUrl)) {
    fields.imageUrl = 'Use a path like /images/chai.svg or a web address';
  }
  return { fields, data };
}

// Current time in Pakistan as "HH:MM", so it can be compared with a pickup time.
const timeNow = () =>
  new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });

// savedTime is set when an order is edited: its own pickup time may stay, even if it has passed.
function validateOrder(body, savedTime = '') {
  const fields = {};
  const pickupTime = text(body.pickupTime);
  const isTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime);
  if (!isTime || pickupTime < '12:00' || pickupTime > '15:00') {
    fields.pickupTime = 'Choose a time from 12:00 PM to 3:00 PM';
  } else if (pickupTime !== savedTime && pickupTime <= timeNow()) {
    fields.pickupTime = 'This pickup time has passed. Choose a later time';
  }

  // If an item is listed twice, its quantities are added together.
  const quantities = new Map();
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) fields.items = 'Your cart is empty';
  for (const item of items) {
    const id = text(item && item.menuItemId);
    const quantity = item && item.quantity;
    if (!/^[0-9a-f]{24}$/i.test(id) || !Number.isInteger(quantity) || quantity < 1) {
      fields.items = 'Choose a quantity from 1 to 20 for each item';
      break;
    }
    quantities.set(id, (quantities.get(id) || 0) + quantity);
  }
  if ([...quantities.values()].some((q) => q > 20)) {
    fields.items = 'Choose a quantity from 1 to 20 for each item';
  }
  return { fields, data: { pickupTime, quantities } };
}

function validateFeedback(body) {
  const fields = {};
  const data = { rating: body.rating, comment: text(body.comment) };
  if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) {
    fields.rating = 'Choose a rating from 1 to 5 stars';
  }
  if (data.comment.length > 300) fields.comment = 'Keep your comment under 300 characters';
  return { fields, data };
}

const hasErrors = (fields) => Object.keys(fields).length > 0;

module.exports = { text, timeNow, validateSignup, validateMenuItem, validateOrder, validateFeedback, hasErrors };
