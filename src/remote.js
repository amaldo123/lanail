// Loads the image list and categories from the Google Sheet (through the Apps Script web app) and merges them into works.js.
// Visitors see the last saved copy instantly, and a fresh copy is fetched in the background for next time.
import { remote } from './config.js';
import { applyRemote } from './works.js';

const KEY = 'la-works-v2';

// Turns share links into direct image links.
export function normalizeImageUrl(raw) {
  const u = String(raw || '').trim();
  const drive = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w1200`;
  return u.replace('://www.dropbox.com/', '://dl.dropboxusercontent.com/').replace(/[?&]dl=0/, '');
}

export async function call(body, ms = 20000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    // text/plain keeps this a "simple" request, so the browser skips the CORS preflight Apps Script cannot answer.
    const res = await fetch(remote.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl.signal });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchData(ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(`${remote.scriptUrl}${remote.scriptUrl.includes('?') ? '&' : '?'}action=list`, { signal: ctl.signal });
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.rows)) throw new Error('bad response');
    const pack = { rows: data.rows, categories: Array.isArray(data.categories) ? data.categories : [] };
    try { localStorage.setItem(KEY, JSON.stringify(pack)); } catch { /* storage blocked */ }
    return pack;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadWorks() {
  if (!remote.scriptUrl) return;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore */ }
  if (cached && Array.isArray(cached.rows)) {
    applyRemote(cached.rows, cached.categories || []);
    fetchData(30000).catch(() => {});
    return;
  }
  try {
    const pack = await fetchData(remote.waitMs);
    applyRemote(pack.rows, pack.categories);
  } catch (err) {
    console.warn('Google Sheet unavailable, using built-in photos:', err.message);
    fetchData(30000).catch(() => {});
  }
}
