// ==========================================================================
// LUWA · Nosotros
// ==========================================================================
import { bootPage, esc } from '../../core/page.js';
import { tv } from '../../core/i18n.js';
import { getTeam } from '../../services/content.service.js';
import { watchMissingImages } from '../../core/media.js';
import { ICONS } from '../../components/icons.js';

const PILLAR_ICONS = [ICONS.satellite, ICONS.sensor, ICONS.cloud];

async function render(lang) {
  const team = await getTeam(lang);

  const pillars = tv('pages.about.pillars', []);
  document.querySelector('[data-pillars]').innerHTML = (Array.isArray(pillars) ? pillars : []).map((p, i) => `
    <article class="card card--pad card-lift about-pillar reveal" style="transition-delay:${i * 80}ms">
      <span class="about-pillar__icon" aria-hidden="true">${PILLAR_ICONS[i] || ''}</span>
      <h3>${esc(p.t)}</h3>
      <p>${esc(p.d)}</p>
    </article>`).join('');

  const grid = document.querySelector('[data-team]');
  grid.innerHTML = team.map((m, i) => `
    <article class="member reveal" style="transition-delay:${(i % 3) * 80}ms">
      <div class="member__photo" data-fallback>
        <img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" style="object-position:${esc(m.photoPosition || 'center')}">
      </div>
      <h3 class="member__name">${esc(m.name)}</h3>
      <p class="member__bio">${esc(m.bio)}</p>
    </article>`).join('');
  watchMissingImages(grid);
}

bootPage({ render });