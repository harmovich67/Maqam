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
for (let y = 0; y < 4000; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(200); }
await page.waitForSelector('canvas', { timeout: 20000 }).catch(() => null);
await page.waitForFunction('!!window.__riwaqCtrl', { timeout: 20000 }).catch(() => null);

// put canvas in view precisely
const place = async () => {
  const top = await page.evaluate(() => {
    const el = document.querySelector('canvas');
    return el.getBoundingClientRect().top + window.scrollY;
  });
  await page.evaluate((v) => window.scrollTo(0, v), Math.max(0, top - 140));
  await sleep(900);
  const c = await page.$('canvas');
  return c.boundingBox();
};
let box = await place();
console.log('box1', JSON.stringify(box));
await sleep(2500);
const read = () => page.evaluate(() => {
  const c = window.__riwaqCtrl;
  return c ? { az: +c.getAzimuthalAngle().toFixed(3), pol: +c.getPolarAngle().toFixed(3), d: +c.object.position.length().toFixed(2) } : null;
});
const a = await read();
console.log('A', JSON.stringify(a));
await page.screenshot({ path: `${OUT}/01-before-drag.png` });

const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
console.log('touch at', Math.round(cx), Math.round(cy));
await page.touchscreen.touchStart(cx - 70, cy);
for (let i = 1; i <= 14; i++) { await page.touchscreen.touchMove(cx - 70 + i * 10, cy + i * 2); await sleep(35); }
await page.touchscreen.touchEnd();
await sleep(500);
console.log('B after drag', JSON.stringify(await read()));
await page.screenshot({ path: `${OUT}/02-after-drag.png` });
await sleep(2800);
console.log('C idle 2.8s', JSON.stringify(await read()));
await page.screenshot({ path: `${OUT}/03-idle.png` });

// chips screenshot: scroll so the chip row is visible
const chipY = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'البلكونة');
  return b.getBoundingClientRect().top + window.scrollY;
});
await page.evaluate((v) => window.scrollTo(0, v), Math.max(0, chipY - 600));
await sleep(1200);
await page.screenshot({ path: `${OUT}/04-chips-ar.png` });
await browser.close();
