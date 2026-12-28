// Runs the real scripts/google-apps-script/Code.gs inside fake Google services, so tests exercise the actual server code.
// The fake sheet behaves like Google's for the parts that matter: numbers typed as text become numbers,
// and a leading apostrophe forces plain text.
import vm from 'node:vm';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

export const PASSWORD = 'correct horse battery';
const CODE = readFileSync(fileURLToPath(new URL('../scripts/google-apps-script/Code.gs', import.meta.url)), 'utf8');

const coerce = (v) => {
  if (typeof v !== 'string') return v;
  if (v.startsWith("'")) return v.slice(1);
  return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
};

class Range {
  constructor(sheet, r, c, nr, nc) { Object.assign(this, { sheet, r, c, nr, nc }); }
  getValues() { return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (__, j) => this.sheet.cell(this.r + i, this.c + j))); }
  setValue(v) { this.sheet.set(this.r, this.c, coerce(v)); return this; }
  setFontWeight() { return this; }
}

class Sheet {
  constructor(name) { this.name = name; this.rows = []; this.raw = []; }
  cell(r, c) { const v = this.rows[r - 1]?.[c - 1]; return v === undefined ? '' : v; }
  set(r, c, v) {
    while (this.rows.length < r) this.rows.push([]);
    const row = this.rows[r - 1];
    while (row.length < c - 1) row.push('');
    row[c - 1] = v;
  }
  appendRow(a) { this.raw.push([...a]); this.rows.push(a.map(coerce)); }
  setFrozenRows() {}
  getLastRow() { return this.rows.length; }
  getLastColumn() { return Math.max(0, ...this.rows.map((r) => r.length)); }
  getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  getDataRange() { return new Range(this, 1, 1, this.getLastRow(), this.getLastColumn()); }
  deleteRow(n) { this.rows.splice(n - 1, 1); }
}

export function createGas() {
  const sheets = new Map();
  const props = new Map([['ADMIN_PASSWORD', PASSWORD]]);
  const files = [];
  const folder = { getId: () => 'folder1', createFile: (blob) => { const id = `file${files.length}`; const f = { blob, getId: () => id, setSharing() {} }; files.push(f); return f; } };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets.get(n) || null, insertSheet: (n) => { const s = new Sheet(n); sheets.set(n, s); return s; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return this; }, getContent: () => t }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { getUuid: randomUUID, sleep() {}, base64Decode: (s) => [...Buffer.from(s, 'base64')], newBlob: (bytes, mime, name) => ({ bytes, mime, name }) },
    DriveApp: { Access: { ANYONE_WITH_LINK: 1 }, Permission: { VIEW: 1 }, createFolder: () => folder, getFolderById: () => folder },
  };
  vm.createContext(ctx);
  vm.runInContext(CODE, ctx);
  return {
    sheets,
    files,
    get: (params) => JSON.parse(ctx.doGet({ parameter: params }).getContent()),
    post: (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).getContent()),
    // A sheet that already exists with the given header row and rows, e.g. one made by an older version.
    seed(name, header, rows) { const s = new Sheet(name); s.rows = [header, ...rows]; sheets.set(name, s); return s; },
  };
}

// Serves the fake script over HTTP the way the Apps Script web app is served (CORS open, JSON replies).
export function serve(gas, port, extra = () => false) {
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (extra(req, res)) return;
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET') return res.end(JSON.stringify(gas.get(Object.fromEntries(new URL(req.url, 'http://x').searchParams))));
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => res.end(JSON.stringify(gas.post(JSON.parse(body)))));
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
