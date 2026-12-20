// ==========================================================================
// LUWA · content.service
// La vista NUNCA lee JSON ni llama a la API directamente: le pide los datos
// a este servicio. Hoy responde desde content/*.json; mañana desde el backend,
// con la misma forma de respuesta (contrato documentado en docs/ARQUITECTURA.md).
// ==========================================================================
import { API_BASE } from './config.js';
import { loadJSON } from '../core/loader.js';

async function fromApi(path, lang) {
  const res = await fetch(`${API_BASE}${path}?lang=${encodeURIComponent(lang)}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`[LUWA] API ${path} → ${res.status}`);
  return res.json();
}

/** Toma un registro con campos por idioma ({ es:{…}, en:{…} }) y lo aplana al idioma pedido. */
function localize(record, lang) {
  const { i18n, ...rest } = record;
  const text = (i18n && (i18n[lang] || i18n.es)) || {};
  return { ...rest, ...text };
}

/**
 * Servicios que LUWA ofrece.
 * Contrato: [{ id, slug, primary:{href}, secondary:{href}, art, title, need, kicker,
 *              body, who, get, steps:[…], primaryLabel, secondaryLabel }]
 */
export async function getServices(lang) {
  if (API_BASE) return fromApi('/services', lang);
  const data = await loadJSON('content/services.json');
  return data.services.map((s) => localize(s, lang));
}

/** Gases y fuentes ilustrativas para la animación de portada. */
export async function getGases(lang) {
  if (API_BASE) return fromApi('/gases', lang);
  const data = await loadJSON('content/gases.json');
  return data.gases.map((g) => localize(g, lang));
}

/** Herramientas y enlaces externos (menú y pie de página). */
export async function getTools(lang) {
  if (API_BASE) return fromApi('/tools', lang);
  const data = await loadJSON('content/tools.json');
  return data.tools.map((x) => localize(x, lang));
}

/** Ejemplos de trabajo de la portada (comparador de mapas, GIF satelital, simulación CTM). */
export async function getShowcase(lang) {
  if (API_BASE) return fromApi('/showcase', lang);
  const data = await loadJSON('content/showcase.json');
  return data.examples.map((x) => localize(x, lang));
}

/** Equipo de LUWA (página Nosotros). */
export async function getTeam(lang) {
  if (API_BASE) return fromApi('/team', lang);
  const data = await loadJSON('content/team.json');
  return data.members.map((x) => localize(x, lang));
}

/** Contactos científicos y recursos externos (página Red y recursos). */
export async function getNetwork(lang) {
  if (API_BASE) return fromApi('/network', lang);
  const data = await loadJSON('content/network.json');
  return {
    contacts: data.contacts.map((x) => localize(x, lang)),
    resources: data.resources.map((x) => localize(x, lang)),
  };
}

/** Métodos de trabajo (página Datos y Métodos). */
export async function getMethods(lang) {
  if (API_BASE) return fromApi('/methods', lang);
  const data = await loadJSON('content/methods.json');
  return data.methods.map((x) => localize(x, lang));
}

/** Galería de hardware y primeros clientes (página Red de Sensores). */
export async function getSensing(lang) {
  if (API_BASE) return fromApi('/sensing', lang);
  const data = await loadJSON('content/sensing.json');
  return {
    gallery: data.gallery.map((x) => localize(x, lang)),
    adopters: data.adopters.map((x) => localize(x, lang)),
  };
}

/** Factores de emisión de la calculadora de carbono. */
export async function getEmissionFactors(lang) {
  if (API_BASE) return fromApi('/emission-factors', lang);
  const data = await loadJSON('content/emission-factors.json');
  return data.factors.map((x) => localize(x, lang));
}