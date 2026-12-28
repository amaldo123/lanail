// Tests the real Code.gs: categories, studio designs, safety, uploads and sheets made by the first version.
// Run: node.exe tests/server2.mjs
import assert from 'node:assert/strict';
import { createGas, PASSWORD } from './gas.mjs';

const ok = (r, msg = '') => assert.equal(r.ok, true, `${msg} ${JSON.stringify(r)}`);
const bad = (r, field, code) => { assert.equal(r.ok, false, JSON.stringify(r)); if (field) assert.equal(r.field, field, JSON.stringify(r)); if (code) assert.equal(r.error, code, JSON.stringify(r)); };
const auth = (gas) => (body) => gas.post({ password: PASSWORD, ...body });
const full = {
  ring: { image: 'https://example.com/a.jpg', name_en: 'Rose French', name_am: 'ሮዝ', tag: 'classic', design: 'french' },
  designs: { image: 'https://example.com/b.jpg', name_en: 'Gala', name_am: 'ጋላ', tag: 'glam', design: 'glam' },
  reels: { image: 'https://example.com/c.jpg', name_en: 'Reel', name_am: 'ሪል', tag: 'bold', design: 'cow', link: 'https://www.tiktok.com/@la_nailstudio/video/1', plays: '1200' },
  studio: { name_en: 'Peach', name_am: 'ፒች', shape: 'almond', length: '1', color: '#f3c1b8', finish: 'gloss', art: 'french' },
};

// ---- categories ----
{
  const gas = createGas();
  const p = auth(gas);
  bad(p({ action: 'addCategory', name_am: 'ሠርግ', sections: ['ring'] }), 'name_en');
  bad(p({ action: 'addCategory', name_en: 'Bridal', sections: ['ring'] }), 'name_am');
  bad(p({ action: 'addCategory', name_en: 'Bridal', name_am: 'ሠርግ', sections: [] }), 'sections');
  bad(p({ action: 'addCategory', name_en: 'Bridal', name_am: 'ሠርግ', sections: ['studio'] }), 'sections'); // studio has no category field
  bad(p({ action: 'addCategory', name_en: '!!!', name_am: 'x', sections: ['ring'] }), 'name_en');
  bad(p({ action: 'addCategory', name_en: 'All', name_am: 'x', sections: ['ring'] }), 'name_en');
  bad(p({ action: 'addCategory', name_en: 'Floral', name_am: 'x', sections: ['ring'] }), 'name_en', 'duplicate');
  const made = p({ action: 'addCategory', name_en: 'Bridal Sets', name_am: 'ሠርግ', sections: ['ring', 'designs'] });
  ok(made); assert.equal(made.id, 'bridal-sets');
  bad(p({ action: 'addCategory', name_en: 'bridal sets', name_am: 'ሠርግ', sections: ['ring'] }), 'name_en', 'duplicate');

  // usable only in the sections it was made for
  ok(p({ action: 'add', section: 'ring', ...full.ring, tag: 'bridal-sets' }));
  ok(p({ action: 'add', section: 'designs', ...full.designs, tag: 'bridal-sets' }));
  bad(p({ action: 'add', section: 'reels', ...full.reels, tag: 'bridal-sets' }), 'tag');
  const pub = gas.get({ action: 'list' });
  assert.deepEqual(pub.categories, [{ id: 'bridal-sets', name_en: 'Bridal Sets', name_am: 'ሠርግ' }]);
  assert.ok(pub.rows.every((r) => !('status' in r) && !('created' in r)), 'private columns are not public');
  bad(p({ action: 'deleteCategory', id: 'bridal-sets' }), '', 'in_use');
  for (const r of p({ action: 'list' }).rows) ok(p({ action: 'delete', id: r.id }));
  ok(p({ action: 'deleteCategory', id: 'bridal-sets' }));
  bad(p({ action: 'deleteCategory', id: 'bridal-sets' }), '', 'not_found');
  bad(p({ action: 'add', section: 'ring', ...full.ring, tag: 'bridal-sets' }), 'tag');
  console.log('categories ok');
}

