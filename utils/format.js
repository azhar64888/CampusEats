// Shapes database documents into the JSON the pages receive.
const { timeNow } = require('./validate');

const formatItem = (item) => ({
  id: item.id,
  name: item.name,
  category: item.category,
  pricePkr: item.pricePkr,
  imageUrl: item.imageUrl,
  isAvailable: item.isAvailable,
});

const formatOrder = (order) => ({
  id: order.id,
  orderNumber: 'CE-' + order.number,
  status: order.status,
  // Late: the pickup time has passed and the order is still open
  isLate: !['Collected', 'Cancelled'].includes(order.status) && order.pickupTime < timeNow(),
  pickupTime: order.pickupTime,
  totalPkr: order.totalPkr,
  createdAt: order.createdAt,
  rating: order.rating || null, // null until the student gives feedback
  comment: order.comment || '',
  items: order.items.map((i) => ({
    menuItemId: i.menuItem,
    name: i.name,
    unitPricePkr: i.unitPricePkr,
    quantity: i.quantity,
  })),
});

module.exports = { formatItem, formatOrder };
