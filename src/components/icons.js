// ==========================================================================
// LUWA · íconos de línea (mismo trazo redondeado de las ondas del logo)
// ==========================================================================
const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  satellite: svg('<rect x="9" y="9" width="6" height="6" rx="1.2" transform="rotate(45 12 12)"/><path d="m6.5 6.5-3-3M17.5 17.5l3 3M4 10l-1.5 1.5L6 15l1.5-1.5M20 14l1.5-1.5L18 9l-1.5 1.5"/><path d="M15.5 19.5a4 4 0 0 0 4-4"/>'),
  sensor: svg('<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="10" r="2.5"/><path d="M9 16h6"/><path d="M2 8c1-1 1-3 0-4M22 8c-1-1-1-3 0-4"/>'),
  cloud: svg('<path d="M17.5 19H8a5 5 0 1 1 1-9.9A6 6 0 0 1 20.5 11 4 4 0 0 1 17.5 19z"/><path d="M9 15c1.2-1 2.4 1 3.6 0s2.4 1 3.6 0"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  external: svg('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
};