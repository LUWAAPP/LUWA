// ==========================================================================
// LUWA · Servicios (consultancy-services.html)
// Catálogo completo desde content/services.json (la portada muestra solo los
// marcados como featured). Cada tarjeta lleva al formulario con el servicio
// ya elegido.
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv } from '../../core/i18n.js';
import { getServices } from '../../services/content.service.js';
import { CONTACT_PAGE } from '../../services/config.js';
import { watchMissingImages } from '../../core/media.js';

const contactHref = (s) => (s.primary.href === CONTACT_PAGE
  ? `${CONTACT_PAGE}?servicio=${encodeURIComponent(s.title)}` : s.primary.href);

async function render(lang) {
  const services = await getServices(lang);
  const grid = document.querySelector('[data-catalog]');
  grid.innerHTML = services.map((s, i) => `
    <article class="svc card reveal" id="servicio-${esc(s.id)}" style="transition-delay:${(i % 2) * 80}ms">
      <div class="svc__img" data-fallback>
        ${s.image ? `<img src="${esc(s.image)}" alt="" loading="lazy" style="object-position:${esc(s.imagePosition || 'center')}">` : ''}
        <span class="svc__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      </div>
      <div class="svc__body">
        <span class="tag">${esc(s.kicker)}</span>
        <h3 class="svc__title">${esc(s.title)}</h3>
        <p class="svc__need">${esc(s.need)}</p>
        <p class="svc__desc">${esc(s.body)}</p>
        <dl class="svc__facts">
          <div><dt>${esc(t('pages.common.ideal'))}</dt><dd>${esc(s.who)}</dd></div>
          <div><dt>${esc(t('pages.common.get'))}</dt><dd>${esc(s.get)}</dd></div>
        </dl>
        <div class="svc__actions">
          <a class="btn svc__btn" href="${esc(contactHref(s))}">${esc(s.primaryLabel)} <span class="arrow" aria-hidden="true">→</span></a>
          <a class="text-link" href="${esc(s.secondary.href)}">${esc(s.secondaryLabel)} <span class="arrow" aria-hidden="true">→</span></a>
        </div>
      </div>
    </article>`).join('');
  // Las tarjetas sin imagen muestran el fondo de marca
  grid.querySelectorAll('.svc__img').forEach((el) => { if (!el.querySelector('img')) el.classList.add('is-missing'); });
  watchMissingImages(grid);

  const steps = tv('pages.services.steps', []);
  document.querySelector('[data-steps]').innerHTML = steps.map((st, i) => `
    <li><span class="steps__n">${i + 1}</span><h3>${esc(st.t)}</h3><p>${esc(st.d)}</p></li>`).join('');

  // Llegada desde el menú: consultancy-services.html#servicio-emisiones
  const target = location.hash && document.querySelector(location.hash);
  if (target && target.classList.contains('svc')) {
    target.classList.add('is-target');
    requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  }
}

bootPage({ render });