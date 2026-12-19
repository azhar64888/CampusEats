// A3 and A4: every order, newest first, with a button for its next step.
const NEXT = {
  Pending: { status: 'Preparing', label: 'Start preparing' },
  Preparing: { status: 'Ready', label: 'Mark ready' },
  Ready: { status: 'Collected', label: 'Mark collected' },
};
const grid = document.getElementById('orders');
const chips = document.getElementById('chips');
const banner = document.getElementById('banner');
let filter = '';
let last = '';
let shown = []; // the orders on screen, used by the edit window

function draw({ orders, counts }) {
  shown = orders;
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  chips.innerHTML = [['', 'All', all], ...Object.entries(counts).map(([s, n]) => [s, s, n])]
    .map(([value, label, n]) => `<button class="chip" data-status="${value}" aria-pressed="${value === filter}">${label} ${n}</button>`)
    .join('');

  grid.innerHTML = orders.map((o) => `
    <article class="ticket order-card ${o.isLate ? 'late' : ''}">
      <div class="ticket-part top">
        <div class="row"><span class="num">${esc(o.orderNumber)}</span>${badge(o.status)}</div>
        ${o.isLate ? `<div class="row priority">${lateBadge()}<b>Priority order</b></div>` : ''}
        <div class="who">${esc(o.studentName)}</div>
        <ul class="lines">${o.items.map((i) => `<li><b>${i.quantity} ×</b>${esc(i.name)}</li>`).join('')}</ul>
      </div>
      <div class="tear"></div>
      <div class="ticket-part">
        <div class="row"><span class="pickup">${icon('clock', 20)}${formatTime(o.pickupTime)}</span><b>${pkr(o.totalPkr)}</b></div>
        ${NEXT[o.status]
          ? `<button class="btn wide" data-id="${o.id}" data-next="${NEXT[o.status].status}">${NEXT[o.status].label}</button>
             <button class="btn outline wide" data-edit="${o.id}">Edit order</button>`
          : ''}
        ${o.rating ? `<div class="given">${stars(o.rating)}${o.comment ? `<p class="comment">${esc(o.comment)}</p>` : ''}</div>` : ''}
      </div>
    </article>`).join('') ||
    `<div class="empty" style="grid-column:1/-1"><h2>No ${esc(filter.toLowerCase())} orders</h2>
      <p class="muted">New orders appear here by themselves.</p></div>`;
}

async function load() {
  const asked = filter;
  try {
    const data = await api('GET', '/api/admin/orders?status=' + asked);
    if (asked !== filter) return; // the filter changed while waiting
    const text = asked + JSON.stringify(data);
    if (text !== last) draw(data); // redraw only when something changed
    last = text;
    banner.hidden = true;
  } catch (error) {
    if (error.status === 401 || error.status === 403) location.href = '/login';
    showBanner(error.message);
  }
}
function showBanner(message) {
  banner.textContent = message;
  banner.hidden = false;
}

chips.onclick = (e) => {
  const chip = e.target.closest('[data-status]');
  if (!chip) return;
  filter = chip.dataset.status;
  load();
};
grid.onclick = async (e) => {
  const button = e.target.closest('[data-next]');
  if (!button) return;
  button.disabled = true;
  let message = '';
  try {
    await api('PATCH', `/api/admin/orders/${button.dataset.id}/status`, { status: button.dataset.next });
  } catch (error) {
    message = error.message;
  }
  last = '';
  await load();
  if (message) showBanner(message);
};
load();
setInterval(load, 5000);
