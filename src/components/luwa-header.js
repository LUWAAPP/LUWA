// ==========================================================================
// <luwa-header active="home"></luwa-header>
// Barra superior compartida. Se pinta en el DOM normal (sin Shadow DOM) para
// que use los estilos de src/styles/header.css. Valores de active:
// home | about | services | data | sensors | contact
// El logo es el archivo oficial (LOGO.png), sin modificar.
// ==========================================================================
import { t, ready, getLanguage, setLanguage, onLanguageChange, LANGUAGES } from '../core/i18n.js';
import { getServices, getTools } from '../services/content.service.js';
import { watchMissingImages } from '../core/media.js';

export const LOGO_SRC = 'assets/imagenes/imagenes_generales/LOGO.png';

const LINKS = [
  { key: 'home', href: 'index.html' },
  { key: 'about', href: 'about.html' },
  { key: 'services', href: 'consultancy-services.html', mega: true },
  { key: 'data', href: 'data-methods.html' },
  { key: 'sensors', href: 'sensing.html' },
  { key: 'contact', href: 'contact.html' },
];

const chevron = '<svg class="lh__chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const cloudIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M17.5 19H8a5 5 0 1 1 1-9.9A6 6 0 0 1 20.5 11 4 4 0 0 1 17.5 19z"/></svg>';
const arrow = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

