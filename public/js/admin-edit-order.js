// Edit an order: add or remove items and choose the pickup time again.
// Uses PICKUP_TIMES and timeNow from cart.js, and shown, grid and load from admin-orders.js.
const editDialog = document.getElementById('edit-dialog');
let editing = null; // the order being edited: { id, orderNumber, savedTime, time, lines }
let menuItems = [];
let editError = '';

function drawEdit() {
  const { lines } = editing;
  const now = timeNow();
  // Times still to come, plus the time the order already has
  const times = PICKUP_TIMES.filter((t) => t > now || t === editing.savedTime);
  const canAdd = menuItems.filter((m) => m.isAvailable && !lines.some((l) => l.id === m.id));
  const total = lines.reduce((sum, l) => sum + l.pricePkr * l.quantity, 0);

  editDialog.innerHTML = `<form novalidate>
    <h2 id="edit-title">Edit ${esc(editing.orderNumber)}</h2>
    <div class="banner" role="alert" ${editError ? '' : 'hidden'}>${esc(editError)}</div>
    ${lines.map((l) => `
      <div class="cart-line">
        <div><div class="name">${esc(l.name)}</div><div class="muted">${pkr(l.pricePkr)} each</div></div>
        <div class="stepper">
          <button type="button" data-id="${l.id}" data-qty="${l.quantity - 1}" aria-label="One less ${esc(l.name)}">${icon('minus', 18)}</button>
          <b>${l.quantity}</b>
          <button type="button" data-id="${l.id}" data-qty="${l.quantity + 1}" aria-label="One more ${esc(l.name)}" ${l.quantity >= 20 ? 'disabled' : ''}>${icon('plus', 18)}</button>
        </div>
      </div>`).join('') || '<p class="muted">Add at least one item.</p>'}
    <div class="field" style="margin-top:16px"><label for="edit-add">Add an item</label>
      <select id="edit-add"><option value="">Choose an item</option>
        ${canAdd.map((m) => `<option value="${m.id}">${esc(m.name)}, ${pkr(m.pricePkr)}</option>`).join('')}
      </select></div>
    <div class="field"><label for="edit-time">Pickup time</label>
      <select id="edit-time">
        ${times.map((t) => `<option value="${t}" ${t === editing.time ? 'selected' : ''}>${formatTime(t)}</option>`).join('')}
      </select></div>
    <div class="total-row"><span>Total</span><span>${pkr(total)}</span></div>
    <div class="dialog-actions"><button type="button" class="btn outline" data-close>Cancel</button>
      <button class="btn" ${lines.length ? '' : 'disabled'}>Save changes</button></div>
  </form>`;
}

// Open the window from the "Edit order" button on a card
grid.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-edit]');
  if (!button) return;
  const order = shown.find((o) => o.id === button.dataset.edit);
  try {
    menuItems = (await api('GET', '/api/menu')).items;
  } catch (error) {
    showBanner(error.message);
    return;
  }
  editing = {
    id: order.id,
    orderNumber: order.orderNumber,
    savedTime: order.pickupTime,
    time: order.pickupTime,
    lines: order.items.map((i) => ({ id: i.menuItemId, name: i.name, pricePkr: i.unitPricePkr, quantity: i.quantity })),
  };
  editError = '';
  drawEdit();
  if (!editDialog.open) editDialog.showModal();
});

editDialog.onclick = (e) => {
  if (e.target.closest('[data-close]')) editDialog.close();
  const step = e.target.closest('[data-qty]');
  if (!step) return;
  const quantity = Number(step.dataset.qty);
  if (quantity < 1) editing.lines = editing.lines.filter((l) => l.id !== step.dataset.id);
  else editing.lines.find((l) => l.id === step.dataset.id).quantity = quantity;
  drawEdit();
};

editDialog.onchange = (e) => {
  if (e.target.id === 'edit-time') editing.time = e.target.value;
  if (e.target.id === 'edit-add' && e.target.value) {
    const item = menuItems.find((m) => m.id === e.target.value);
    editing.lines.push({ id: item.id, name: item.name, pricePkr: item.pricePkr, quantity: 1 });
    drawEdit();
  }
};

editDialog.onsubmit = async (e) => {
  e.preventDefault();
  editDialog.querySelector('.btn:not(.outline)').disabled = true; // stops a double click
  try {
    await api('PUT', '/api/admin/orders/' + editing.id, {
      pickupTime: editing.time,
      items: editing.lines.map((l) => ({ menuItemId: l.id, quantity: l.quantity })),
    });
    editDialog.close();
    load();
  } catch (error) {
    if (error.status === 401 || error.status === 403) location.href = '/login';
    editError = error.message;
    drawEdit();
  }
};
