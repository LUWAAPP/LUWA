// ==========================================================================
// LUWA · Datos y Métodos
// Las tarjetas de métodos vienen de content/methods.json. La tabla técnica
// LOTOS-EUROS sigue en el HTML y la traduce assets/language.js por ahora.
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t } from '../../core/i18n.js';
import { getMethods } from '../../services/content.service.js';

async function render(lang) {
  const methods = await getMethods(lang);
  document.querySelector('[data-methods]').innerHTML = methods.map((m, i) => `
    <article class="method card reveal${m.image ? ' method--media' : ''}" style="transition-delay:${(i % 3) * 80}ms">
      ${m.image ? `<div class="method__img"><img src="${esc(m.image)}" alt="${esc(m.title)}" loading="lazy"></div>` : `<span class="method__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`}
      <div class="method__body">
        <h3>${m.titleHref ? `<a href="${esc(m.titleHref)}" target="_blank" rel="noopener">${esc(m.title)} <span aria-hidden="true">↗</span></a>` : esc(m.title)}</h3>
        <p>${esc(m.desc)}</p>
        <div class="method__links">
          ${m.reference ? `<a class="method__ref" href="${esc(m.reference)}" target="_blank" rel="noopener">${esc(m.referenceLabel)}</a>` : ''}
          ${m.link ? `<a class="text-link" href="${esc(m.link)}">${esc(m.linkLabel)} <span class="arrow" aria-hidden="true">→</span></a>` : ''}
        </div>
      </div>
    </article>`).join('');
  updateTableLabel();
}

// ---- Tabla LOTOS-EUROS: mostrar / ocultar
const panel = document.getElementById('lotosInputsPanel');
const button = document.getElementById('inputsTableButton');

function updateTableLabel() {
  const open = !panel.hidden;
  const label = button.querySelector('[data-table-label]');
  label.dataset.i18n = open ? 'pages.data.hideTable' : 'pages.data.viewTable';
  label.textContent = t(label.dataset.i18n);
  button.setAttribute('aria-expanded', String(open));
}

button.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  updateTableLabel();
  if (!panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

bootPage({ render });