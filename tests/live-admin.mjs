// Round trip against the LIVE sheet: add a labelled test category and item, read them back, then delete both.
// The password comes from the ADMIN_PASSWORD environment variable only. Nothing is saved to disk.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = readFileSync(new URL('../.env.local', import.meta.url), 'utf8').match(/VITE_SCRIPT_URL=(\S+)/)[1];
const password = process.env.ADMIN_PASSWORD;
assert.ok(password, 'set ADMIN_PASSWORD');
const post = async (b) => (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ password, ...b }) })).json();
const show = (label, r) => console.log(label.padEnd(34), r.ok ? 'ok' : `refused: ${r.message}`);
const created = { cat: '', item: '' };
try {
  const check = await post({ action: 'check' });
  show('admin password', check);
  assert.equal(check.ok, true, 'admin password accepted');

  const incomplete = await post({ action: 'add', section: 'reels', image: 'https://example.com/t.jpg', name_en: 'TEST' });
  show('incomplete reel is refused', incomplete);
  assert.equal(incomplete.ok, false); assert.equal(incomplete.error, 'missing_field');

  const cat = await post({ action: 'addCategory', name_en: 'ZZ Test Category', name_am: 'ሙከራ', sections: ['ring'] });
  show('add category', cat); assert.equal(cat.ok, true); created.cat = cat.id;
  const item = await post({ action: 'add', section: 'ring', image: 'https://example.com/zz-test.jpg', name_en: 'ZZ Test Item', name_am: 'ሙከራ', tag: cat.id, design: 'french' });
  show('add photo to that category', item); assert.equal(item.ok, true); created.item = item.id;

  const pub = await (await fetch(`${url}?action=list`)).json();
  assert.ok(pub.rows.some((r) => r.id === item.id && r.section === 'ring' && r.tag === cat.id), 'item is on the public list');
  assert.ok(pub.categories.some((c) => c.id === cat.id), 'category is on the public list');
  assert.ok(pub.rows.every((r) => !('status' in r) && !('created' in r)), 'private columns stay private');
  console.log('public list shows both        ok');

  const stuck = await post({ action: 'deleteCategory', id: cat.id });
  show('category in use cannot be deleted', stuck); assert.equal(stuck.error, 'in_use');
} finally {
  if (created.item) show('cleanup: delete test item', await post({ action: 'delete', id: created.item }));
  if (created.cat) show('cleanup: delete test category', await post({ action: 'deleteCategory', id: created.cat }));
  const left = await (await fetch(`${url}?action=list`)).json();
  console.log(`left on the live sheet: ${left.rows.length} item(s), ${left.categories.length} categor${left.categories.length === 1 ? 'y' : 'ies'}`);
}
