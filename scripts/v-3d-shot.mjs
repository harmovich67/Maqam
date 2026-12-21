import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const loc of ['en', 'ar']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await p.goto(BASE + '/');
  await p.evaluate((c) => { document.cookie = 'riwaq_locale=' + c + '; path=/'; }, loc);
  await p.goto(BASE + '/listing/1', { waitUntil: 'load' });
  const y = await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Balcony' || x.textContent.trim() === 'البلكونة');
    return btn ? btn.getBoundingClientRect().top + window.scrollY : 0;
  });
  await p.evaluate((v) => window.scrollTo(0, v), Math.max(0, y - 470));
  await sleep(5000);
  await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Balcony' || x.textContent.trim() === 'البلكونة');
    btn?.click();
  });
  await sleep(2000);
  await p.screenshot({ path: '/downloads/riwaq-qa/3d-final-' + loc + '.png' });
  console.log(loc, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.getAttribute('aria-pressed')).map((x) => ({ t: x.textContent.trim(), pressed: x.getAttribute('aria-pressed') })))));
  await p.close();
}
await b.close();
