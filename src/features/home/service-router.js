// ==========================================================================
// LUWA · ServiceRouter
// "¿Qué necesitas?": el cliente elige su problema y el panel le dice qué
// servicio aplica, qué recibe y cómo solicitarlo. Todo en el mismo lugar.
// ==========================================================================
import { t } from '../../core/i18n.js';
import { CONTACT_PAGE } from '../../services/config.js';
import { watchMissingImages } from '../../core/media.js';

const arrow = '<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class ServiceRouter {
  constructor(root) {
    this.root = root;
    this.list = root.querySelector('[data-router-list]');
    this.panel = root.querySelector('[data-router-panel]');
    this.services = [];
    this.index = 0;
  }

  setServices(services) {
    this.services = services;
    this.renderList();
    this.renderPanel(false);
  }

  selectById(id, { focus = false } = {}) {
    const i = this.services.findIndex((s) => s.id === id);
    if (i >= 0) this.select(i, { focus });
  }

  select(i, { focus = false } = {}) {
    if (i === this.index && this.panel.childElementCount) return;
    this.index = i;
    this.list.querySelectorAll('[role="tab"]').forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
      if (k === i && focus) b.focus();
    });
    this.renderPanel(true);
  }

  renderList() {
    this.list.innerHTML = this.services.map((s, i) => `
      <button type="button" role="tab" id="tab-${s.id}" aria-controls="router-panel"
        aria-selected="${i === this.index}" tabindex="${i === this.index ? 0 : -1}" class="router__item">
        <span class="router__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <span class="router__txt">
          <span class="router__need">${s.need}</span>
          <span class="router__svc">${s.title}</span>
        </span>
        <span class="router__go" aria-hidden="true">${arrow}</span>
      </button>`).join('');

    const tabs = [...this.list.querySelectorAll('[role="tab"]')];
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => {
        this.select(i);
        history.replaceState(null, '', `#servicio-${this.services[i].id}`);
        if (matchMedia('(max-width: 1080px)').matches) this.panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      b.addEventListener('keydown', (e) => {
        const n = tabs.length;
        const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (e.key in map) { e.preventDefault(); this.select((i + map[e.key] + n) % n, { focus: true }); }
        if (e.key === 'Home') { e.preventDefault(); this.select(0, { focus: true }); }
        if (e.key === 'End') { e.preventDefault(); this.select(n - 1, { focus: true }); }
      });
    });
  }

  renderPanel(animate) {
    const s = this.services[this.index];
    if (!s) return;
    const n = String(this.index + 1).padStart(2, '0');
    const total = String(this.services.length).padStart(2, '0');
    const primaryHref = s.primary.href === CONTACT_PAGE
      ? `${CONTACT_PAGE}?servicio=${encodeURIComponent(s.title)}`
      : s.primary.href;

    const steps = s.steps.map((txt, k) => `
      <li class="router__step" style="--d:${k * 90}ms">
        <span class="router__step-n" aria-hidden="true">${k + 1}</span>
        <span class="router__step-t"><span class="sr-only">${t('home.router.step')} ${k + 1}: </span>${txt}</span>
      </li>`).join('');

    this.panel.setAttribute('aria-labelledby', `tab-${s.id}`);
    this.panel.innerHTML = `
      <article class="router__card${animate ? ' is-entering' : ''}">
        <div class="router__hero" data-fallback>
          <img src="${s.image}" alt="" style="object-position:${s.imagePosition || 'center'}">
          <span class="router__chip">${t('home.router.service')} ${n}/${total} · ${s.kicker}</span>
          <h3 class="router__title">${s.title}</h3>
        </div>
        <div class="router__content">
          <p class="router__desc">${s.body}</p>
          <dl class="router__facts">
            <div><dt>${t('home.router.ideal')}</dt><dd>${s.who}</dd></div>
            <div><dt>${t('home.router.get')}</dt><dd>${s.get}</dd></div>
          </dl>
          <p class="router__how">${t('home.router.how')}</p>
          <ol class="router__steps">${steps}</ol>
          <div class="router__ctas">
            <a class="btn" href="${primaryHref}">${s.primaryLabel} <span class="arrow" aria-hidden="true">→</span></a>
            <a class="btn btn--outline" href="${s.secondary.href}">${s.secondaryLabel}</a>
          </div>
        </div>
      </article>`;
    watchMissingImages(this.panel);
  }
}