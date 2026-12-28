// Serves dist/ under /lanail/ (like GitHub Pages) and checks nothing breaks: every file loads, no console errors.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith('/lanail/')) { res.statusCode = 404; return res.end('outside /lanail/'); }
  path = path.slice('/lanail/'.length) || 'index.html';
  try {
    const file = normalize(join(root, path));
    if (!file.startsWith(root)) throw new Error('escape');
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch { res.statusCode = 404; res.end('not found'); }
});
await new Promise((r) => server.listen(4191, r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith('http://localhost')) bad.push(`${r.status()} ${r.url()}`); });
  page.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') bad.push(`console: ${m.text()}`); });
  await page.addInitScript(() => localStorage.setItem('lang', 'en'));
  await page.goto('http://localhost:4191/lanail/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3500);
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src).map((i) => i.src));
  await page.evaluate(() => document.getElementById('studio').scrollIntoView());
  await page.waitForTimeout(1500);
  const handLoaded = await page.evaluate(() => fetch(document.getElementById('handImg').getAttribute('href')).then((r) => r.ok));
  assert.equal(handLoaded, true, 'hand photo loads');
  assert.equal(await page.locator('.tile').count() >= 24, true);
  await page.click('.pick:has-text("Snowflake Red")');
  await page.click('.tone[data-tone="dark"]');
  await page.waitForTimeout(1200);
  const handHref = await page.getAttribute('#handImg', 'href');
  assert.match(handHref, /hand-dark\.webp$/);
  assert.equal((await page.evaluate((h) => fetch(h).then((r) => r.ok), handHref)), true, 'dark hand photo loads from the subfolder');
  const admin = await page.context().newPage();
  admin.on('pageerror', (e) => bad.push(`admin error: ${e.message}`));
  await admin.goto('http://localhost:4191/lanail/admin.html', { waitUntil: 'networkidle' });
  assert.equal(await admin.locator('#loginCard').isVisible(), true, 'admin page opens in the subfolder');
  await page.goto('http://localhost:4191/lanail/', { waitUntil: 'domcontentloaded' });
  assert.deepEqual(broken, [], 'no broken images');
  assert.deepEqual(bad.filter((b) => !b.includes('google')), [], 'no failed requests');
  console.log('subfolder check ok');
} finally { await browser.close(); server.close(); }
