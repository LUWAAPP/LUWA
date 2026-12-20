// ==========================================================================
// LUWA · i18n
// Textos de interfaz por clave, en i18n/<idioma>.json.
//   <h1 data-i18n="home.hero.title">…</h1>           → textContent
//   <p data-i18n-html="home.hero.lead">…</p>          → innerHTML (solo textos propios)
//   <a data-i18n-attr="aria-label:nav.home">…</a>     → atributos
// Comparte la clave de localStorage con assets/language.js para que el idioma
// elegido se mantenga al navegar entre páginas nuevas y antiguas.
// ==========================================================================
import { loadJSON } from './loader.js';

export const STORAGE_KEY = 'luwa-language';
export const LANGUAGES = ['es', 'en', 'nl'];

let current = null;
let dict = {};
let resolveReady;
/** Se resuelve cuando el primer diccionario está cargado. */
export const ready = new Promise((r) => { resolveReady = r; });

export function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.includes(saved)) return saved;
  } catch (_) { /* almacenamiento bloqueado */ }
  const nav = (navigator.language || '').toLowerCase();
  if (nav.startsWith('nl')) return 'nl';
  if (nav.startsWith('es')) return 'es';
  return 'en';
}

export function getLanguage() { return current; }

/** Devuelve el valor tal cual (listas u objetos), o fallback si no existe. */
export function tv(key, fallback = null) {
  const value = key.split('.').reduce((o, k) => (o == null ? o : o[k]), dict);
  return value == null ? fallback : value;
}

/** Traduce una clave. Admite variables: t('x', { name: 'LUWA' }) con {name} en el texto. */
export function t(key, vars) {
  let value = key.split('.').reduce((o, k) => (o == null ? o : o[k]), dict);
  if (typeof value !== 'string') return key;
  if (vars) value = value.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
  return value;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

export async function setLanguage(lang) {
  if (!LANGUAGES.includes(lang)) lang = 'es';
  dict = await loadJSON(`i18n/${lang}.json`);
  current = lang;
  resolveReady();
  try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) { /* sin persistencia */ }
  document.documentElement.lang = lang;
  // Cada página declara <body data-page="about"> y toma su título de pages.about.meta
  const page = document.body && document.body.dataset.page;
  const meta = (page && dict.pages && dict.pages[page] && dict.pages[page].meta) || dict.meta || {};
  if (meta.title) document.title = meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && meta.description) desc.setAttribute('content', meta.description);
  applyTranslations();
  window.dispatchEvent(new CustomEvent('luwa:language', { detail: { lang } }));
  return lang;
}

export function onLanguageChange(fn) {
  window.addEventListener('luwa:language', (e) => fn(e.detail.lang));
}