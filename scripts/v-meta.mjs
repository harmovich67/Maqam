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
  await sleep(1500);
  const meta = await p.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
    const card = h2.parentElement.querySelectorAll('.card')[0];
    if (!card) return { none: true };
    return [...card.querySelectorAll('p')].map((el) => {
      const cs = getComputedStyle(el);
      return { text: el.textContent, cls: el.className.slice(0, 90), w: Math.round(el.clientWidth), sw: Math.round(el.scrollWidth), overflow: cs.overflow, to: cs.textOverflow, ws: cs.whiteSpace };
    });
  });
  console.log(tag, JSON.stringify(meta, null, 1));
  await p.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
    h2?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -70);
  });
  await sleep(600);
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-13-meta-${tag}.png` });
  await p.close();
}
await b.close();
