// A2: add, edit, delete and switch items between available and sold out.
const rows = document.getElementById('rows');
const banner = document.getElementById('banner');
const dialog = document.getElementById('item-dialog');
const form = dialog.querySelector('form');
const confirmDialog = document.getElementById('delete-dialog');
let items = [];
let editing = null; // the item being edited, or null when adding
let deleting = null;

async function load() {
  try {
    const data = await api('GET', '/api/menu');
    items = data.items;
    if (form.category.options.length === 1) {
      for (const c of data.categories) form.category.add(new Option(c, c));
    }
    draw();
  } catch (error) {
    showBanner(error.message);
  }
}

function draw() {
  rows.innerHTML = items.map((item) => `<tr>
    <td><div class="item-cell"><div class="thumb">${foodImage(item)}</div>${esc(item.name)}</div></td>
    <td>${esc(item.category)}</td>
    <td class="num">${pkr(item.pricePkr)}</td>
    <td><button class="switch" role="switch" aria-checked="${item.isAvailable}" data-toggle="${item.id}" aria-label="${esc(item.name)} available">
      <span class="track"></span>${item.isAvailable ? 'Available' : 'Sold out'}</button></td>
    <td><div class="actions">
      <button class="icon-btn plain" data-edit="${item.id}" aria-label="Edit ${esc(item.name)}">${icon('edit', 22)}</button>
      <button class="icon-btn plain" data-delete="${item.id}" aria-label="Delete ${esc(item.name)}">${icon('trash', 22)}</button>
    </div></td></tr>`).join('') ||
    '<tr><td colspan="5">The menu is empty. Add the first item.</td></tr>';
}

function showBanner(message) {
  banner.textContent = message;
  banner.hidden = !message;
}

function openForm(item) {
  editing = item;
  form.reset();
  showErrors(form, null);
  document.getElementById('form-title').textContent = item ? 'Edit item' : 'Add item';
  if (item) {
    for (const key of ['name', 'category', 'pricePkr', 'imageUrl']) form.elements[key].value = item[key];
  }
  dialog.showModal();
}

document.getElementById('add').onclick = () => openForm(null);
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => button.closest('dialog').close();
}

form.onsubmit = async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  try {
    if (editing) await api('PUT', '/api/admin/menu/' + editing.id, data);
    else await api('POST', '/api/admin/menu', data);
    dialog.close();
    showBanner('');
    load();
  } catch (error) {
    showErrors(form, error);
  }
};

rows.onclick = async (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { toggle, edit, delete: remove } = button.dataset;
  const item = items.find((i) => i.id === (toggle || edit || remove));
  if (edit) openForm(item);
  if (remove) {
    deleting = item;
    document.getElementById('delete-name').textContent = `Delete ${item.name}?`;
    confirmDialog.showModal();
  }
  if (toggle) {
    try {
      await api('PATCH', `/api/admin/menu/${item.id}/availability`, { isAvailable: !item.isAvailable });
      showBanner('');
    } catch (error) {
      showBanner(error.message);
    }
    load();
  }
};

document.getElementById('confirm-delete').onclick = async () => {
  confirmDialog.close();
  try {
    await api('DELETE', '/api/admin/menu/' + deleting.id);
    showBanner('');
  } catch (error) {
    showBanner(error.message);
  }
  load();
};
load();
