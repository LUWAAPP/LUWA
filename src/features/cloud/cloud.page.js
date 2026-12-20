// ==========================================================================
// LUWA · Panel de LUWA Cloud
// Sin sesión → vuelve a auth.html (el <head> ya lo revisa antes de pintar).
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv } from '../../core/i18n.js';
import { getToken, logout } from '../../services/auth.service.js';
import { ICONS } from '../../components/icons.js';

const token = getToken();
if (!token) window.location.replace('auth.html');

const ACTIONS = {
  domain: { href: 'map.html', icon: ICONS.satellite },
  estimate: { href: 'leaflet_hpc_estimate.html', icon: ICONS.cloud },
  sensors: { href: 'https://influx.iot.unloquer.org/orgs/ad5f9f0649c20615/data-explorer?fluxScriptEditor', icon: ICONS.sensor, external: true },
  live: { href: 'sensing.html', icon: ICONS.sensor },
};

const tokenEl = document.querySelector('[data-token]');
const showBtn = document.querySelector('[data-show-token]');
const copyBtn = document.querySelector('[data-copy-token]');
let visible = false;

const mask = (s) => (s ? `${s.slice(0, 6)}••••••••${s.slice(-4)}` : '—');
function paintToken() {
  tokenEl.textContent = visible ? token : mask(token);
  showBtn.textContent = t(visible ? 'pages.cloud.hideToken' : 'pages.cloud.showToken');
}

showBtn.addEventListener('click', () => { visible = !visible; paintToken(); });
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(token || '');
    copyBtn.textContent = t('pages.cloud.copied');
    setTimeout(() => { copyBtn.textContent = t('pages.cloud.copy'); }, 1600);
  } catch (_) { /* portapapeles no disponible */ }
});
document.querySelector('[data-logout]').addEventListener('click', () => {
  logout();
  window.location.href = 'auth.html';
});

async function render() {
  document.querySelector('[data-actions]').innerHTML = tv('pages.cloud.cards', []).map((c, i) => {
    const a = ACTIONS[c.id] || {};
    return `
      <a class="card card--pad card-lift cloud-action reveal" href="${esc(a.href)}"${a.external ? ' target="_blank" rel="noopener noreferrer"' : ''} style="transition-delay:${i * 70}ms">
        <span class="cloud-action__icon" aria-hidden="true">${a.icon || ''}</span>
        <h3>${esc(c.t)}${a.external ? ' <span aria-hidden="true">↗</span>' : ''}</h3>
        <p>${esc(c.d)}</p>
        <span class="cloud-action__go" aria-hidden="true">→</span>
      </a>`;
  }).join('');
  paintToken();
}

bootPage({ render });