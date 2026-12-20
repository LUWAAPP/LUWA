// ==========================================================================
// LUWA · loader
// Único punto que sabe CÓMO se leen los archivos de contenido.
// Hoy: archivos JSON estáticos del propio sitio.
// Si window.__LUWA_PRELOAD__ trae el recurso (vista previa empaquetada,
// render en servidor más adelante), se usa sin pedirlo por red.
// ==========================================================================

const cache = new Map();

/** Ruta absoluta a partir de la raíz del sitio (funciona en / y en subcarpetas). */
export function siteUrl(path) {
  return new URL(`../../${path}`, import.meta.url).href;
}

export async function loadJSON(path) {
  const preload = window.__LUWA_PRELOAD__;
  if (preload && path in preload) return preload[path];
  if (cache.has(path)) return cache.get(path);

  const request = fetch(siteUrl(path), { cache: 'no-cache' }).then((res) => {
    if (!res.ok) throw new Error(`[LUWA] No se pudo cargar ${path} (${res.status})`);
    return res.json();
  });
  cache.set(path, request);
  return request;
}