import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
for (const [loc, cookie] of [['ar','ar'],['en','en']]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, cookie);
  await page.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 4000; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(180); }
  await sleep(1500);
  const y = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /البلكونة|Balcony/.test(x.textContent));
    return b ? b.getBoundingClientRect().top + window.scrollY : 0;
  });
  await page.evaluate((v) => window.scrollTo(0, Math.max(0, v - 430)), y);
  await sleep(1200);
  await page.screenshot({ path: `/downloads/riwaq-3d/chips-${loc}.png` });
  const chips = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 20 && r.height < 45 && r.width > 40 && r.width < 160; }).map((b) => { const r = b.getBoundingClientRect(); return `${b.textContent.trim()}@${Math.round(r.x)}-${Math.round(r.right)}`; }));
  console.log(loc, JSON.stringify(chips));
  await page.close();
}
await browser.close();
