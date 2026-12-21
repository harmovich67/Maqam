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
await sleep(2500);

// scroll down in steps so the lazy 3D section mounts
for (let y = 0; y < 4000; y += 500) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await sleep(400);
}
const canvas = await page.waitForSelector('canvas', { timeout: 40000 }).catch(() => null);
if (!canvas) { console.log('NO CANVAS'); process.exit(1); }
await canvas.evaluate((el) => el.scrollIntoView({ block: 'center' }));
await sleep(6000);

const box = await canvas.boundingBox();
console.log('canvas box', JSON.stringify(box));
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;

await page.screenshot({ path: `${OUT}/01-before-drag.png`, clip: box });

// touch drag: 150px to the right over ~0.5s
await page.touchscreen.touchStart(cx - 60, cy);
for (let i = 1; i <= 10; i++) {
  await page.touchscreen.touchMove(cx - 60 + i * 15, cy + i);
  await sleep(45);
}
await page.touchscreen.touchEnd();
await sleep(300);
await page.screenshot({ path: `${OUT}/02-after-drag.png`, clip: box });
await sleep(2500);
await page.screenshot({ path: `${OUT}/03-after-idle-2.5s.png`, clip: box });
await sleep(2500);
await page.screenshot({ path: `${OUT}/04-after-idle-5s.png`, clip: box });

// chips
const chips = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')].filter((b) => /الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة|Whole unit|Living|Kitchen|Bedroom|Balcony/.test(b.textContent));
  return btns.map((b) => {
    const r = b.getBoundingClientRect();
    return { label: b.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), right: Math.round(r.right) };
  });
});
console.log('CHIPS', JSON.stringify(chips));
const holder = await page.evaluateHandle(() => {
  const btns = [...document.querySelectorAll('button')].filter((b) => /الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة/.test(b.textContent));
  return btns[0]?.closest('div.overflow-hidden') || null;
});
const hbox = await holder.boundingBox();
if (hbox) await page.screenshot({ path: `${OUT}/05-chips.png`, clip: hbox });

// tap balcony preset -> camera should fly there, then stay
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'البلكونة');
  b?.click();
});
await sleep(3000);
await page.screenshot({ path: `${OUT}/06-balcony-preset.png`, clip: box });
await sleep(2000);
await page.screenshot({ path: `${OUT}/07-balcony-idle.png`, clip: box });

// english chips
await page.evaluate(() => { document.cookie = 'riwaq_locale=en; path=/'; });
await page.goto(BASE + '/listing/1', { waitUntil: 'load' });
await sleep(2000);
const enChips = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')].filter((b) => /Whole unit|Living|Kitchen|Bedroom|Balcony/.test(b.textContent));
  return btns.map((b) => { const r = b.getBoundingClientRect(); return { label: b.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), y: Math.round(r.y) }; });
});
console.log('EN CHIPS', JSON.stringify(enChips));
const enHolder = await page.evaluateHandle(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Balcony');
  return b?.closest('div.overflow-hidden') || null;
});
const ebox = await enHolder.boundingBox();
if (ebox) await page.screenshot({ path: `${OUT}/08-chips-en.png`, clip: ebox });

await browser.close();
