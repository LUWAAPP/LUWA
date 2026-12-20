// ==========================================================================
// LUWA · Calculadora de carbono
// Factores en content/emission-factors.json, cálculo en carbon.model.js.
// El resultado se actualiza mientras se escribe.
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv, getLanguage } from '../../core/i18n.js';
import { getEmissionFactors } from '../../services/content.service.js';
import { computeInventory } from './carbon.model.js';

const form = document.getElementById('carbon-calculator');
const LOCALES = { es: 'es-ES', en: 'en-GB', nl: 'nl-NL' };
const CIRC = 2 * Math.PI * 48;
let factors = [];
const values = {};

const fmt = (n, d) => n.toLocaleString(LOCALES[getLanguage()] || 'es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function renderForm() {
  const scopes = tv('pages.carbon.scopes', []);
  form.querySelector('[data-scopes]').innerHTML = scopes.map((sc) => `
    <fieldset class="scope scope--${esc(sc.id)}">
      <legend><span class="scope__dot" aria-hidden="true"></span>${esc(sc.t)}</legend>
      <p class="scope__desc">${esc(sc.d)}</p>
      ${factors.filter((f) => f.scope === sc.id).map((f) => `
        <div class="field">
          <label for="c_${esc(f.id)}">${esc(f.label)}</label>
          <div class="unit-input">
            <input type="number" min="0" step="any" inputmode="decimal" id="c_${esc(f.id)}" data-factor="${esc(f.id)}"
              placeholder="${esc(fmt(f.placeholder, 0))}" value="${values[f.id] ?? ''}">
            <span class="unit-input__u">${esc(f.unit)}</span>
          </div>
          <small class="field__help">${esc(t('pages.carbon.factor', { f: fmt(f.factor, f.factor < 1 ? 3 : 2), u: f.unitOne }))}</small>
        </div>`).join('')}
    </fieldset>`).join('');
  form.querySelectorAll('[data-factor]').forEach((input) => input.addEventListener('input', () => {
    values[input.dataset.factor] = input.value;
    renderResult();
  }));
}

function renderResult() {
  const { scopes, totalKg, totalTon } = computeInventory(factors, values);
  document.getElementById('res-total').textContent = fmt(totalTon, 3);
  const kg = document.getElementById('res-kg');
  kg.textContent = totalKg > 0 ? t('pages.carbon.resultKg', { kg: fmt(totalKg, 1) }) : t('pages.carbon.empty');

  // Dona: un segmento por alcance
  let offset = 0;
  ['s1', 's2', 's3'].forEach((id) => {
    const share = totalKg ? scopes[id] / totalKg : 0;
    const seg = document.querySelector(`[data-seg="${id}"]`);
    seg.style.strokeDasharray = `${share * CIRC} ${CIRC}`;
    seg.style.strokeDashoffset = `${-offset * CIRC}`;
    offset += share;
  });

  const names = tv('pages.carbon.scopes', []);
  document.querySelector('[data-bars]').innerHTML = ['s1', 's2', 's3'].map((id, i) => {
    const pct = totalKg ? (100 * scopes[id]) / totalKg : 0;
    const name = (names[i] && names[i].t) || id;
    return `
      <li class="bar bar--${id}">
        <div class="bar__label"><span>${esc(name.split('·')[0].trim())}</span><span>${fmt(scopes[id], 1)} kg · ${fmt(pct, 1)}%</span></div>
        <div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div>
      </li>`;
  }).join('');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  renderResult();
  if (matchMedia('(max-width: 1000px)').matches) document.getElementById('panel-resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
form.addEventListener('reset', () => {
  Object.keys(values).forEach((k) => delete values[k]);
  setTimeout(renderResult);
});

async function render(lang) {
  factors = await getEmissionFactors(lang);
  renderForm();
  renderResult();
}

bootPage({ render });