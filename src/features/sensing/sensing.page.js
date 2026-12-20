// ==========================================================================
// LUWA · Red de Sensores
// Galería de hardware y primeros clientes desde content/sensing.json.
// El mapa en vivo lo maneja sensor-network.js (script clásico).
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { getSensing } from '../../services/content.service.js';

const box = document.querySelector('[data-lightbox]');

function openLightbox(src, caption) {
  box.querySelector('img').src = src;
  box.querySelector('img').alt = caption;
  box.querySelector('.lightbox__cap').textContent = caption;
  if (typeof box.showModal === 'function') box.showModal(); else window.open(src, '_blank');
}
box.querySelector('[data-lightbox-close]').addEventListener('click', () => box.close());
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

async function render(lang) {
  const { gallery, adopters } = await getSensing(lang);

  const grid = document.querySelector('[data-gallery]');
  grid.innerHTML = gallery.map((g, i) => `
    <figure class="hw reveal" style="transition-delay:${(i % 4) * 60}ms">
      <a class="hw__img" href="${esc(g.image)}" data-caption="${esc(g.caption)}">
        <img src="${esc(g.image)}" alt="${esc(g.alt)}" loading="lazy">
        <span class="hw__zoom" aria-hidden="true">+</span>
      </a>
      <figcaption><strong>${esc(g.caption)}</strong><span>${esc(g.text)}</span></figcaption>
    </figure>`).join('');
  grid.querySelectorAll('.hw__img').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    openLightbox(a.getAttribute('href'), a.dataset.caption);
  }));

  document.querySelector('[data-adopters]').innerHTML = adopters.map((a) => `
    <article class="adopter reveal">
      <a class="adopter__logo" href="${esc(a.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(a.linkLabel)}">
        <img src="${esc(a.logo)}" alt="${esc(a.name)}" loading="lazy" decoding="async">
      </a>
      <div>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.text)}</p>
      </div>
    </article>`).join('');
}

bootPage({ render });