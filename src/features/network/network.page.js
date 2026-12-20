// ==========================================================================
// LUWA · Red y recursos
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { getNetwork } from '../../services/content.service.js';
import { ICONS } from '../../components/icons.js';

async function render(lang) {
  const { contacts, resources } = await getNetwork(lang);

  document.querySelector('[data-contacts]').innerHTML = contacts.map((c) => `
    <article class="card net-contact reveal">
      <div class="net-contact__media">
        <img class="net-contact__portrait" src="${esc(c.portrait)}" alt="${esc(c.person)}" width="140" height="140" loading="lazy">
        <img class="net-contact__logo" src="${esc(c.logo)}" alt="${esc(c.logoAlt)}" loading="lazy">
      </div>
      <div class="net-contact__body">
        <h3>${esc(c.title)}</h3>
        <p class="net-contact__who">${esc(c.contact)}</p>
        <p>${esc(c.bio)}</p>
        <a class="btn btn--outline" href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${esc(c.linkLabel)} ${ICONS.external}</a>
      </div>
    </article>`).join('');

  document.querySelector('[data-resources]').innerHTML = resources.map((r, i) => `
    <article class="card card--pad card-lift net-res reveal" style="transition-delay:${i * 80}ms">
      <div class="net-res__logo">${r.logo ? `<img src="${esc(r.logo)}" alt="" loading="lazy">` : `<span>${esc(r.title.split(' ')[0])}</span>`}</div>
      <h3>${esc(r.title)}</h3>
      <p>${esc(r.desc)}</p>
      <a class="text-link" href="${esc(r.href)}" target="_blank" rel="noopener noreferrer">${esc(r.linkLabel)} <span class="arrow" aria-hidden="true">↗</span></a>
    </article>`).join('');
}

bootPage({ render });