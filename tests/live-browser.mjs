// Loads the built site and admin page in a browser against the LIVE sheet. Read-only: nothing is added.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const problems = [];
  const site = await ctx.newPage();
  const gets = [];
  site.on('pageerror', (e) => problems.push(`site: ${e.message}`));
  site.on('console', (m) => { if (m.type() === 'error') problems.push(`site console: ${m.text()}`); });
  site.on('request', (r) => { if (r.url().includes('script.google.com')) gets.push(r.method()); });
  await site.addInitScript(() => localStorage.setItem('lang', 'en'));
  await site.goto('http://localhost:4188/', { waitUntil: 'networkidle' });
  await site.waitForTimeout(3500);
  assert.ok(gets.includes('GET'), 'the site asked the Google sheet for its list');
  assert.equal(await site.locator('.card').count(), 13, 'built-in carousel photos shown');
  assert.equal(await site.locator('.reel').count(), 11, 'built-in reels shown');
  assert.ok(await site.locator('.tile').count() >= 24, 'design gallery shown');
  assert.equal(await site.locator('.nail').count(), 5, 'hand has five nails');
  const cache = await site.evaluate(() => localStorage.getItem('la-works-v2'));
  assert.deepEqual(JSON.parse(cache), { rows: [], categories: [] }, 'sheet answer was cached');

  const admin = await ctx.newPage();
  admin.on('pageerror', (e) => problems.push(`admin: ${e.message}`));
  await admin.goto('http://localhost:4188/admin.html', { waitUntil: 'networkidle' });
  assert.equal(await admin.locator('#loginCard').isVisible(), true, 'login shown');
  assert.equal(await admin.locator('#app').isHidden(), true);
  await admin.fill('#password', 'definitely-wrong');
  await admin.click('#login [type=submit]');
  await admin.waitForFunction(() => document.getElementById('notice').textContent.includes('Wrong password'), null, { timeout: 20000 });
  assert.equal(await admin.locator('#app').isHidden(), true, 'wrong password keeps the admin closed');

  assert.deepEqual(problems, []);
  console.log('live browser check ok');
} finally {
  await browser.close();
}
