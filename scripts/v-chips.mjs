import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const st = (p) => p.evaluate(() => [...document.querySelectorAll('button')]
  .filter((x) => x.getAttribute('aria-label') && /الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة|Whole unit|Living|Kitchen|Bedroom|Balcony/.test(x.getAttribute('aria-label')))
  .map((x) => ({ t: x.textContent.trim(), pressed: x.getAttribute('aria-pressed'), active: x.className.includes('bg-brass') })));
for (const loc of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await p.goto(BASE + '/');
  await p.evaluate((l) => { document.cookie = 'riwaq_locale=' + l + '; path=/'; }, loc);
  await p.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 3600; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await sleep(120); }
  await sleep(1800);
  console.log(loc, 'BEFORE', JSON.stringify(await st(p)));
  const target = loc === 'ar' ? 'البلكونة' : 'Balcony';
  await p.evaluate((t) => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === t)?.click(), target);
  await sleep(1500);
  console.log(loc, 'AFTER', JSON.stringify(await st(p)));
  console.log(loc, 'LABELS', JSON.stringify(await p.evaluate(() => { const t = document.body.innerText; return { en: ['Living room', 'Kitchen', 'Bedroom', 'Balcony'].filter((l) => t.includes(l)), ar: ['الصالة', 'المطبخ', 'غرفة النوم', 'البلكونة'].filter((l) => t.includes(l)) }; })));
  await p.screenshot({ path: '/downloads/riwaq-qa/3d-' + loc + '.png' });
  await p.close();
}
await b.close();
