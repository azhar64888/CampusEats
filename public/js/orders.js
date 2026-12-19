// S5: the student's own past orders.
const list = document.getElementById('orders');
let past = []; // the orders on screen, used by "Order again"

async function load() {
  try {
    const { orders } = await api('GET', '/api/orders');
    if (orders.length === 0) {
      list.innerHTML = `<div class="empty"><h2>No orders yet</h2>
        <p class="muted">Your orders will be listed here.</p><a class="btn" href="/">Browse the menu</a></div>`;
      return;
    }
    past = orders;
    list.innerHTML = orders.map((o) => `
      <div class="history-row"><a href="/orders/${o.id}">
        <span class="num">${esc(o.orderNumber)}</span>
        <span class="date muted">${formatDate(o.createdAt)}</span>
        <span class="items">${o.items.map((i) => `${i.quantity} × ${esc(i.name)}`).join(', ')}</span>
        <span class="total">${pkr(o.totalPkr)}</span>
        ${o.isLate ? lateBadge() : badge(o.status)}
      </a><button class="btn" data-again="${o.id}" aria-label="Order ${esc(o.orderNumber)} again">Order again</button></div>`).join('');
  } catch (error) {
    if (error.status === 401) location.href = '/login?next=/orders';
    else if (!list.querySelector('a')) list.innerHTML = `<div class="banner">${esc(error.message)}</div>`;
  }
}

// Puts the old order's items in the cart and opens it. The cart page shows today's
// prices, marks sold-out items and asks for a new pickup time.
list.onclick = (e) => {
  const button = e.target.closest('[data-again]');
  if (!button) return;
  const cart = Cart.read();
  for (const i of past.find((o) => o.id === button.dataset.again).items) {
    // Keeps what is already in the cart, and a second click does not double it
    Cart.set(i.menuItemId, Math.max(cart[i.menuItemId] || 0, i.quantity));
  }
  location.href = '/cart';
};
load();
setInterval(load, 5000);
