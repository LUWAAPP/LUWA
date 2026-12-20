// ==========================================================================
// LUWA · page
// Arranque común de todas las páginas internas:
//   import { bootPage } from './src/core/page.js';
//   bootPage({ render: async (lang) => { … pinta el contenido … } });
// Carga el idioma, el menú y el pie, la animación de aparición y, si la
// página aún usa assets/language.js (contenido técnico sin migrar), lo
// mantiene sincronizado con el selector de idioma nuevo.
// ==========================================================================
import { detectLanguage, setLanguage, onLanguageChange, getLanguage } from './i18n.js';
import { initReveal } from './reveal.js';
import '../components/luwa-header.js';
import '../components/luwa-footer.js';

/** Puente temporal con assets/language.js (se elimina cuando todas las páginas estén migradas). */
function syncLegacy(lang) {
  // Siempre se llama: language.js lee el idioma de localStorage, que el selector
  // nuevo ya actualizó, así que comparar no sirve para saber si debe traducir.
  const legacy = window.LUWA_i18n;
  if (legacy) legacy.setLanguage(lang);
}

export async function bootPage({ render } = {}) {
  try {
    await setLanguage(detectLanguage());
    if (render) await render(getLanguage());
  } catch (err) {
    // Nunca dejar la página invisible: se muestra lo que haya y se avisa en consola
    console.error('[LUWA] Error al cargar la página:', err);
  } finally {
    document.documentElement.classList.remove('is-loading');
    initReveal();
  }
  syncLegacy(getLanguage());

  onLanguageChange(async (lang) => {
    try {
      if (render) await render(lang);
    } catch (err) {
      console.error('[LUWA] Error al cambiar de idioma:', err);
    }
    initReveal();
    syncLegacy(lang);
  });
}

/** Escapa texto para insertarlo en HTML generado. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}