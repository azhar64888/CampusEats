// S1: the sign-up and login forms share this file.
const form = document.querySelector('form');
const isSignup = form.id === 'signup';

// After login, go back to the page the student came from.
// Only addresses inside this site are accepted.
function nextPage(user) {
  if (user.role === 'admin') return '/admin/orders';
  const next = new URLSearchParams(location.search).get('next') || '/';
  const url = new URL(next, location.origin);
  return url.origin === location.origin ? url.pathname : '/';
}

// Keep ?next= when moving between login and sign-up.
document.getElementById('switch').search = location.search;

form.onsubmit = async (e) => {
  e.preventDefault();
  const button = form.querySelector('.btn');
  button.disabled = true;
  showErrors(form, null);
  try {
    const data = Object.fromEntries(new FormData(form));
    const { user } = await api('POST', isSignup ? '/api/auth/signup' : '/api/auth/login', data);
    location.href = nextPage(user);
  } catch (error) {
    showErrors(form, error);
    button.disabled = false;
  }
};
