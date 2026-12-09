(() => {
  'use strict';

  const title = document.querySelector('title[data-section-es][data-section-nl]');
  if (!title) return;

  const english = title.textContent;
  const titles = {
    en: english,
    es: `LUWA · Laboratorio Unificado de la Atmósfera | ${title.dataset.sectionEs}`,
    nl: `LUWA · Lucht–en Waarneming Analyse | ${title.dataset.sectionNl}`,
  };

  function update(language) {
    title.textContent = Object.hasOwn(titles, language) ? titles[language] : english;
  }

  let saved;
  try { saved = localStorage.getItem('luwa-language'); } catch {}
  update(Object.hasOwn(titles, saved) ? saved : (navigator.language || '').toLowerCase().split('-')[0]);
  window.addEventListener('luwa:languagechange', (event) => update(event.detail?.language));
})();
