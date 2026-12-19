// S4: one order and its status. Asks the backend for the latest status every 5 seconds.
const STEPS = ['Pending', 'Preparing', 'Ready', 'Collected'];
const box = document.getElementById('order');
const note = document.getElementById('note');
const id = location.pathname.split('/').pop();
let last = '';

document.getElementById('back').insertAdjacentHTML('afterbegin', icon('back', 22));

// The rating form for a collected order, or the feedback already given
function feedback(o) {
  if (o.status !== 'Collected') return '';
  if (o.rating) {
    return `<div class="feedback"><h2>Your feedback</h2>${stars(o.rating)}
      ${o.comment ? `<p class="comment">${esc(o.comment)}</p>` : ''}</div>`;
  }
  return `<form class="feedback" id="feedback" novalidate>
    <h2 id="rate-title">How was your order?</h2>
    <div class="stars pick" role="radiogroup" aria-labelledby="rate-title">${[1, 2, 3, 4, 5].map((n) => `
      <label><input class="sr-only" type="radio" name="rating" value="${n}" aria-label="${n} out of 5 stars">${icon('star', 32)}</label>`).join('')}
    </div>
    <div class="field"><label for="comment">Comment (optional)</label>
      <textarea id="comment" rows="3" maxlength="300"></textarea></div>
    <div class="banner" role="alert" hidden></div>
    <button class="btn wide">Send feedback</button>
  </form>`;
}

async function sendFeedback(e) {
  e.preventDefault();
  const form = e.target;
  const button = form.querySelector('.btn');
  const banner = form.querySelector('.banner');
  const picked = form.querySelector('[name="rating"]:checked');
  button.disabled = true; // stops a double click from sending twice
  try {
    draw(await api('POST', `/api/orders/${id}/feedback`, {
      rating: picked ? Number(picked.value) : null,
      comment: form.querySelector('#comment').value,
    }));
    document.getElementById('live').textContent = 'Thank you for your feedback';
  } catch (error) {
    if (error.status === 401) {
      location.href = '/login?next=' + location.pathname;
      return;
    }
    banner.textContent = error.message;
    banner.hidden = false;
    button.disabled = false;
  }
}

function draw(o) {
  const current = STEPS.indexOf(o.status);
  const finished = o.status === 'Collected';
  const cancelled = o.status === 'Cancelled';
  box.innerHTML = `<div class="ticket token">
    <div class="left">
      <p class="muted">${cancelled ? 'Order cancelled' : 'Show this at the counter'}</p>
      <h1 class="big">${esc(o.orderNumber)}</h1>
      <div class="pickup">${icon('clock', 22)}Pickup at ${formatTime(o.pickupTime)}</div>
      ${o.isLate ? `<div class="late-note">${lateBadge()}<span>Your order has priority. Collect it by 3:00 PM or it will be cancelled.</span></div>` : ''}
      ${cancelled ? '<div class="banner" style="margin-top:28px">Cancelled because it was not collected by 3:00 PM.</div>' : `<ol class="steps">${STEPS.map((step, i) => {
        const done = i < current || finished;
        const state = done ? 'done' : i === current ? 'now' : '';
        return `<li class="${state}" ${i === current ? 'aria-current="step"' : ''}>
          <span class="dot">${icon(done ? 'check' : STATUS_ICONS[step], 20)}</span>${step}</li>`;
      }).join('')}</ol>`}
    </div>
    <div class="right">
      <h2>Order details</h2>
      <p class="muted">${formatDate(o.createdAt)}</p>
      <ul class="lines">${o.items.map((i) => `
        <li><span>${i.quantity} × ${esc(i.name)}</span><span>${pkr(i.unitPricePkr * i.quantity)}</span></li>`).join('')}</ul>
      <div class="total-row"><span>Total</span><span>${pkr(o.totalPkr)}</span></div>
      ${feedback(o)}
    </div></div>`;
  const form = document.getElementById('feedback');
  if (form) form.onsubmit = sendFeedback;
  document.getElementById('live').textContent = 'Order status: ' + o.status;
}

async function load() {
  try {
    const order = await api('GET', '/api/orders/' + id);
    const text = JSON.stringify(order);
    if (text !== last) draw(order);
    last = text;
    note.textContent = order.status === 'Collected'
      ? 'Order complete. Enjoy your meal.'
      : order.status === 'Cancelled' ? 'This order was cancelled.' : 'This page updates every 5 seconds.';
    if (['Collected', 'Cancelled'].includes(order.status)) clearInterval(timer);
  } catch (error) {
    if (error.status === 401) location.href = '/login?next=' + location.pathname;
    else if (error.status === 404) {
      clearInterval(timer);
      box.innerHTML = `<div class="empty"><h2>Order not found</h2>
        <p class="muted">Check your order list.</p><a class="btn" href="/orders">My orders</a></div>`;
    } else note.textContent = error.message + ' Trying again.';
  }
}
const timer = setInterval(load, 5000);
load();
