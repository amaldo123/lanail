// Admin page: pick the website section, fill exactly the fields it needs, manage categories, hide or delete items.
// The password is checked inside the Google Apps Script, never in this file.
import '@fontsource/outfit/latin-400.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/gloock/latin-400.css';
import { remote } from './config.js';
import { SECTIONS } from './schema.js';
import { state, $, notice, api, saveSession, clearSession, savedSession } from './adminApi.js';
import { buildForm, refreshChoices, readForm, checkForm, showErrors, setData, resetUpload } from './adminForm.js';
import { initCategories, renderCategories } from './adminCategories.js';

let section = '';
let data = { rows: [], categories: [] };

function showApp(on) {
  $('app').hidden = !on;
  $('loginCard').hidden = on;
  $('logout').hidden = !on;
}

function pickSection(next) {
  section = next;
  document.querySelectorAll('.sec').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.section === next)));
  $('formCard').hidden = !next;
  if (next) { buildForm(next); $('formCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}

function buildSections() {
  $('sections').replaceChildren(...Object.entries(SECTIONS).map(([key, def]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sec';
    b.dataset.section = key;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    const name = document.createElement('strong');
    name.textContent = def.label;
    const where = document.createElement('span');
    where.textContent = def.where;
    b.append(name, where);
    b.addEventListener('click', () => pickSection(key));
    return b;
  }));
  $('filterSection').replaceChildren(new Option('All sections', ''), ...Object.entries(SECTIONS).map(([k, d]) => new Option(d.label, k)));
}

function sectionOf(r) { return r.section || (r.kind === 'reel' ? 'reels' : 'ring'); }

function row(r) {
  const hidden = String(r.status).toLowerCase() === 'hidden';
  const li = document.createElement('li');
  li.className = hidden ? 'is-hidden' : '';
  const thumb = document.createElement(r.image ? 'img' : 'div');
  thumb.className = 'thumb';
  if (r.image) Object.assign(thumb, { src: r.image, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
  else thumb.textContent = '💅';
  const text = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = r.name_en || 'Untitled';
  const meta = document.createElement('span');
  const bits = [SECTIONS[sectionOf(r)]?.label || sectionOf(r), r.tag, hidden ? 'hidden' : ''].filter(Boolean);
  meta.textContent = bits.join(' · ');
  text.append(title, meta);
  const toggle = document.createElement('button');
  toggle.className = 'btn ghost small';
  toggle.type = 'button';
  toggle.textContent = hidden ? 'Show' : 'Hide';
  toggle.addEventListener('click', () => act({ action: 'status', id: r.id, status: hidden ? 'live' : 'hidden' }));
  const del = document.createElement('button');
  del.className = 'btn ghost small danger';
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => { if (confirm(`Delete "${r.name_en || 'this item'}" from the sheet?`)) act({ action: 'delete', id: r.id }); });
  li.append(thumb, text, toggle, del);
  return li;
}

function renderList() {
  const only = $('filterSection').value;
  const rows = data.rows.filter((r) => !only || sectionOf(r) === only);
  $('count').textContent = data.rows.length ? `(${data.rows.length})` : '';
  $('empty').hidden = rows.length > 0;
  $('list').replaceChildren(...rows.slice().reverse().map(row));
}

async function refresh() {
  const res = await api({ action: 'list' });
  data = { rows: res.rows, categories: res.categories };
  setData(data);
  renderList();
  renderCategories(data);
  if (section) refreshChoices(section);
}

async function act(body) {
  notice('');
  try { await api(body); await refresh(); } catch (err) { notice(err.message); }
}

$('add').addEventListener('submit', async (e) => {
  e.preventDefault();
  notice('');
  if (!section) return;
  const body = readForm(section);
  const errors = checkForm(section, body);
  showErrors(errors);
  if (Object.keys(errors).length) { $('addStatus').textContent = 'Please fill the highlighted fields.'; return; }
  $('addBtn').disabled = true;
  $('addStatus').textContent = 'Saving...';
  try {
    await api(body);
    $('add').reset();
    resetUpload();
    buildForm(section);
    $('addStatus').textContent = 'Added. It shows on the website within a minute.';
    await refresh();
  } catch (err) {
    $('addStatus').textContent = '';
    if (err.field) showErrors({ [err.field]: err.message });
    else notice(err.message);
  } finally {
    $('addBtn').disabled = false;
  }
});

async function signIn(pw) {
  state.password = pw;
  try {
    await api({ action: 'check' });
    saveSession(pw);
    showApp(true);
    await refresh();
  } catch (err) {
    state.password = '';
    clearSession();
    showApp(false);
    notice(err.message);
  }
}

buildSections();
initCategories(refresh);
$('filterSection').addEventListener('change', renderList);
if (!remote.scriptUrl) {
  notice('Set scriptUrl in src/config.js first (see SETUP-GOOGLE-SHEET.md).');
} else {
  $('loginCard').hidden = false;
  $('login').addEventListener('submit', (e) => { e.preventDefault(); notice(''); signIn($('password').value); });
  $('logout').addEventListener('click', () => { state.password = ''; clearSession(); pickSection(''); showApp(false); });
  $('refresh').addEventListener('click', () => refresh().catch((err) => notice(err.message)));
  const saved = savedSession();
  if (saved) signIn(saved);
}
