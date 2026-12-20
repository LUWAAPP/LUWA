// ==========================================================================
// LUWA · media
// Si una imagen no carga (archivo faltante o mal ubicado), su contenedor
// recibe .is-missing y muestra un fondo de marca en lugar de un cuadro roto.
// Uso: <span data-fallback><img src="…"></span>  +  watchMissingImages(raíz)
// ==========================================================================
export function watchMissingImages(root = document) {
  root.querySelectorAll('[data-fallback] img').forEach((img) => {
    const mark = () => {
      img.closest('[data-fallback]').classList.add('is-missing');
      console.warn(`[LUWA] Imagen no encontrada: ${img.getAttribute('src')}`);
    };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) mark();
    else img.addEventListener('error', mark, { once: true });
  });
}