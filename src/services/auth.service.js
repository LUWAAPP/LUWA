// ==========================================================================
// LUWA · auth.service
// Inicio de sesión en LUWA Cloud. Misma lógica que la página anterior:
// POST /login con usuario y contraseña → token guardado en el navegador
// (localStorage "luwa_token") → panel cloud.html.
// Las vistas no tocan localStorage ni fetch: usan estas funciones.
// ==========================================================================
import { CLOUD_API_BASE } from './config.js';

const TOKEN_KEY = 'luwa_token';

export class AuthError extends Error {
  /** @param {'credentials'|'no-token'|'network'} code */
  constructor(code) { super(code); this.code = code; }
}

export async function login(username, password) {
  const form = new FormData();
  form.append('username', username);
  form.append('password', password);
  let resp;
  try {
    resp = await fetch(`${CLOUD_API_BASE}/login`, { method: 'POST', body: form });
  } catch (_) {
    throw new AuthError('network');
  }
  if (!resp.ok) throw new AuthError('credentials');
  const data = await resp.json().catch(() => ({}));
  if (!data.token) throw new AuthError('no-token');
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.token;
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch (_) { return null; }
}

export function logout() {
  try { localStorage.removeItem(TOKEN_KEY); } catch (_) { /* sin almacenamiento */ }
}