import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
const out = await p.evaluate(() => {
  const h2 = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
  const card = h2.parentElement.querySelectorAll('.card')[0];
  const ps = [...card.querySelectorAll('p')];
  const last = ps[ps.length - 1];
  const r = document.createRange(); r.selectNodeContents(last);
  const rects = [...r.getClientRects()].map((x) => [Math.round(x.x), Math.round(x.y), Math.round(x.width)]);
  const cs = getComputedStyle(last);
  return {
    html: card.outerHTML.slice(0, 900),
    lastBox: [Math.round(last.getBoundingClientRect().width), Math.round(last.getBoundingClientRect().height)],
    textRects: rects,
    font: cs.fontSize + ' ' + cs.fontFamily.slice(0, 30),
    parentOverflow: getComputedStyle(last.parentElement).overflow,
    cardOverflow: getComputedStyle(card).overflow,
    dir: getComputedStyle(last).direction,
  };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