class LuwaHeader extends HTMLElement {
  connectedCallback() {
    this.active = this.getAttribute('active') || '';
    onLanguageChange(() => this.render());
    ready.then(() => { if (!this.rendered) this.render(); });
    this.onScroll = () => this.classList.toggle('is-scrolled', window.scrollY > 16);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    this.onScroll();
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.closeMega(); this.closeDrawer(); } });
    document.addEventListener('click', (e) => { if (!this.contains(e.target)) this.closeMega(); });
  }

  async render() {
    this.rendered = true;
    const lang = getLanguage() || 'es';
    const [allServices, tools] = await Promise.all([getServices(lang), getTools(lang)]);
    const services = allServices.filter((x) => x.featured !== false);

    const navItems = LINKS.map((l) => {
      const current = l.key === this.active ? ' aria-current="page"' : '';
      if (l.mega) {
        // El texto lleva a la página de servicios; la flecha (o pasar el mouse) abre el menú
        return `<span class="lh__mega-wrap">
          <a class="lh__link lh__link--mega" data-nav="${l.key}" href="${l.href}"${current}>${t('nav.' + l.key)}</a>
          <button type="button" class="lh__mega-btn" aria-expanded="false" aria-controls="lh-mega" aria-label="${t('nav.servicesOpen')}">${chevron}</button>
        </span>`;
      }
      return `<a class="lh__link" data-nav="${l.key}" href="${l.href}"${current}>${t('nav.' + l.key)}</a>`;
    }).join('');

    const megaServices = services.map((s, i) => `
      <a class="lh__svc" href="index.html#servicio-${s.id}" data-service="${s.id}" style="--i:${i}">
        <span class="lh__svc-img" data-fallback><img src="${s.image}" alt="" loading="lazy" style="object-position:${s.imagePosition || 'center'}"></span>
        <span class="lh__svc-txt">
          <span class="lh__svc-title">${s.title}</span>
          <span class="lh__svc-need">${s.need}</span>
        </span>
        <span class="lh__svc-go">${arrow}</span>
      </a>`).join('');

    const megaTools = tools.map((x) => `
      <a class="lh__tool" href="${x.href}"${x.external ? ' target="_blank" rel="noopener"' : ''}>
        <span class="lh__tool-title">${x.title}${x.external ? ' <span class="lh__ext" aria-hidden="true">↗</span>' : ''}</span>
        <span class="lh__tool-desc">${x.desc}</span>
      </a>`).join('');

    const langs = LANGUAGES.map((c) => `<button type="button" data-lang="${c}" aria-pressed="${c === lang}" lang="${c}">${c.toUpperCase()}</button>`).join('');

    const drawerLinks = LINKS.map((l) =>
      `<a href="${l.href}"${l.key === this.active ? ' aria-current="page"' : ''}>${t('nav.' + l.key)}</a>`).join('');

    this.innerHTML = `
      <a class="skip-link" href="#contenido">${t('nav.skip')}</a>
      <header class="lh">
        <div class="lh__bar">
          <a class="lh__brand" href="index.html" aria-label="LUWA — ${t('nav.home')}">
            <span class="lh__logo"><img src="${LOGO_SRC}" alt="LUWA" width="46" height="46"></span>
            <span class="lh__brand-txt">
              <span class="lh__word">LUWA</span>
              <span class="lh__tag">${t('brand.tagline')}</span>
            </span>
          </a>
          <nav class="lh__nav" aria-label="Principal">
            <span class="lh__indicator" aria-hidden="true"></span>
            ${navItems}
          </nav>
          <div class="lh__actions">
            <div class="lh__lang" role="group" aria-label="${t('nav.language')}">
              <span class="lh__lang-thumb" aria-hidden="true"></span>${langs}
            </div>
            <a class="lh__cloud" href="auth.html">${cloudIcon}<span>${t('nav.cloud')}</span></a>
            <button type="button" class="lh__burger" aria-expanded="false" aria-controls="lh-drawer" aria-label="${t('nav.menu')}"><span></span><span></span><span></span></button>
          </div>
        </div>

        <div class="lh__mega" id="lh-mega" role="region" aria-label="${t('nav.services')}">
          <div class="lh__mega-in">
            <div class="lh__mega-main">
              <div class="lh__mega-head">
                <p class="lh__mega-title">${t('nav.servicesTitle')}</p>
                <a class="lh__mega-all" href="consultancy-services.html">${t('nav.servicesAll')} ${arrow}</a>
              </div>
              <div class="lh__svc-grid">${megaServices}</div>
            </div>
            <div class="lh__mega-side">
              <p class="lh__mega-title">${t('nav.toolsTitle')}</p>
              ${megaTools}
            </div>
          </div>
        </div>
      </header>

      <div class="lh__drawer" id="lh-drawer" hidden>
        <nav class="lh__drawer-nav" aria-label="Móvil">${drawerLinks}</nav>
        <p class="lh__mega-title">${t('nav.servicesTitle')}</p>
        <div class="lh__drawer-svc">${services.map((s) => `<a href="index.html#servicio-${s.id}" data-service="${s.id}"><span>${s.need}</span>${arrow}</a>`).join('')}</div>
        <div class="lh__drawer-foot">
          <div class="lh__lang" role="group" aria-label="${t('nav.language')}"><span class="lh__lang-thumb" aria-hidden="true"></span>${langs}</div>
          <a class="btn" href="auth.html">${cloudIcon}${t('nav.cloud')}</a>
        </div>
      </div>`;

    this.bind();
    watchMissingImages(this);
  }

  /** Si la barra no cabe (idiomas con palabras largas, pantallas medianas), se compacta. */
  fit() {
    const bar = this.querySelector('.lh__bar');
    if (!bar) return;
    this.classList.remove('is-compact', 'is-collapsed');
    if (matchMedia('(max-width: 1120px)').matches) return;
    const overflow = () => bar.scrollWidth > bar.clientWidth + 1;
    if (overflow()) this.classList.add('is-compact');
    if (overflow()) this.classList.add('is-collapsed');
  }

  bind() {
    this.fit();
    if (document.fonts) document.fonts.ready.then(() => this.fit());
    const nav = this.querySelector('.lh__nav');
    const indicator = this.querySelector('.lh__indicator');
    const links = [...nav.querySelectorAll('.lh__link')];
    const home = nav.querySelector('[aria-current="page"]');

    const moveTo = (el) => {
      if (!el || !el.offsetWidth) { indicator.style.opacity = '0'; return; }
      indicator.style.opacity = '1';
      const n = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
      indicator.style.width = `${r.width}px`;
      indicator.style.transform = `translateX(${r.left - n.left}px)`;
    };
    links.forEach((a) => {
      a.addEventListener('mouseenter', () => moveTo(a));
      a.addEventListener('focus', () => moveTo(a));
    });
    nav.addEventListener('mouseleave', () => moveTo(home));
    requestAnimationFrame(() => moveTo(home));
    if (document.fonts) document.fonts.ready.then(() => moveTo(home));
    window.removeEventListener('resize', this.onResize);
    this.onResize = () => { this.fit(); moveTo(home); this.placeLangThumbs(); };
    window.addEventListener('resize', this.onResize);

    // Mega menú
    const megaBtn = this.querySelector('.lh__mega-btn');
    const megaWrap = this.querySelector('.lh__mega-wrap');
    const header = this.querySelector('.lh');
    let hoverTimer;
    const openMega = () => { clearTimeout(hoverTimer); this.classList.add('mega-open'); megaBtn.setAttribute('aria-expanded', 'true'); };
    megaBtn.addEventListener('click', () => (this.classList.contains('mega-open') ? this.closeMega() : openMega()));
    megaWrap.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) { openMega(); moveTo(megaWrap.querySelector('.lh__link')); } });
    header.addEventListener('mouseleave', () => { hoverTimer = setTimeout(() => this.closeMega(), 200); });
    this.querySelector('.lh__mega').addEventListener('mouseenter', () => clearTimeout(hoverTimer));

    // Idioma
    this.placeLangThumbs();
    requestAnimationFrame(() => this.placeLangThumbs());
    if (document.fonts) document.fonts.ready.then(() => this.placeLangThumbs());
    this.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      this.querySelectorAll('[data-lang]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.lang === b.dataset.lang)));
      this.placeLangThumbs();
      try {
        await setLanguage(b.dataset.lang);
      } catch (err) {
        console.error(err);
        alert(`No se pudo cargar el idioma "${b.dataset.lang}". Revisa que exista i18n/${b.dataset.lang}.json`);
      }
    }));

    // Menú móvil
    const burger = this.querySelector('.lh__burger');
    const drawer = this.querySelector('.lh__drawer');
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', t(open ? 'nav.close' : 'nav.menu'));
      drawer.hidden = !open;
      this.classList.toggle('drawer-open', open);
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) this.placeLangThumbs();
    });

    this.querySelectorAll('[data-service]').forEach((a) => a.addEventListener('click', () => { this.closeMega(); this.closeDrawer(); }));
  }

  placeLangThumbs() {
    this.querySelectorAll('.lh__lang').forEach((group) => {
      const thumb = group.querySelector('.lh__lang-thumb');
      const on = group.querySelector('[aria-pressed="true"]');
      if (!on || !on.offsetWidth) return;
      thumb.style.width = `${on.offsetWidth}px`;
      thumb.style.transform = `translateX(${on.offsetLeft - 4}px)`;
    });
  }

  closeMega() {
    this.classList.remove('mega-open');
    this.querySelector('.lh__mega-btn')?.setAttribute('aria-expanded', 'false');
  }

  closeDrawer() {
    const burger = this.querySelector('.lh__burger');
    if (!burger || burger.getAttribute('aria-expanded') !== 'true') return;
    burger.setAttribute('aria-expanded', 'false');
    this.querySelector('.lh__drawer').hidden = true;
    this.classList.remove('drawer-open');
    document.documentElement.style.overflow = '';
  }
}

customElements.define('luwa-header', LuwaHeader);