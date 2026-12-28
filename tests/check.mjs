// Browser check. Run `npm run build`, `npm run preview -- --port 4188`, then `node tests/check.mjs`.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const out = fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const problems = [];
for (const [name, options] of Object.entries({
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  reduced: { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' },
})) {
  const page = await (await browser.newContext(options)).newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.text().includes('unavailable')) problems.push(`${name}: ${m.text()}`); });
  await page.goto('http://localhost:4188', { waitUntil: 'networkidle' });
  assert.equal(await page.getAttribute('html', 'lang'), 'am');
  await page.waitForTimeout(4500);
  assert.equal(await page.getAttribute('#mood', 'aria-checked'), 'true', 'switch turns on by itself');
  assert.ok(await page.locator('.switch-hand').evaluate((el) => getComputedStyle(el).opacity === '1'), 'switch hand shows when on');
  await page.screenshot({ path: `${out}${name}-hero.png` });
  for (const id of ['stats', 'gallery', 'reels', 'designs', 'studio', 'academy', 'services', 'contact']) {
    await page.evaluate((s) => document.getElementById(s).scrollIntoView(), id);
    await page.waitForTimeout(2200);
    await page.screenshot({ path: `${out}${name}-${id}.png` });
  }
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(width[0] <= width[1], `${name}: horizontal overflow ${width}`);

  // Carousel -> dialog -> studio -> booking
  await page.evaluate(() => document.getElementById('gallery').scrollIntoView());
  await page.waitForTimeout(1500);
  const before = await page.textContent('#galName');
  await page.click('#next');
  await page.waitForTimeout(1200);
  assert.notEqual(await page.textContent('#galName'), before, 'next changes the photo');
  const box = await page.locator('#stage').boundingBox();
  const mid = [box.x + box.width / 2, box.y + box.height / 2];
  const preDrag = await page.textContent('#galName');
  await page.mouse.move(...mid);
  await page.mouse.down();
  await page.mouse.move(mid[0] - 150, mid[1], { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  assert.notEqual(await page.textContent('#galName'), preDrag, 'drag turns the ring');
  await page.mouse.click(...mid);
  await page.waitForTimeout(1100);
  assert.ok(await page.locator('#viewer').evaluate((d) => d.open), 'front photo opens');
  await page.screenshot({ path: `${out}${name}-dialog.png` });
  await page.click('#viewerTry');
  await page.waitForTimeout(1800);
  // Ready-made design, skin tone, then one custom nail
  await page.click('.pick[data-id="snow"]');
  await page.click('.tone[data-tone="dark"]');
  await page.waitForTimeout(1200);
  assert.match(await page.getAttribute('#handImg', 'href'), /hand-dark/);
  assert.equal(await page.locator('.nail').count(), 5);
  await page.locator('.nail').nth(2).click({ force: true });
  await page.click('[data-value="tibeb"]');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}${name}-custom.png` });
  // Design gallery filter
  const all = await page.locator('.tile').count();
  assert.ok(all >= 24, `design gallery has ${all} tiles`);
  assert.equal(await page.locator('.reel').count(), 11);
  await page.click('[data-lang="en"]');
  assert.match(await page.textContent('#summary'), /Finger 3.*Tibeb/);
  await page.click('#useDesign');
  await page.waitForTimeout(1500);
  assert.match(await page.textContent('#chosen'), /Finger 3.*Tibeb/);
  await page.click('#request [type=submit]');
  assert.equal(await page.textContent('#status'), 'Please add your name.');
  assert.deepEqual(await page.locator('#phones a').evaluateAll((a) => a.map((x) => x.getAttribute('href'))), ['tel:+251988848218', 'tel:+251909411811']);
  await page.screenshot({ path: `${out}${name}-contact-en.png` });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}${name}-hero-en.png` });
  console.log(name, 'ok');
}
await browser.close();
assert.deepEqual(problems, []);
console.log('all checks passed');
