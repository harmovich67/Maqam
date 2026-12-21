import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [w, tag] of [[390, '390'], [820, '820']]) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 1.5, isMobile: w < 500, hasTouch: w < 500 });
  await p.goto(BASE + '/');
  await p.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.click('#email');
  await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type('#email', 'admin@riwaq.app', { delay: 5 });
  await p.click('#password');
  await p.type('#password', 'Riwaq@2026', { delay: 5 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
  await sleep(4000);
  await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
  await sleep(1800);
  const img = await p.evaluate(async () => {
    const el = [...document.querySelectorAll('img')].find((i) => i.src.includes('/api/media/'));
    if (!el) return { none: true };
    await new Promise((r) => { if (el.complete) r(); else { el.onload = r; el.onerror = r; } });
    return { src: el.getAttribute('src'), natural: `${el.naturalWidth}x${el.naturalHeight}`, complete: el.complete, box: `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}` };
  });
  console.log('IMG', tag, JSON.stringify(img));
  const api = await p.evaluate(async () => {
    const res = await fetch('/api/media/39');
    return { status: res.status, type: res.headers.get('content-type'), len: res.headers.get('content-length') };
  });
  console.log('API', tag, JSON.stringify(api));
  await p.evaluate(() => {
    const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
    el?.scrollIntoView({ block: 'start' });
  });
  await sleep(700);
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-12-receipt-photo-${tag}.png` });
  await p.close();
}
await b.close();
