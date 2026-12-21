import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-3d';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await page.goto(BASE + '/listing/1', { waitUntil: 'load' });

for (let y = 0; y < 3600; y += 600) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await sleep(250);
}
await page.waitForSelector('canvas', { timeout: 25000 }).catch(() => null);
await page.waitForFunction('!!window.__riwaqCtrl', { timeout: 30000 }).catch(() => null);
const canvas = await page.$('canvas');
if (!canvas) { console.log('NO CANVAS'); await browser.close(); process.exit(1); }
await canvas.evaluate((el) => el.scrollIntoView({ block: 'center' }));
await sleep(3000);

const read = () => page.evaluate(() => {
  const c = window.__riwaqCtrl;
  if (!c) return null;
  return {
    az: +c.getAzimuthalAngle().toFixed(3),
    pol: +c.getPolarAngle().toFixed(3),
    pos: window.__riwaqCam.position.toArray().map((v) => +v.toFixed(2)),
  };
});

const box = await canvas.boundingBox();
console.log('box', JSON.stringify(box));
await page.screenshot({ path: `${OUT}/01-before-drag.png` });
const a = await read();
console.log('A before', JSON.stringify(a));

const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
await page.touchscreen.touchStart(cx - 70, cy);
for (let i = 1; i <= 12; i++) {
  await page.touchscreen.touchMove(cx - 70 + i * 11, cy + i * 2);
  await sleep(35);
}
await page.touchscreen.touchEnd();
await sleep(500);
const b = await read();
console.log('B just after drag', JSON.stringify(b));
await page.screenshot({ path: `${OUT}/02-after-drag.png` });
await sleep(2600);
const c = await read();
console.log('C 2.6s after release', JSON.stringify(c));
await page.screenshot({ path: `${OUT}/03-after-idle.png` });
await sleep(2600);
const d = await read();
console.log('D 5.2s after release', JSON.stringify(d));

const chips = await page.evaluate(() => [...document.querySelectorAll('button')]
  .filter((b) => /^(الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة)$/.test(b.textContent.trim()))
  .map((b) => { const r = b.getBoundingClientRect(); return { l: b.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), y: Math.round(r.y) }; }));
console.log('CHIPS', JSON.stringify(chips));
console.log('CHIP_OVERFLOW', chips.some((c2) => c2.right > 390 || c2.x < 0));

const holder = await page.evaluateHandle(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'البلكونة');
  return b ? b.closest('div.overflow-hidden') : null;
});
const hbox = await holder.boundingBox();
if (hbox) await page.screenshot({ path: `${OUT}/04-chips-ar.png`, clip: hbox });

// preset tap then idle
await page.evaluate(() => { [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'البلكونة')?.click(); });
await sleep(2800);
console.log('E after balcony preset', JSON.stringify(await read()));
await sleep(2500);
console.log('F balcony idle', JSON.stringify(await read()));
await page.screenshot({ path: `${OUT}/05-balcony.png` });

// english
await page.evaluate(() => { document.cookie = 'riwaq_locale=en; path=/'; });
await page.goto(BASE + '/listing/1', { waitUntil: 'load' });
for (let y = 0; y < 3600; y += 600) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(200); }
await page.waitForSelector('canvas', { timeout: 20000 }).catch(() => null);
await sleep(2500);
const en = await page.evaluate(() => [...document.querySelectorAll('button')]
  .filter((b) => /^(Whole unit|Living room|Kitchen|Bedroom|Balcony)$/.test(b.textContent.trim()))
  .map((b) => { const r = b.getBoundingClientRect(); return { l: b.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right) }; }));
console.log('EN_CHIPS', JSON.stringify(en), 'overflow', en.some((x) => x.right > 390 || x.x < 0));
const eh = await page.evaluateHandle(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Balcony');
  return b ? b.closest('div.overflow-hidden') : null;
});
const ebox = await eh.boundingBox();
if (ebox) await page.screenshot({ path: `${OUT}/06-chips-en.png`, clip: ebox });

await browser.close();
