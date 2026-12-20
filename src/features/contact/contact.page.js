// ==========================================================================
// LUWA · Contacto
// Mismo envío que la página anterior: el mensaje va a los dos destinatarios
// de Formspree. Si se llega desde un servicio (contact.html?servicio=…),
// ese servicio queda elegido y se antepone al mensaje.
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { t, tv } from '../../core/i18n.js';
import { getServices } from '../../services/content.service.js';

const ENDPOINTS = ['https://formspree.io/f/manpzvky', 'https://formspree.io/f/mgvnbddl'];

const form = document.getElementById('contactForm');
const select = form.querySelector('[data-service-select]');
const message = form.querySelector('#message');
const params = new URLSearchParams(location.search);
const requested = (params.get('servicio') || '').slice(0, 120);
const detail = (params.get('detalle') || '').slice(0, 400);   // p. ej. el dominio del estimador

async function render(lang) {
  const previous = select.value;
  const services = await getServices(lang);
  const options = services.map((s) => `<option value="${esc(s.title)}">${esc(s.title)}</option>`);
  const known = services.some((s) => s.title === requested);
  if (requested && !known) options.unshift(`<option value="${esc(requested)}">${esc(requested)}</option>`);
  select.innerHTML = `<option value="">${esc(t('pages.contact.servicePlaceholder'))}</option>${options.join('')}
    <option value="other">${esc(t('pages.contact.serviceOther'))}</option>`;
  select.value = previous || requested || '';

  const next = tv('pages.contact.next', []);
  document.querySelector('[data-next]').innerHTML = next.map((txt, i) => `
    <li><span class="contact-next__n">${i + 1}</span><span>${esc(txt)}</span></li>`).join('');
}

function show(state) {
  form.querySelectorAll('[data-status]').forEach((el) => el.classList.toggle('is-visible', el.dataset.status === state));
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  show('sending');
  const data = new FormData(form);
  const results = await Promise.allSettled(ENDPOINTS.map((url) => fetch(url, {
    method: 'POST', body: data, headers: { Accept: 'application/json' },
  }).then((r) => { if (!r.ok) throw new Error(r.status); return r; })));
  button.disabled = false;
  if (results.some((r) => r.status === 'fulfilled')) {
    show('ok');
    form.reset();
    select.value = '';
  } else {
    show('error');
  }
});

if ((requested || detail) && !message.value) {
  message.value = [requested && `[${requested}]`, detail].filter(Boolean).join('\n') + (detail ? '\n\n' : ' ');
}

bootPage({ render });