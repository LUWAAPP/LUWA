// ==========================================================================
// LUWA · Showcase ("Nuestro trabajo en acción")
// Los tres ejemplos que estaban en la portada anterior:
//   1. Inversión de emisiones → comparador deslizable de dos mapas
//   2. GIF satelital          → animación TROPOMI sobre Canarias
//   3. Simulación CTM         → video de SO₂ con LOTOS-EUROS
// El GIF y el video solo se descargan cuando se abre su pestaña.
// ==========================================================================

const ICONS = {
  swipe: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16M8.5 10 6.5 12l2 2M15.5 10l2 2-2 2"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18 9 7l3.5 6 2-3L20 18"/><circle cx="17" cy="6" r="1.6"/><path d="M3 21h18"/></svg>',
  video: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12 4 7.5M12 12v9"/></svg>',
};

export class Showcase {
  constructor(root) {
    this.root = root;
    this.tabs = root.querySelector('[data-showcase-tabs]');
    this.stage = root.querySelector('[data-showcase-stage]');
    this.items = [];
    this.current = 0;
  }

  setExamples(items) {
    this.items = items;
    this.renderTabs();
    this.renderStage();
  }

  renderTabs() {
    this.tabs.innerHTML = this.items.map((x, i) => `
      <button type="button" role="tab" class="sc__tab" id="sc-tab-${x.id}" aria-controls="sc-panel"
        aria-selected="${i === this.current}" tabindex="${i === this.current ? 0 : -1}">
        <span class="sc__tab-icon">${ICONS[x.type]}</span>
        <span class="sc__tab-txt">
          <span class="sc__tab-label">${x.label}</span>
          <span class="sc__tab-sum">${x.summary}</span>
        </span>
      </button>`).join('');
    const tabs = [...this.tabs.querySelectorAll('[role="tab"]')];
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => this.select(i));
      b.addEventListener('keydown', (e) => {
        const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        const n = (i + map[e.key] + tabs.length) % tabs.length;
        this.select(n); tabs[n].focus();
      });
    });
  }

  select(i) {
    if (i === this.current) return;
    this.current = i;
    this.tabs.querySelectorAll('[role="tab"]').forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
    this.renderStage(true);
  }

  renderStage(animate = false) {
    const x = this.items[this.current];
    if (!x) return;
    const old = this.stage.querySelector('video');
    if (old) old.pause();

    this.stage.setAttribute('aria-labelledby', `sc-tab-${x.id}`);
    let html = '';
    if (x.type === 'swipe') {
      html = `
        <div class="sc__swipe" style="--split:50%">
          <img src="${x.media.under}" alt="${x.underAlt}" draggable="false">
          <img class="sc__swipe-over" src="${x.media.over}" alt="${x.overAlt}" draggable="false">
          <span class="sc__swipe-line" aria-hidden="true"><span class="sc__swipe-knob">
            <svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M15 7l5 5-5 5"/></svg></span></span>
          <input type="range" min="0" max="100" step="1" value="50" aria-label="${x.sliderLabel}">
        </div>
        <div class="sc__labels">
          <span><strong>${x.overTitle}</strong> <small>${x.overUnit}</small></span>
          <span><strong>${x.underTitle}</strong> <small>${x.underUnit}</small></span>
        </div>
        <div class="sc__caption">
          <p class="sc__note">${x.note}</p>
          <div class="sc__links">
            <a class="sc__link sc__link--main" href="${x.links.imi}" target="_blank" rel="noopener">${x.imiLabel} ↗</a>
            <a class="sc__link" href="${x.links.over}" target="_blank" rel="noopener">${x.overLink}</a>
            <a class="sc__link" href="${x.links.under}" target="_blank" rel="noopener">${x.underLink}</a>
          </div>
        </div>`;
    } else if (x.type === 'image') {
      html = `
        <div class="sc__media"><img src="${x.media.src}" alt="${x.alt}"></div>
        <div class="sc__caption">
          <p class="sc__title">${x.title}</p>
          <p class="sc__note">${x.text}</p>
          <div class="sc__links"><a class="sc__link sc__link--main" href="${x.links.satelliteNl}" target="_blank" rel="noopener">${x.linkLabel} ↗</a></div>
        </div>`;
    } else {
      html = `
        <div class="sc__media sc__media--video">
          <video src="${x.media.src}" controls muted loop playsinline preload="metadata">${x.fallback}</video>
        </div>
        <div class="sc__caption">
          <p class="sc__title">${x.title}</p>
          <details class="sc__ctm">
            <summary>CTM</summary>
            <p><strong>${x.ctmName}</strong> · ${x.ctmDesc}</p>
          </details>
        </div>`;
    }
    this.stage.innerHTML = `<div class="sc__panel${animate ? ' is-entering' : ''}">${html}</div>`;

    if (x.type === 'swipe') this.bindSwipe();
    if (x.type === 'video') {
      const v = this.stage.querySelector('video');
      v.play().catch(() => { /* el usuario puede darle play */ });
    }
  }

  bindSwipe() {
    const box = this.stage.querySelector('.sc__swipe');
    const input = box.querySelector('input');
    const set = (v) => { box.style.setProperty('--split', `${v}%`); };
    input.addEventListener('input', () => { box.classList.add('is-touched'); set(input.value); });

    // Pequeña demostración la primera vez que el comparador entra en pantalla
    if (this.hinted || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      this.hinted = true;
      const frames = [50, 28, 72, 50];
      let k = 0;
      const step = () => {
        if (box.classList.contains('is-touched') || k >= frames.length) return;
        box.classList.add('is-hinting');
        set(frames[k]); input.value = frames[k]; k += 1;
        setTimeout(step, 700);
      };
      setTimeout(step, 500);
      setTimeout(() => box.classList.remove('is-hinting'), 3400);
    }, { threshold: 0.6 });
    io.observe(box);
  }
}