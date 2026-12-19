// Creates the admin account and the starting menu.
// Safe to run again: it adds only what is missing and never deletes orders.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');

const menu = [
  ['Chicken Shawarma', 'Fast Food', 350, 'shawarma'],
  ['Zinger Burger', 'Fast Food', 450, 'burger'],
  ['Fries (Large)', 'Fast Food', 200, 'fries'],
  ['Chicken Biryani', 'Desi', 300, 'biryani'],
  ['Daal Chawal', 'Desi', 180, 'daal'],
  ['Samosa (2 pcs)', 'Snacks', 80, 'samosa'],
  ['Chai', 'Drinks', 60, 'chai'],
  ['Cold Drink', 'Drinks', 100, 'drink'],
  ['Cold Coffee', 'Drinks', 250, 'coffee'],
  ['Gulab Jamun (2 pcs)', 'Desserts', 120, 'gulab'],
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await User.init(); // make sure the unique email index exists

  const email = 'admin@campuseats.com';
  if (!(await User.exists({ email }))) {
    await User.create({
      name: 'Kitchen Admin',
      email,
      passwordHash: await bcrypt.hash('admin123', 10),
      role: 'admin',
    });
  }

  for (const [name, category, pricePkr, image] of menu) {
    await MenuItem.updateOne(
      { name },
      { $setOnInsert: { category, pricePkr, imageUrl: `/images/${image}.jpg`, isAvailable: true } },
      { upsert: true }
    );
    // Items added earlier with a line icon get the new photo.
    // An image the admin chose by hand is left alone.
    await MenuItem.updateOne(
      { name, imageUrl: `/images/${image}.svg` },
      { $set: { imageUrl: `/images/${image}.jpg` } }
    );
  }
  console.log(`Seed done: ${await MenuItem.countDocuments()} menu items, admin login ${email} / admin123`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());