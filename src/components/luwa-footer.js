// ==========================================================================
// <luwa-footer></luwa-footer> — pie de página compartido y compacto.
// ==========================================================================
import { t, ready, getLanguage, onLanguageChange } from '../core/i18n.js';
import { getTools } from '../services/content.service.js';
import { LOGO_SRC } from './luwa-header.js';

class LuwaFooter extends HTMLElement {
  connectedCallback() {
    onLanguageChange(() => this.render());
    ready.then(() => { if (!this.rendered) this.render(); });
  }

  async render() {
    this.rendered = true;
    const tools = await getTools(getLanguage() || 'es');
    const explore = [
      ['about', 'about.html'], ['services', 'consultancy-services.html'], ['data', 'data-methods.html'],
      ['sensors', 'sensing.html'], ['contact', 'contact.html'],
    ].map(([k, href]) => `<a href="${href}">${t('nav.' + k)}</a>`).join('');
    const toolLinks = tools.map((x) => `<a href="${x.href}"${x.external ? ' target="_blank" rel="noopener"' : ''}>${x.title}${x.external ? ' ↗' : ''}</a>`).join('');

    this.innerHTML = `
      <footer class="lf">
        <div class="wrap lf__in">
          <div class="lf__brand">
            <img class="lf__logo" src="${LOGO_SRC}" alt="LUWA" width="52" height="52" loading="lazy">
            <div>
              <div class="lf__word">LUWA</div>
              <div class="lf__tag">${t('footer.tagline')}</div>
            </div>
          </div>
          <nav class="lf__col" aria-label="${t('footer.explore')}"><span class="lf__h">${t('footer.explore')}</span>${explore}</nav>
          <nav class="lf__col" aria-label="${t('footer.tools')}"><span class="lf__h">${t('footer.tools')}</span>${toolLinks}</nav>
        </div>
        <div class="wrap lf__base"><span>${t('footer.rights')}</span><span>${t('footer.made')}</span></div>
      </footer>`;
  }
}

customElements.define('luwa-footer', LuwaFooter);