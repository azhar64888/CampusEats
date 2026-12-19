// Helpers shared by every page, and the page header.

// Turns < > & " ' into safe text, so a script typed as a name is shown, not run.
function esc(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (c) => map[c]);
}

const pkr = (amount) => 'PKR ' + Number(amount).toLocaleString('en-US');

// "13:15" becomes "1:15 PM"
function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
    hour12: true, timeZone: 'Asia/Karachi',
  });

const STATUS_ICONS = { Pending: 'receipt', Preparing: 'pot', Ready: 'bag', Collected: 'check', Cancelled: 'close' };
const badge = (status) => `<span class="badge ${esc(status)}">${icon(STATUS_ICONS[status], 18)}${esc(status)}</span>`;

const lateBadge = () => `<span class="badge Late">${icon('clock', 18)}Late</span>`;

// A saved rating, drawn as 5 stars with the first `rating` filled
const stars = (rating) => `<span class="stars" role="img" aria-label="${rating} out of 5 stars">${
  [1, 2, 3, 4, 5].map((n) => `<span class="${n <= rating ? 'on' : ''}">${icon('star', 22)}</span>`).join('')}</span>`;

// Our own drawings are small icons. Any other image is shown as a full photo.
function foodImage(item) {
  const isIcon = /^\/images\/.*\.svg$/.test(item.imageUrl);
  return `<img src="${esc(item.imageUrl)}" alt="${esc(item.name)}" class="${isIcon ? '' : 'photo'}" loading="lazy">`;
}

// If a picture cannot load, show the placeholder instead of a broken image.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName !== 'IMG' || img.src.endsWith('/images/placeholder.svg')) return;
  img.src = '/images/placeholder.svg';
  img.classList.remove('photo');
}, true);

// All requests to our backend go through here.
async function api(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw { status: 0, message: 'Cannot reach the server. Check that it is running.' };
  }
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw { status: response.status, message: 'Something went wrong', ...data };
  return data;
}

// Shows backend errors beside the matching inputs (name="email" uses #email-error).
function showErrors(form, error) {
  const fields = error ? error.fields || {} : {};
  for (const input of form.querySelectorAll('[name]')) {
    const message = fields[input.name] || '';
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    const box = document.getElementById(input.name + '-error');
    if (box) box.textContent = message;
  }
  const banner = form.querySelector('.banner');
  banner.hidden = !error;
  banner.textContent = error ? error.message : '';
  const firstBad = form.querySelector('[aria-invalid="true"]');
  if (firstBad) firstBad.focus();
}

// ---- Header ----
function renderHeader(user) {
  const here = location.pathname;
  const link = (href, label) =>
    `<a href="${href}" ${here === href ? 'aria-current="page"' : ''}>${label}</a>`;
  let links = link('/', 'Menu');
  if (user && user.role === 'student') links += link('/orders', 'My orders');
  if (user && user.role === 'admin') {
    links = link('/admin/orders', 'Live orders') + link('/admin/menu', 'Manage menu') + link('/admin/dashboard', 'Dashboard') + link('/', 'Student menu');
  }
  const account = user
    ? `<span class="header-btn user-name">${esc(user.name)}</span>
       <button class="header-btn" id="logout">Log out</button>`
    : `<a class="header-btn" href="/login" style="text-decoration:none">Log in</a>
       <a class="btn" href="/signup">Sign up</a>`;
  document.getElementById('header').innerHTML = `
    <div class="wrap">
      <a class="brand" href="${user && user.role === 'admin' ? '/admin/orders' : '/'}">CampusEats</a>
      <nav class="nav" aria-label="Main">${links}</nav>
      <div class="header-user">${account}</div>
    </div>`;
  const logout = document.getElementById('logout');
  if (logout) {
    logout.onclick = async () => {
      await api('POST', '/api/auth/logout').catch(() => {});
      localStorage.removeItem('cart');
      location.href = '/login';
    };
  }
}

// Other scripts wait for this to learn who is logged in.
const userReady = api('GET', '/api/auth/me')
  .then((data) => data.user)
  .catch(() => null)
  .then((user) => {
    renderHeader(user);
    return user;
  });
