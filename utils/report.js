// Builds the numbers for the admin dashboard from a list of orders (newest first).
// Students pay when they collect, so only collected orders count as sales.
const DAY = 24 * 60 * 60 * 1000;
const RANGES = { today: 1, week: 7, all: Infinity }; // how many days each choice covers

// The day in Pakistan as "2026-12-19"
const dayOf = (date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

// The moment a range starts. "all" starts at the beginning of time.
function startOf(range) {
  if (range === 'all') return new Date(0);
  const today = new Date(dayOf(new Date()) + 'T00:00:00+05:00');
  return new Date(today.getTime() - (RANGES[range] - 1) * DAY);
}

const sum = (orders) => orders.reduce((total, o) => total + o.totalPkr, 0);

function buildReport(allOrders, range) {
  const start = startOf(range);
  const orders = allOrders.filter((o) => o.createdAt >= start);
  const collected = orders.filter((o) => o.status === 'Collected');
  const cancelled = orders.filter((o) => o.status === 'Cancelled');
  const open = orders.filter((o) => !['Collected', 'Cancelled'].includes(o.status));
  const rated = orders.filter((o) => o.rating);

  // Sales for each of the last 7 days, oldest first
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = dayOf(new Date(Date.now() - i * DAY));
    const sold = allOrders.filter((o) => o.status === 'Collected' && dayOf(o.createdAt) === date);
    days.push({ date, orders: sold.length, sales: sum(sold) });
  }

  // Best sellers by money earned
  const items = new Map();
  for (const item of collected.flatMap((o) => o.items)) {
    const key = String(item.menuItem);
    const row = items.get(key) || { name: item.name, quantity: 0, sales: 0 };
    row.quantity += item.quantity;
    row.sales += item.quantity * item.unitPricePkr;
    items.set(key, row);
  }

  return {
    orders: { total: orders.length, collected: collected.length, open: open.length, cancelled: cancelled.length },
    sales: sum(collected),
    averageOrder: collected.length ? Math.round(sum(collected) / collected.length) : 0,
    openValue: sum(open),
    cancelledValue: sum(cancelled),
    days,
    topItems: [...items.values()].sort((a, b) => b.sales - a.sales).slice(0, 5),
    feedback: {
      count: rated.length,
      average: rated.length ? rated.reduce((total, o) => total + o.rating, 0) / rated.length : 0,
      stars: [5, 4, 3, 2, 1].map((n) => ({ rating: n, count: rated.filter((o) => o.rating === n).length })),
      latest: rated.slice(0, 5).map((o) => ({
        orderNumber: 'CE-' + o.number,
        studentName: o.user ? o.user.name : 'Deleted user',
        rating: o.rating,
        comment: o.comment || '',
      })),
    },
  };
}

module.exports = { RANGES, startOf, buildReport };
