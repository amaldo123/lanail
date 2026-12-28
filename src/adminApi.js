// Admin page plumbing: the session password, calls to the Apps Script and messages.
import { call } from './remote.js';

const SESSION = 'la-admin-pw';
export const state = { password: '' };
export const $ = (id) => document.getElementById(id);

export function notice(text, bad = true) {
  $('notice').hidden = !text;
  $('notice').textContent = text || '';
  $('notice').classList.toggle('good', !bad);
}

export class AdminError extends Error {
  constructor(message, field = '') { super(message); this.field = field; }
}

export async function api(body) {
  let res;
  try {
    res = await call({ ...body, password: state.password });
  } catch (err) {
    if (err.name === 'AbortError') throw new AdminError('The sheet took too long to answer. Try again.');
    throw new AdminError('Could not reach Google. Check the web app URL and your internet.');
  }
  if (!res.ok) throw new AdminError(res.message || `Something went wrong (${res.error}).`, res.field);
  return res;
}

export const saveSession = (pw) => { try { sessionStorage.setItem(SESSION, pw); } catch { /* private mode */ } };
export const clearSession = () => { try { sessionStorage.removeItem(SESSION); } catch { /* ignore */ } };
export const savedSession = () => { try { return sessionStorage.getItem(SESSION) || ''; } catch { return ''; } };
