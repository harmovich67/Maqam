import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await page.goto(BASE + '/listing/1', { waitUntil: 'load' });
for (let y = 0; y < 4000; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(180); }
await page.waitForFunction('!!window.__riwaqCtrl', { timeout: 20000 }).catch(() => null);
const top = await page.evaluate(() => { const el = document.querySelector('canvas'); return el ? el.getBoundingClientRect().top + window.scrollY : 0; });
await page.evaluate((v) => window.scrollTo(0, v), Math.max(0, top - 140));
await sleep(1200);
const box = await page.$('canvas').then((c) => c.boundingBox());
const read = () => page.evaluate(() => { const c = window.__riwaqCtrl; return c ? { az: +c.getAzimuthalAngle().toFixed(3), pol: +c.getPolarAngle().toFixed(3) } : null; });
console.log('A', JSON.stringify(await read()));
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
await page.touchscreen.touchStart(cx - 70, cy);
for (let i = 1; i <= 14; i++) { await page.touchscreen.touchMove(cx - 70 + i * 10, cy + i * 2); await sleep(35); }
await page.touchscreen.touchEnd();
await sleep(400);
console.log('B', JSON.stringify(await read()));
await sleep(1200);
console.log('C1.2s', JSON.stringify(await read()));
await sleep(3000);
console.log('D4.2s', JSON.stringify(await read()));
await browser.close();
