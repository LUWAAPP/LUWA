// ==========================================================================
// LUWA · Estimador de simulación (leaflet_hpc_estimate.html)
// Mapa + dibujo del dominio (Leaflet y Leaflet.draw, cargados en el <head>)
// y cálculo en hpc.model.js (mismo método que la página anterior).
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv, getLanguage } from '../../core/i18n.js';
import { estimate, validate } from './hpc.model.js';
import { getServices } from '../../services/content.service.js';

const L = window.L;
const $ = (id) => document.getElementById(id);
const LOCALES = { es: 'es-ES', en: 'en-GB', nl: 'nl-NL' };
const fmt = (n, d = 0) => n.toLocaleString(LOCALES[getLanguage()] || 'es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const RECT_STYLE = { color: '#1559a0', weight: 2.5, fillColor: '#3fd4ff', fillOpacity: 0.18 };

// ---------------------------------------------------------------- mapa
const map = L.map('map', { zoomControl: false }).setView([23.5, -102.5], 6);
L.control.zoom({ position: 'topright' }).addTo(map);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors',
}).addTo(map);

const drawnItems = new L.FeatureGroup();
map.addLayer(drawnItems);
map.addControl(new L.Control.Draw({
  position: 'topright',
  edit: { featureGroup: drawnItems, edit: true, remove: true },
  draw: { marker: false, polyline: false, circle: false, circlemarker: false, polygon: false, rectangle: { shapeOptions: RECT_STYLE } },
}));

let activeRectangle = null;
map.on(L.Draw.Event.CREATED, (e) => {
  if (activeRectangle) drawnItems.removeLayer(activeRectangle);
  activeRectangle = e.layer;
  drawnItems.addLayer(activeRectangle);
  rectToInputs(); calculate();
});
map.on(L.Draw.Event.EDITED, (e) => { e.layers.eachLayer((layer) => { activeRectangle = layer; }); rectToInputs(); calculate(); });
map.on(L.Draw.Event.DELETED, (e) => { e.layers.eachLayer((layer) => { if (layer === activeRectangle) activeRectangle = null; }); });

// ---------------------------------------------------------------- formulario
const errorEl = document.querySelector('[data-error]');
function showError(key) {
  errorEl.textContent = key ? t(`pages.estimator.${key}`) : '';
  errorEl.classList.toggle('is-visible', Boolean(key));
}

function readInputs() {
  const n = (id) => parseFloat($(id).value);
  return {
    north: n('input-north'), south: n('input-south'), west: n('input-west'), east: n('input-east'),
    res: n('input-res'), days: n('input-days'), cores: n('input-cores'),
  };
}

function rectToInputs() {
  if (!activeRectangle) { showError('errNoRect'); return false; }
  const b = activeRectangle.getBounds();
  $('input-north').value = b.getNorth().toFixed(5);
  $('input-south').value = b.getSouth().toFixed(5);
  $('input-west').value = b.getWest().toFixed(5);
  $('input-east').value = b.getEast().toFixed(5);
  showError(null);
  return true;
}

function inputsToRect({ fit = true } = {}) {
  const p = readInputs();
  const err = validate(p, { needSim: false });
  if (err) { showError(err); return false; }
  if (activeRectangle) drawnItems.removeLayer(activeRectangle);
  const bounds = [[p.south, p.west], [p.north, p.east]];
  activeRectangle = L.rectangle(bounds, RECT_STYLE);
  drawnItems.addLayer(activeRectangle);
  if (fit) map.fitBounds(bounds, { padding: [40, 40] });
  showError(null);
  return true;
}

let lastResult = null;
function calculate() {
  const p = readInputs();
  const err = validate(p);
  if (err) { showError(err); return; }
  showError(null);
  lastResult = { p, r: estimate(p) };
  renderResult();
}

function renderResult() {
  if (!lastResult) return;
  const { p, r } = lastResult;
  document.querySelector('[data-result]').innerHTML = `
    <div class="est__big">
      <div><span>${esc(t('pages.estimator.wall'))}</span><strong>${r.wall.hours} h ${String(r.wall.minutes).padStart(2, '0')} min</strong><small>${esc(t('pages.estimator.wallOn', { n: fmt(p.cores) }))}</small></div>
      <div><span>${esc(t('pages.estimator.cpuTotal'))}</span><strong>${fmt(r.cpuTotal, 2)}</strong><small>${esc(t('pages.estimator.hours'))} · ${fmt(p.days)} d</small></div>
    </div>
    <dl class="est__facts">
      <div><dt>${esc(t('pages.estimator.grid'))}</dt><dd>${fmt(r.nLat)} × ${fmt(r.nLon)} = ${fmt(r.cells)} ${esc(t('pages.estimator.cells'))}</dd></div>
      <div><dt>${esc(t('pages.estimator.cpuDay'))}</dt><dd>${fmt(r.cpuDay, 2)} ${esc(t('pages.estimator.hours'))}</dd></div>
      <div><dt>${esc(t('pages.estimator.cellSize'))}</dt><dd>≈ ${fmt(r.cellKm.lat, 2)} × ${fmt(r.cellKm.lon, 2)} km</dd></div>
      <div><dt>${esc(t('pages.estimator.area'))}</dt><dd>≈ ${fmt(r.areaKm2)} km²</dd></div>
    </dl>`;
  updateRequestLink();
}

// "Solicitar esta simulación" lleva el dominio al formulario de contacto
let cloudServiceTitle = '';
function updateRequestLink() {
  const a = document.querySelector('[data-request]');
  if (!a || !lastResult) return;
  const { p, r } = lastResult;
  const detail = `N ${p.north} · S ${p.south} · W ${p.west} · E ${p.east} · ${p.res}° · ${p.days} d · ${fmt(r.cells)} ${t('pages.estimator.cells')} · ${fmt(r.cpuTotal, 2)} CPU-h`;
  a.href = `contact.html?servicio=${encodeURIComponent(cloudServiceTitle)}&detalle=${encodeURIComponent(detail)}`;
}

$('btn-rect-to-inputs').addEventListener('click', () => { if (rectToInputs()) calculate(); });
$('btn-inputs-to-rect').addEventListener('click', () => { if (inputsToRect()) calculate(); });
$('est-form').addEventListener('submit', (e) => { e.preventDefault(); calculate(); });
['input-res', 'input-days', 'input-cores'].forEach((id) => $(id).addEventListener('input', calculate));

// Dominio inicial dibujado y calculado, para que el panel nunca esté vacío
inputsToRect({ fit: false });
calculate();

async function render(lang) {
  const services = await getServices(lang);
  cloudServiceTitle = (services.find((s) => s.id === 'nube') || {}).title || 'LUWA Cloud';
  document.querySelector('[data-steps]').innerHTML = tv('pages.estimator.steps', []).map((s, i) => `
    <li><span class="steps__n">${i + 1}</span><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></li>`).join('');
  renderResult();
  map.invalidateSize();
}

bootPage({ render });