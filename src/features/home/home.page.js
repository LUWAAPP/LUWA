// ==========================================================================
// LUWA · Portada (controlador)
// Conecta: idioma → servicio de contenido → vistas (fondo animado, ejemplos
// y "¿Qué necesitas?"). No contiene textos ni datos: viven en i18n/ y content/.
// ==========================================================================
import { detectLanguage, setLanguage, onLanguageChange, getLanguage, t } from '../../core/i18n.js';
import { initReveal } from '../../core/reveal.js';
import { getServices, getGases, getShowcase } from '../../services/content.service.js';
import '../../components/luwa-header.js';
import '../../components/luwa-footer.js';
import { OrbitGlobe } from './orbit-globe.js';
import { ServiceRouter } from './service-router.js';
import { Showcase } from './showcase.js';

const $ = (sel) => document.querySelector(sel);

const state = { gasId: 'no2', gases: [] };

const router = new ServiceRouter($('[data-router]'));
const showcase = new Showcase($('[data-showcase]'));

const fmt = (v, pos, neg, w) => `${Math.abs(v).toFixed(1).padStart(w, '0')}°${v >= 0 ? pos : neg}`;

// En pantallas angostas el planeta se centra en el hueco .hero__spot
function globeLayout() {
  const spot = $('.hero__spot');
  if (!spot || !spot.offsetHeight) return null;
  const r = spot.getBoundingClientRect();
  const c = $('#globe').getBoundingClientRect();
  return { cx: r.left - c.left + r.width / 2, cy: r.top - c.top + r.height / 2, R: Math.min(r.width, r.height) * 0.4 };
}

const globe = new OrbitGlobe($('#globe'), {
  layout: globeLayout,
  onTelemetry: ({ lat, lon }) => {
    $('#tele').textContent = `S5P · ${fmt(lat, 'N', 'S', 4)} ${fmt(lon, 'E', 'W', 5)}`;
  },
  onDetect: (h, gas) => {
    const el = $('#detect');
    el.textContent = `${h.place} · ${gas.label}`;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  },
});

function renderGasChips() {
  const wrap = $('#gas-chips');
  wrap.innerHTML = state.gases.map((g) => `
    <button type="button" role="radio" class="hc__chip" data-gas="${g.id}" aria-checked="${g.id === state.gasId}">${g.label}</button>`).join('');
  wrap.querySelectorAll('[data-gas]').forEach((b) => b.addEventListener('click', () => selectGas(b.dataset.gas)));
}

function showGasText(gas) {
  $('#gas-name').textContent = gas.name;
  $('#gas-sources').textContent = gas.sources;
}

function selectGas(id) {
  state.gasId = id;
  const gas = state.gases.find((g) => g.id === id) || state.gases[0];
  document.querySelectorAll('#gas-chips [data-gas]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.gas === gas.id)));
  showGasText(gas);
  $('#detect').textContent = t('home.globe.waiting');
  globe.setGas(gas);
}

async function loadContent(lang) {
  const [services, gases, examples] = await Promise.all([getServices(lang), getGases(lang), getShowcase(lang)]);
  state.gases = gases;
  renderGasChips();
  const gas = gases.find((g) => g.id === state.gasId) || gases[0];
  showGasText(gas);
  if (!globe.gas) selectGas(gas.id); else globe.gas = gas;
  showcase.setExamples(examples);
  router.setServices(services.filter((x) => x.featured !== false));
  openFromHash(false);
}

function openFromHash(scroll = true) {
  const m = location.hash.match(/^#servicio-(.+)$/);
  if (!m) return;
  router.selectById(m[1]);
  if (scroll) $('#necesidades').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

window.addEventListener('hashchange', () => openFromHash(true));

(async function init() {
  await setLanguage(detectLanguage());
  await loadContent(getLanguage());
  onLanguageChange((lang) => loadContent(lang));
  document.documentElement.classList.remove('is-loading');
  initReveal();
  globe.relayout();
  if (document.fonts) document.fonts.ready.then(() => globe.relayout());
  globe.start();
  if (location.hash.startsWith('#servicio-')) setTimeout(() => openFromHash(true), 300);
})();