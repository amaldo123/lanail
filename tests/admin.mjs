// Admin page and public site, end to end, against the REAL Code.gs running in fake Google services.
// Run: VITE_SCRIPT_URL=http://localhost:4190/exec npm run build; npm run preview -- --port 4188; node.exe tests/admin.mjs
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { createGas, serve, PASSWORD } from './gas.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const gas = createGas();
const server = await serve(gas, 4190, (req, res) => {
  if (!req.url.startsWith('/pic')) return false;
  res.setHeader('Content-Type', 'image/png');
  res.end(png);
  return true;
});
const pic = (n) => `http://localhost:4190/pic${n}.png`;
const works = () => gas.sheets.get('Works');
const col = (name) => works().rows[0].indexOf(name);

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 } });
  const errors = [];
  const admin = await ctx.newPage();
  admin.on('pageerror', (e) => errors.push(`admin: ${e.message}`));
  admin.on('dialog', (d) => d.accept());
  await admin.goto('http://localhost:4188/admin.html', { waitUntil: 'networkidle' });
  const fieldNames = () => admin.locator('#fields .field').evaluateAll((els) => els.map((e) => e.className.replace('field f-', '').replace(' bad', '')));
  const pick = async (section) => { await admin.click(`.sec[data-section="${section}"]`); await admin.waitForSelector('#formCard:not([hidden])'); };
  const rowsShown = (n) => admin.waitForFunction((k) => document.querySelectorAll('#list li').length === k, n);

  // sign in
  await admin.fill('#password', 'nope');
  await admin.click('#login [type=submit]');
  await admin.waitForFunction(() => document.getElementById('notice').textContent.includes('Wrong password'));
  await admin.fill('#password', PASSWORD);
  await admin.click('#login [type=submit]');
  await admin.waitForSelector('#app:not([hidden])');
  assert.equal(await admin.locator('#formCard').isHidden(), true, 'no form until a section is picked');

  // each section asks for exactly its own fields
  await pick('ring');
  assert.deepEqual(await fieldNames(), ['image', 'name_en', 'name_am', 'tag', 'design']);
  await pick('reels');
  assert.deepEqual(await fieldNames(), ['image', 'name_en', 'name_am', 'tag', 'design', 'link', 'plays']);
  await pick('studio');
  assert.deepEqual(await fieldNames(), ['name_en', 'name_am', 'shape', 'length', 'color', 'finish', 'art']);

  // an empty form flags every field and sends nothing
  await admin.click('#addBtn');
  assert.equal(await admin.locator('.field.bad').count(), 7);
  assert.equal(works().rows.length, 1, 'only the header row: nothing was sent');

  // add a ready-made design for the hand
  await admin.fill('[name=name_en]', 'Peach Dream');
  await admin.fill('[name=name_am]', 'ፒች');
  await admin.selectOption('[name=shape]', 'coffin');
  await admin.selectOption('[name=length]', '2');
  await admin.click('.sw[aria-label="Hot pink"]');
  await admin.selectOption('[name=finish]', 'chrome');
  await admin.selectOption('[name=art]', 'hearts');
  await admin.click('#addBtn');
  await rowsShown(1);
  assert.equal(works().rows[1][col('color')], '#ff78bf');

  // a category needs a name in both languages and at least one section
  await admin.fill('#catForm [name=name_en]', 'Bridal Sets');
  await admin.fill('#catForm [name=name_am]', 'ሠርግ');
  await admin.click('#catForm button[type=submit]');
  await admin.waitForFunction(() => document.getElementById('catStatus').textContent.includes('Tick at least'));
  await admin.check('#catSections input[value=ring]');
  await admin.check('#catSections input[value=designs]');
  await admin.click('#catForm button[type=submit]');
  await admin.waitForFunction(() => document.querySelectorAll('#catList .chip-item button').length === 1);

  await pick('ring');
  assert.ok((await admin.locator('[name=tag] option').allTextContents()).includes('Bridal Sets'));
  await pick('reels');
  assert.ok(!(await admin.locator('[name=tag] option').allTextContents()).includes('Bridal Sets'), 'category is only offered in its sections');
  assert.ok((await admin.locator('[name=design] option').allTextContents()).includes('Peach Dream (yours)'), 'studio design can be chosen');

  // one photo for each image section; typed text survives the list refresh
  await pick('ring');
  await admin.fill('[name=image]', pic(1));
  await admin.fill('[name=name_en]', 'Ring Rose');
  await admin.fill('[name=name_am]', 'ሮዝ');
  await admin.selectOption('[name=tag]', 'bridal-sets');
  await admin.selectOption('[name=design]', { label: 'Peach Dream (yours)' });
  await admin.click('#addBtn');
  await rowsShown(2);

  await pick('designs');
  await admin.fill('[name=image]', 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing');
  await admin.fill('[name=name_en]', 'Gallery Gala');
  await admin.fill('[name=name_am]', 'ጋላ');
  await admin.selectOption('[name=tag]', 'glam');
  await admin.selectOption('[name=design]', 'glam');
  await admin.click('#addBtn');
  await rowsShown(3);
  assert.match(works().rows.at(-1)[col('image')], /drive\.google\.com\/thumbnail\?id=1AbCdEfGhIjKlMnOpQrStUv/);

  await pick('reels');
  await admin.fill('[name=image]', pic(3));
  await admin.fill('[name=name_en]', 'Sheet Reel');
  await admin.fill('[name=name_am]', 'ሪል');
  await admin.selectOption('[name=tag]', 'bold');
  await admin.selectOption('[name=design]', 'cow');
  await admin.fill('[name=link]', 'https://example.com/not-tiktok');
  await admin.fill('[name=plays]', '999000');
  await admin.click('#addBtn');
  assert.match(await admin.textContent('#err-link'), /tiktok\.com/);
  await admin.fill('[name=link]', 'https://www.tiktok.com/@la_nailstudio/video/42');
  await admin.click('#addBtn');
  await rowsShown(4);

  // list filter; a category cannot be deleted while items use it
  await admin.selectOption('#filterSection', 'reels');
  assert.equal(await admin.locator('#list li').count(), 1);
  await admin.selectOption('#filterSection', '');
  await admin.click('#catList .chip-item button');
  await admin.waitForFunction(() => document.getElementById('notice').textContent.includes('still use this category'));

  // the public site shows all of it (in English so the labels can be checked)
  const site = await ctx.newPage();
  await site.addInitScript(() => localStorage.setItem('lang', 'en'));
  site.on('pageerror', (e) => errors.push(`site: ${e.message}`));
  await site.goto('http://localhost:4188/', { waitUntil: 'networkidle' });
  await site.waitForTimeout(3000);
  const tileNames = () => site.locator('.tile').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const tiles = await tileNames();
  for (const name of ['Ring Rose', 'Gallery Gala', 'Sheet Reel']) assert.ok(tiles.includes(name), `${name} is in the design gallery`);
  assert.equal(await site.locator('.reel').count(), 12);
  assert.equal(await site.locator('.reel-name').first().textContent(), 'Sheet Reel', 'most viewed reel comes first');
  assert.ok((await site.locator('#filters .chip').allTextContents()).includes('Bridal Sets'), 'new category became a filter');
  assert.ok((await site.locator('.pick span').allTextContents()).includes('Peach Dream'), 'new design card is in the studio');
  assert.equal(await site.locator('.card').count(), 14, '13 built-in + 1 added ring photo');

  // the new design is drawn on the hand, and "Try this look" on a sheet photo wears it
  const pretty = /Coffin, Long, Hot pink, Chrome, Hearts/;
  await site.evaluate(() => document.getElementById('picks').scrollIntoView({ block: 'center' }));
  await site.waitForTimeout(1500);
  await site.click('.pick:has-text("Peach Dream")');
  await site.waitForTimeout(1200);
  assert.match(await site.textContent('#summary'), pretty);
  await site.click('.pick:has-text("Classic French")');
  await site.waitForTimeout(800);
  await site.locator('.tile', { hasText: 'Ring Rose' }).scrollIntoViewIfNeeded();
  await site.locator('.tile', { hasText: 'Ring Rose' }).click();
  await site.click('#viewerTry');
  await site.waitForTimeout(1500);
  assert.match(await site.textContent('#summary'), pretty);

  // hiding on the admin page removes it from the site
  await admin.locator('#list li', { hasText: 'Gallery Gala' }).getByText('Hide').click();
  await admin.waitForSelector('#list li.is-hidden');
  await site.evaluate(() => localStorage.removeItem('la-works-v2'));
  await site.reload({ waitUntil: 'networkidle' });
  await site.waitForTimeout(3000);
  assert.ok(!(await tileNames()).includes('Gallery Gala'), 'hidden item is gone from the site');

  assert.deepEqual(errors, []);
  console.log('admin flow ok');
} finally {
  await browser.close();
  server.close();
}
