// ==========================================================================
// LUWA · Conectar a la Nube (inicio de sesión)
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv } from '../../core/i18n.js';
import { login, AuthError } from '../../services/auth.service.js';

const form = document.getElementById('loginForm');
const user = form.querySelector('#username');
const pass = form.querySelector('#password');
const submit = form.querySelector('button[type="submit"]');
const label = form.querySelector('[data-submit-label]');
const ok = form.querySelector('[data-status="ok"]');
const err = form.querySelector('[data-status="error"]');

const ERRORS = { credentials: 'pages.auth.credentials', 'no-token': 'pages.auth.noToken', network: 'pages.auth.network' };

function showError(key) {
  ok.classList.remove('is-visible');
  err.textContent = t(key);
  err.classList.add('is-visible');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  ok.classList.remove('is-visible');
  err.classList.remove('is-visible');
  const username = user.value.trim();
  if (!username || !pass.value) { showError('pages.auth.empty'); return; }

  submit.disabled = true;
  label.textContent = t('pages.auth.connecting');
  try {
    await login(username, pass.value);
    ok.classList.add('is-visible');
    setTimeout(() => { window.location.href = 'cloud.html'; }, 800);
  } catch (error) {
    showError(error instanceof AuthError ? ERRORS[error.code] : 'pages.auth.network');
  } finally {
    submit.disabled = false;
    label.textContent = t('pages.auth.submit');
  }
});

// Mostrar / ocultar contraseña
const eye = form.querySelector('[data-toggle-pw]');
eye.addEventListener('click', () => {
  const visible = pass.type === 'text';
  pass.type = visible ? 'password' : 'text';
  eye.setAttribute('aria-pressed', String(!visible));
  eye.setAttribute('aria-label', t(visible ? 'pages.auth.show' : 'pages.auth.hide'));
});

async function render() {
  document.querySelector('[data-features]').innerHTML = tv('pages.auth.features', [])
    .map((f) => `<li><span class="auth__check" aria-hidden="true"></span>${esc(f)}</li>`).join('');
}

bootPage({ render });