// ---- studio designs, hiding, formulas, uploads ----
{
  const gas = createGas();
  const p = auth(gas);
  const peach = p({ action: 'add', section: 'studio', ...full.studio });
  ok(peach);
  ok(p({ action: 'add', section: 'ring', ...full.ring, design: `u_${peach.id}` }), 'a photo can point at a studio design');
  bad(p({ action: 'delete', id: peach.id }), '', 'in_use');
  bad(p({ action: 'add', section: 'ring', ...full.ring, design: 'u_nope' }), 'design');

  const formula = '=HYPERLINK("http://evil","x")';
  const evil = p({ action: 'add', section: 'ring', ...full.ring, image: 'https://example.com/e.jpg', name_en: formula, name_am: '@cmd' });
  ok(evil);
  assert.ok(gas.sheets.get('Works').raw.at(-1).includes(`'${formula}`), 'formula-looking text is stored as text');
  assert.equal(p({ action: 'list' }).rows.at(-1).name_en, formula, 'and reads back unchanged');

  ok(p({ action: 'status', id: evil.id, status: 'hidden' }));
  assert.ok(!gas.get({ action: 'list' }).rows.some((r) => r.id === evil.id), 'hidden rows are not public');
  assert.ok(p({ action: 'list' }).rows.some((r) => r.id === evil.id), 'but the admin still sees them');
  ok(p({ action: 'status', id: evil.id, status: 'live' }));
  bad(p({ action: 'status', id: 'nope', status: 'hidden' }), '', 'not_found');
  bad(p({ action: 'delete', id: '' }), '', 'not_found');
  bad(p({ action: 'bogus' }), '', 'unknown_action');

  const up = p({ action: 'upload', data: Buffer.from('jpegbytes').toString('base64'), mime: 'image/jpeg' });
  ok(up); assert.match(up.url, /^https:\/\/drive\.google\.com\/thumbnail\?id=file0&sz=w1200$/);
  assert.equal(gas.get({}).name, 'La Nail Studio works API');
  console.log('studio designs, safety and uploads ok');
}

// ---- a sheet made by the first version (no section column, different column order) keeps working ----
{
  const gas = createGas();
  const old = ['id', 'created', 'kind', 'image', 'name_en', 'name_am', 'tag', 'design', 'link', 'plays', 'status'];
  gas.seed('Works', old, [
    ['old00001', '2026-12-01', 'photo', 'https://example.com/old.jpg', 'Old Photo', '', 'glam', 'glam', '', 0, 'live'],
    ['old00002', '2026-12-02', 'reel', 'https://example.com/oldr.jpg', 'Old Reel', '', 'bold', 'cow', 'https://www.tiktok.com/@x/video/2', 500, 'live'],
  ]);
  const p = auth(gas);
  const list = p({ action: 'list' });
  ok(list);
  assert.equal(list.rows.length, 2);
  ok(p({ action: 'add', section: 'designs', ...full.designs }));
  const head = gas.sheets.get('Works').rows[0];
  for (const h of ['section', 'shape', 'length', 'color', 'finish', 'art']) assert.ok(head.includes(h), `column ${h} was added`);
  const col = head.indexOf('status');
  assert.equal(col, 10, 'the old status column did not move');
  ok(p({ action: 'status', id: 'old00001', status: 'hidden' }));
  assert.equal(gas.sheets.get('Works').rows[1][col], 'hidden', 'hide wrote to the right column');
  assert.equal(gas.get({ action: 'list' }).rows.length, 2, 'one old row hidden, one old and one new shown');
  const added = p({ action: 'list' }).rows.at(-1);
  assert.equal(added.status, 'live'); assert.equal(added.section, 'designs'); assert.equal(added.name_en, 'Gala');
  console.log('old sheet compatible');
}
console.log('server tests 2 passed');
