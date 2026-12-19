// The cart. Only item ids and quantities are kept in the browser: {"<item id>": 2}.
// Names and prices always come from the backend, so they cannot be out of date.
const Cart = {
  read() {
    try {
      return JSON.parse(localStorage.getItem('cart')) || {};
    } catch {
      return {};
    }
  },
  set(id, quantity) {
    const cart = Cart.read();
    if (quantity < 1) delete cart[id];
    else cart[id] = Math.min(quantity, 20);
    localStorage.setItem('cart', JSON.stringify(cart));
  },
  add(id) {
    Cart.set(id, (Cart.read()[id] || 0) + 1);
  },
  clear() {
    localStorage.removeItem('cart');
  },
  // Joins the cart with the menu. Items deleted from the menu are dropped.
  lines(menu) {
    const cart = Cart.read();
    return menu.filter((item) => cart[item.id]).map((item) => ({ ...item, quantity: cart[item.id] }));
  },
  total: (lines) => lines.reduce((sum, l) => sum + l.pricePkr * l.quantity, 0),
  count: (lines) => lines.reduce((sum, l) => sum + l.quantity, 0),
};

// Pickup times every 15 minutes from 12:00 to 15:00
const PICKUP_TIMES = [];
for (let minutes = 12 * 60; minutes <= 15 * 60; minutes += 15) {
  PICKUP_TIMES.push(String(Math.floor(minutes / 60)) + ':' + String(minutes % 60).padStart(2, '0'));
}
// Current time in Pakistan as "HH:MM", whatever the device's time zone is
const timeNow = () =>
  new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
let pickupTime = '';
let cartError = '';

// Draws the cart ticket inside `box`. Used on the menu page and the cart page.
// getMenu returns the full menu, reload fetches it again, changed redraws the page.
function renderCart(box, { getMenu, reload, changed }) {
  const lines = Cart.lines(getMenu());
  if (lines.length === 0) {
    box.innerHTML = `<div class="ticket"><div class="ticket-part"><h2>Your order</h2>
      <p class="muted" style="margin-top:8px">Your cart is empty. Add something from the menu.</p></div></div>`;
    return;
  }
  const blocked = lines.some((l) => !l.isAvailable);
  const now = timeNow();
  const times = PICKUP_TIMES.filter((t) => t > now); // only times still to come
  const closed = times.length === 0;
  if (!times.includes(pickupTime)) pickupTime = ''; // forget a chosen time that has passed

  box.innerHTML = `<div class="ticket">
    <div class="ticket-part"><h2 style="margin-bottom:14px">Your order</h2>
      ${lines.map((l) => `
        <div class="cart-line ${l.isAvailable ? '' : 'bad'}">
          <div><div class="name">${esc(l.name)}</div>
            <div class="muted">${l.isAvailable ? pkr(l.pricePkr) + ' each' : 'Sold out, please remove it'}</div></div>
          <div class="line-total">${pkr(l.pricePkr * l.quantity)}</div>
          <div class="stepper">
            <button data-id="${l.id}" data-qty="${l.quantity - 1}" aria-label="One less ${esc(l.name)}">${icon('minus', 18)}</button>
            <b>${l.quantity}</b>
            <button data-id="${l.id}" data-qty="${l.quantity + 1}" aria-label="One more ${esc(l.name)}" ${l.quantity >= 20 ? 'disabled' : ''}>${icon('plus', 18)}</button>
          </div>
          <button class="remove" data-id="${l.id}" data-qty="0" aria-label="Remove ${esc(l.name)}">Remove</button>
        </div>`).join('')}
    </div>
    <div class="tear"></div>
    <form class="ticket-part" novalidate>
      <div class="total-row" style="margin-bottom:16px"><span>Total</span><span>${pkr(Cart.total(lines))}</span></div>
      <div class="field"><label for="pickup">Pickup time</label>
        <select id="pickup"><option value="">${closed ? 'Closed for today' : 'Choose a time'}</option>
          ${times.map((t) => `<option value="${t}" ${t === pickupTime ? 'selected' : ''}>${formatTime(t)}</option>`).join('')}
        </select></div>
      <div class="banner" role="alert" ${cartError ? '' : 'hidden'}>${esc(cartError)}</div>
      <button class="btn wide" ${blocked || closed ? 'disabled' : ''}>Place order</button>
      <p class="muted" style="margin-top:10px">Pay at the counter when you collect.</p>
    </form></div>`;

  for (const button of box.querySelectorAll('[data-qty]')) {
    button.onclick = () => {
      Cart.set(button.dataset.id, Number(button.dataset.qty));
      cartError = '';
      changed();
    };
  }
  box.querySelector('#pickup').onchange = (e) => { pickupTime = e.target.value; };
  box.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const button = box.querySelector('form .btn');
    button.disabled = true; // stops a double click from ordering twice
    try {
      const order = await api('POST', '/api/orders', {
        pickupTime,
        items: lines.map((l) => ({ menuItemId: l.id, quantity: l.quantity })),
      });
      Cart.clear();
      location.href = '/orders/' + order.id;
    } catch (error) {
      if (error.status === 401) {
        location.href = '/login?next=/cart';
        return;
      }
      cartError = error.message;
      if (error.status === 409) await reload(); // something sold out: show the latest menu
      changed();
    }
  };
}
