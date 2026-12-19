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

// The eye button inside the password box shows or hides the password.
const password = document.getElementById('password');
const eye = document.createElement('button');
const passwordBox = document.createElement('div');
passwordBox.className = 'password-box';
password.replaceWith(passwordBox);
passwordBox.append(password, eye);
eye.type = 'button'; // so it does not submit the form
function showPassword(show) {
  password.type = show ? 'text' : 'password';
  eye.innerHTML = icon(show ? 'eyeOff' : 'eye', 22);
  eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
}
eye.onclick = () => showPassword(password.type === 'password');
showPassword(false);

// Admin only: after the password, the form asks for the code from the authenticator app.
let otpStep = false;
function showOtpStep(show) {
  otpStep = show;
  document.getElementById('password-step').hidden = show;
  document.getElementById('otp-step').hidden = !show;
  document.getElementById('code').value = '';
  document.getElementById(show ? 'code' : 'email').focus();
}

form.onsubmit = async (e) => {
  e.preventDefault();
  const button = form.querySelector('.btn');
  button.disabled = true;
  showErrors(form, null);
  try {
    const data = Object.fromEntries(new FormData(form));
    const url = isSignup ? '/api/auth/signup' : otpStep ? '/api/auth/login/otp' : '/api/auth/login';
    const { user, otpRequired } = await api('POST', url, otpStep ? { code: data.code } : data);
    if (otpRequired) {
      showOtpStep(true);
      button.disabled = false;
      return;
    }
    location.href = nextPage(user);
  } catch (error) {
    if (otpStep) showOtpStep(!error.startAgain); // clears the code, or goes back to the password
    showErrors(form, error);
    button.disabled = false;
  }
};
