// Zoomed screenshots of the hero switch, off and on.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
await page.goto('http://localhost:4188', { waitUntil: 'networkidle' });
await page.waitForTimeout(4500);
const box = await page.locator('#mood').boundingBox();
const clip = { x: box.x - 30, y: box.y - 40, width: box.width + 260, height: box.height + 80 };
await page.screenshot({ path: 'tests/switch-on.png', clip });
await page.click('#mood');
await page.waitForTimeout(1800);
await page.screenshot({ path: 'tests/switch-off.png', clip });
await browser.close();
