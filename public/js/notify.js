// Notifications. Checks the orders every 10 seconds and shows a message when one changes.
// Students hear about their own orders, the admin hears about everyone's.
userReady.then((user) => {
  if (!user) return;
  const isAdmin = user.role === 'admin';
  const url = isAdmin ? '/api/admin/orders' : '/api/orders';
  // What this tab has already seen. It is kept while moving between pages.
  const key = 'seen-orders-' + user.id;

  const box = document.createElement('div');
  box.className = 'toasts';
  box.setAttribute('role', 'status'); // screen readers read new messages aloud
  document.body.append(box);

  // Compares an order with how it looked before. Returns a message, or nothing.
  function studentMessage(o, old) {
    if (!old) return ''; // the student has just placed it
    if (o.status !== old.status) {
      return {
        Preparing: 'is being prepared.',
        Ready: 'is ready. Collect it at the counter.',
        Collected: 'is complete. How was it?',
        Cancelled: 'was cancelled because it was not collected by 3:00 PM.',
      }[o.status];
    }
    if (o.pickupTime !== old.pickupTime || o.totalPkr !== old.totalPkr) {
      return `was changed by the kitchen: pickup ${formatTime(o.pickupTime)}, total ${pkr(o.totalPkr)}.`;
    }
    if (o.isLate && !old.isLate) return 'is late. Collect it by 3:00 PM or it will be cancelled.';
  }
  function adminMessage(o, old) {
    if (!old) return `is a new order from ${o.studentName}, pickup ${formatTime(o.pickupTime)}.`;
    if (o.isLate && !old.isLate) return 'is late and now has priority.';
    if (o.rating && !old.rating) return `got ${o.rating} out of 5 stars from ${o.studentName}.`;
  }

  function beep() {
    try {
      const audio = new AudioContext();
      const sound = audio.createOscillator();
      const volume = audio.createGain();
      volume.gain.value = 0.1;
      sound.frequency.value = 880;
      sound.connect(volume).connect(audio.destination);
      sound.start();
      sound.stop(audio.currentTime + 0.2);
      sound.onended = () => audio.close();
    } catch { /* no sound on this device */ }
  }

  function show(text, href, tag) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `${icon('bell', 22)}<a href="${href}">${esc(text)}</a>
      <button aria-label="Close message">${icon('close', 18)}</button>`;
    toast.querySelector('button').onclick = () => toast.remove();
    box.append(toast);
    setTimeout(() => toast.remove(), 10000);

    // A desktop message too, if this tab is in the background and alerts are on
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const note = new Notification('CampusEats', { body: text, tag });
        note.onclick = () => { window.focus(); location.href = href; };
      } catch { /* some phones do not allow this */ }
    }
  }

  async function check() {
    let orders;
    try {
      ({ orders } = await api('GET', url));
    } catch (error) {
      if (error.status === 401 || error.status === 403) clearInterval(timer); // logged out
      return;
    }
    const seen = JSON.parse(sessionStorage.getItem(key)); // null the first time
    const now = {};
    const messages = [];
    for (const o of orders) {
      const { status, isLate, pickupTime, totalPkr, rating } = o;
      now[o.id] = { status, isLate, pickupTime, totalPkr, rating };
      const message = seen && (isAdmin ? adminMessage : studentMessage)(o, seen[o.id]);
      if (message) messages.push({ text: `${o.orderNumber} ${message}`, href: isAdmin ? '/admin/orders' : '/orders/' + o.id, tag: o.id });
    }
    sessionStorage.setItem(key, JSON.stringify(now));

    for (const m of messages.slice(0, 3)) show(m.text, m.href, m.tag);
    if (messages.length > 3) show(`${messages.length - 3} more order updates`, isAdmin ? '/admin/orders' : '/orders', 'more');
    if (messages.length) beep();
  }

  // A bell in the header turns on desktop messages. Browsers only allow asking after a click.
  if ('Notification' in window && Notification.permission === 'default') {
    const bell = document.createElement('button');
    bell.className = 'header-btn';
    bell.title = 'Turn on desktop alerts';
    bell.setAttribute('aria-label', bell.title);
    bell.innerHTML = icon('bell', 22);
    bell.onclick = async () => {
      if ((await Notification.requestPermission()) !== 'default') bell.remove();
    };
    document.querySelector('.header-user').prepend(bell);
  }

  const timer = setInterval(check, 10000);
  check();
});
