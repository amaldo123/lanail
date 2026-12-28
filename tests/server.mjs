// Tests the real Code.gs: option lists in sync, per-section required fields, value checks.
// Run: node.exe tests/server.mjs   (no browser or build needed). Categories and old sheets: tests/server2.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGas, PASSWORD } from './gas.mjs';
import { SECTIONS, FIELDS } from '../src/schema.js';
import { shapes, colors, finishes, arts, designs, lengths } from '../src/content.js';
import { tags } from '../src/works.js';

export const ok = (r, msg = '') => assert.equal(r.ok, true, `${msg} ${JSON.stringify(r)}`);
export const bad = (r, field, code) => { assert.equal(r.ok, false, JSON.stringify(r)); if (field) assert.equal(r.field, field, JSON.stringify(r)); if (code) assert.equal(r.error, code, JSON.stringify(r)); };
export const auth = (gas) => (body) => gas.post({ password: PASSWORD, ...body });
export const full = {
  ring: { image: 'https://example.com/a.jpg', name_en: 'Rose French', name_am: 'ሮዝ', tag: 'classic', design: 'french' },
  designs: { image: 'https://example.com/b.jpg', name_en: 'Gala', name_am: 'ጋላ', tag: 'glam', design: 'glam' },
  reels: { image: 'https://example.com/c.jpg', name_en: 'Reel', name_am: 'ሪል', tag: 'bold', design: 'cow', link: 'https://www.tiktok.com/@la_nailstudio/video/1', plays: '1200' },
  studio: { name_en: 'Peach', name_am: 'ፒች', shape: 'almond', length: '1', color: '#f3c1b8', finish: 'gloss', art: 'french' },
};

// ---- the option lists in Code.gs match the website ----
const src = readFileSync(new URL('../scripts/google-apps-script/Code.gs', import.meta.url), 'utf8');
const list = (name) => JSON.parse(src.match(new RegExp(`var ${name} = (\\[.*?\\]);`, 's'))[1].replace(/'/g, '"'));
assert.deepEqual(list('SHAPES'), Object.keys(shapes));
assert.deepEqual(list('COLORS'), Object.keys(colors));
assert.deepEqual(list('FINISHES'), Object.keys(finishes));
assert.deepEqual(list('ARTS'), Object.keys(arts));
assert.deepEqual(list('LENGTHS'), lengths.map((_, i) => String(i)));
assert.deepEqual(list('BUILTIN_DESIGNS'), designs.map((d) => d.id));
assert.deepEqual(list('BUILTIN_TAGS'), Object.keys(tags).filter((k) => k !== 'all'));
const block = src.slice(src.indexOf('var SECTION_FIELDS = {'), src.indexOf('};', src.indexOf('var SECTION_FIELDS = {')) + 2);
const sectionFields = new Function('IMAGE_FIELDS', `${block.replace('var SECTION_FIELDS', 'const SECTION_FIELDS')}; return SECTION_FIELDS;`)(['image', 'name_en', 'name_am', 'tag', 'design']);
assert.deepEqual(Object.keys(sectionFields), Object.keys(SECTIONS), 'same sections');
for (const [key, def] of Object.entries(SECTIONS)) {
  assert.deepEqual(sectionFields[key], def.fields, `section ${key} fields match schema.js`);
  def.fields.forEach((f) => assert.ok(FIELDS[f], `${key}.${f} has a form field`));
}
console.log('option lists in sync');

// ---- every field of every section is required, and wrong values are refused ----
const gas = createGas();
const p = auth(gas);
bad(gas.post({ action: 'add', section: 'ring', ...full.ring }), '', 'wrong_password');
bad(gas.post({ password: 'x'.repeat(30), action: 'check' }), '', 'wrong_password');
bad(p({ action: 'add', ...full.ring }), 'section', 'bad_section');
bad(p({ action: 'add', section: 'footer', ...full.ring }), 'section', 'bad_section');
for (const [section, values] of Object.entries(full)) {
  for (const f of SECTIONS[section].fields) {
    bad(p({ action: 'add', section, ...values, [f]: '' }), f, 'missing_field');
    bad(p({ action: 'add', section, ...values, [f]: '   ' }), f, 'missing_field');
    const { [f]: _gone, ...rest } = values;
    bad(p({ action: 'add', section, ...rest }), f, 'missing_field');
  }
  ok(p({ action: 'add', section, ...values }), section);
}
assert.equal(gas.sheets.get('Works').rows.length, 1 + 4, 'four rows stored, none from the failed attempts');

// fields a section does not use are not stored
ok(p({ action: 'add', section: 'ring', ...full.ring, image: 'https://example.com/x.jpg', link: 'https://www.tiktok.com/x', plays: 9, shape: 'oval' }));
const stored = p({ action: 'list' }).rows.at(-1);
assert.equal(stored.link, ''); assert.equal(stored.shape, '');

const tryAdd = (section, patch) => p({ action: 'add', section, ...full[section], ...patch });
bad(tryAdd('ring', { image: 'javascript:alert(1)' }), 'image');
bad(tryAdd('ring', { image: 'ftp://x/y.jpg' }), 'image');
bad(tryAdd('reels', { link: 'https://evil.example/video' }), 'link');
bad(tryAdd('reels', { plays: '-5' }), 'plays');
bad(tryAdd('reels', { plays: '12.5' }), 'plays');
bad(tryAdd('ring', { tag: 'nonsense' }), 'tag');
bad(tryAdd('ring', { design: 'nonsense' }), 'design');
bad(tryAdd('ring', { name_en: 'x'.repeat(81) }), 'name_en');
bad(tryAdd('studio', { shape: 'round' }), 'shape');
bad(tryAdd('studio', { length: '9' }), 'length');
bad(tryAdd('studio', { color: '#123456' }), 'color');
bad(tryAdd('studio', { finish: 'shiny' }), 'finish');
bad(tryAdd('studio', { art: 'unicorn' }), 'art');
ok(tryAdd('studio', { color: '#F3C1B8' }), 'colour case is normalised');
assert.equal(p({ action: 'list' }).rows.at(-1).color, '#f3c1b8');
console.log('required fields and value checks ok');
