import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await page.goto('https://riwaq-two.vercel.app/listing/1', { waitUntil: 'load' });
await sleep(1000);
const y = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'البلكونة');
  return b ? b.getBoundingClientRect().top + window.scrollY : -1;
});
console.log('chipY', y);
if (y > 0) {
  await page.evaluate((v) => window.scrollTo(0, v), y - 420);
  await sleep(4000);
  await page.screenshot({ path: '/downloads/riwaq-3d/chips-ar.png' });
  const boxes = await page.evaluate(() => [...document.querySelectorAll('button')]
    .filter((b) => /^(الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة)$/.test(b.textContent.trim()))
    .map((b) => { const r = b.getBoundingClientRect(); return { l: b.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), y: Math.round(r.y) }; }));
  console.log(JSON.stringify(boxes));
}
await browser.close();
