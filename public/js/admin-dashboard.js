// Finance dashboard: sales, orders, best sellers and feedback for the chosen period.
const report = document.getElementById('report');
const ranges = document.getElementById('ranges');
const banner = document.getElementById('banner');
const RANGE_NAMES = { today: 'today', week: 'last 7 days', all: 'all time' };
let range = 'today';
let last = '';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const tile = (label, value, detail) =>
  `<div class="tile"><div class="muted">${label}</div><div class="value">${value}</div><div class="muted">${detail}</div></div>`;
// Large amounts are shortened above the bars: 12500 becomes 12.5K
const short = (n) => n.toLocaleString('en-US', n >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : {});
const dayName = (date, options) => new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
// The width or height of a bar, compared with the biggest one
const share = (n, rows, key) => (n / Math.max(1, ...rows.map((r) => r[key]))) * 100;

function draw(r) {
  const { orders, days, topItems, feedback } = r;
  const period = RANGE_NAMES[range];
  report.innerHTML = `
    <div class="tiles">
      ${tile('Sales', pkr(r.sales), plural(orders.collected, 'collected order'))}
      ${tile('Total orders', orders.total, `${orders.collected} collected, ${orders.open} open, ${orders.cancelled} cancelled`)}
      ${tile('Average order', pkr(r.averageOrder), 'Collected orders only')}
      ${tile('Waiting for payment', pkr(r.openValue), plural(orders.open, 'open order'))}
      ${tile('Lost to cancelled', pkr(r.cancelledValue), plural(orders.cancelled, 'cancelled order'))}
      ${tile('Average rating', feedback.count ? feedback.average.toFixed(1) + ' / 5' : 'None yet', plural(feedback.count, 'feedback').replace('feedbacks', 'feedback'))}
    </div>
    <div class="panels">
      <section class="panel"><h2>Sales per day</h2><p class="muted">Last 7 days, in PKR</p>
        <ol class="columns">${days.map((d) => `
          <li tabindex="0" data-tip="${dayName(d.date, { day: 'numeric', month: 'short' })}: ${pkr(d.sales)}, ${plural(d.orders, 'order')}">
            <span class="amount">${short(d.sales)}</span>
            <span class="column" style="height:${share(d.sales, days, 'sales') * 1.5}px"></span>
            <span class="day">${dayName(d.date, { weekday: 'short' })}</span></li>`).join('')}</ol>
      </section>
      <section class="panel"><h2>Best sellers</h2><p class="muted">By sales, ${period}</p>
        ${topItems.length ? `<ul class="bars">${topItems.map((i) => `
          <li><span>${esc(i.name)} <span class="muted">× ${i.quantity}</span></span><b>${pkr(i.sales)}</b>
            <span class="track"><span style="width:${share(i.sales, topItems, 'sales')}%"></span></span></li>`).join('')}</ul>`
          : '<p class="nothing">No collected orders yet.</p>'}
      </section>
      <section class="panel"><h2>Ratings</h2><p class="muted">Number of orders, ${period}</p>
        ${feedback.count ? `<ul class="bars">${feedback.stars.map((s) => `
          <li><span>${plural(s.rating, 'star')}</span><b>${s.count}</b>
            <span class="track"><span style="width:${share(s.count, feedback.stars, 'count')}%"></span></span></li>`).join('')}</ul>`
          : '<p class="nothing">No feedback yet.</p>'}
      </section>
      <section class="panel"><h2>Latest feedback</h2><p class="muted">From students, ${period}</p>
        ${feedback.latest.length ? `<ul class="reviews">${feedback.latest.map((f) => `
          <li><div class="who"><b>${esc(f.studentName)}</b><span class="muted">${esc(f.orderNumber)}</span>${stars(f.rating)}</div>
            ${f.comment ? `<p class="comment">${esc(f.comment)}</p>` : ''}</li>`).join('')}</ul>`
          : '<p class="nothing">No feedback yet.</p>'}
      </section>
    </div>`;
}

async function load() {
  const asked = range;
  try {
    const data = await api('GET', '/api/admin/dashboard?range=' + asked);
    if (asked !== range) return; // another period was chosen while waiting
    const text = asked + JSON.stringify(data);
    if (text !== last) draw(data); // redraw only when something changed
    last = text;
    banner.hidden = true;
  } catch (error) {
    if (error.status === 401 || error.status === 403) location.href = '/login';
    banner.textContent = error.message;
    banner.hidden = false;
  }
}

ranges.onclick = (e) => {
  const chip = e.target.closest('[data-range]');
  if (!chip) return;
  range = chip.dataset.range;
  for (const c of ranges.children) c.setAttribute('aria-pressed', c === chip);
  load();
};
load();
setInterval(load, 15000);
