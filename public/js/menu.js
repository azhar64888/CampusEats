// S2: the menu page, with the cart ticket beside it.
let allItems = []; // the whole menu, used by the cart
let shown = [];    // the result of the current filter and search
let categories = [];
let category = '';
let canOrder = true;

const grid = document.getElementById('menu');
const search = document.getElementById('search');

async function loadAll() {
  const data = await api('GET', '/api/menu');
  allItems = data.items;
  categories = data.categories;
}

// The backend does the filtering, so both filters go in the address.
let latest = 0;
async function loadShown() {
  const request = ++latest;
  const query = new URLSearchParams({ category, search: search.value.trim() });
  const data = await api('GET', '/api/menu?' + query);
  if (request === latest) shown = data.items; // ignore replies that arrive late
}

function draw() {
  document.getElementById('chips').innerHTML = ['', ...categories]
    .map((c) => `<button class="chip" data-category="${esc(c)}" aria-pressed="${c === category}">${esc(c || 'All')}</button>`)
    .join('');

  const cart = Cart.read();
  grid.innerHTML = shown.map((item) => `
    <article class="food ${item.isAvailable ? '' : 'sold-out'}">
      <div class="food-img">${foodImage(item)}</div>
      <div class="food-body">
        <div><h3>${esc(item.name)}</h3>
          <div class="meta"><div class="cat">${esc(item.category)}</div><div class="price">${pkr(item.pricePkr)}</div>
          ${canOrder && cart[item.id] ? `<div class="in-cart">${cart[item.id]} in cart</div>` : ''}</div></div>
        ${!item.isAvailable ? '<span class="sold-label">Sold out</span>'
          : canOrder ? `<button class="icon-btn" data-add="${item.id}" aria-label="Add ${esc(item.name)} to cart">${icon('plus', 22)}</button>` : ''}
      </div>
    </article>`).join('');
  if (shown.length === 0) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h2>No items found</h2>
      <p class="muted">Try another word or category.</p><button class="btn" id="clear">Show the full menu</button></div>`;
    document.getElementById('clear').onclick = () => { category = ''; search.value = ''; refresh(); };
  }
  if (canOrder) drawCart();
}

function drawCart() {
  renderCart(document.getElementById('cart'), { getMenu: () => allItems, reload: loadEverything, changed: draw });
  const lines = Cart.lines(allItems);
  const bar = document.getElementById('cart-bar');
  const count = Cart.count(lines);
  bar.hidden = count === 0;
  bar.innerHTML = `${icon('cart', 24)}<span>${count} ${count === 1 ? 'item' : 'items'} in cart</span>${pkr(Cart.total(lines))}`;
}

const loadEverything = () => Promise.all([loadAll(), loadShown()]);

async function refresh() {
  try {
    await loadShown();
    draw();
  } catch (error) {
    showLoadError(error);
  }
}

function showLoadError(error) {
  grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h2>The menu did not load</h2>
    <p class="muted">${esc(error.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
}

document.getElementById('chips').onclick = (e) => {
  const chip = e.target.closest('[data-category]');
  if (!chip) return;
  category = chip.dataset.category;
  refresh();
};
grid.onclick = (e) => {
  const button = e.target.closest('[data-add]');
  if (!button) return;
  Cart.add(button.dataset.add);
  draw();
  grid.querySelector(`[data-add="${button.dataset.add}"]`).focus();
};
let timer;
search.oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(refresh, 200); // wait until the student stops typing
};

document.getElementById('search-icon').innerHTML = icon('search', 20);
(async () => {
  const user = await userReady;
  canOrder = !user || user.role === 'student';
  if (!canOrder) {
    document.getElementById('cart').hidden = true;
    document.querySelector('.layout').classList.add('single');
  }
  try {
    await loadEverything();
    draw();
  } catch (error) {
    showLoadError(error);
  }
})();
