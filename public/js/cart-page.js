// S3: the cart on its own page, used on phones.
let menu = [];
const box = document.getElementById('cart');
const load = async () => { menu = (await api('GET', '/api/menu')).items; };
const draw = () => renderCart(box, { getMenu: () => menu, reload: load, changed: draw });

userReady.then(async (user) => {
  if (user && user.role === 'admin') {
    location.href = '/admin/orders';
    return;
  }
  try {
    await load();
    draw();
  } catch (error) {
    box.innerHTML = `<div class="banner">${esc(error.message)}</div>`;
  }
});
