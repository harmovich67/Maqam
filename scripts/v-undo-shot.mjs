import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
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

const listingStatus = await p.evaluate(async () => {
  const res = await fetch('/listing/3', { method: 'GET' });
  return res.status;
});
console.log('LISTING3_BEFORE', listingStatus);

await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1600);
await p.evaluate(() => {
  const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('العمولات'));
  el?.scrollIntoView({ block: 'start' });
});
await sleep(800);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-09-undo-control.png' });
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('تراجع عن التأجير'))?.click());
await sleep(800);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-10-undo-confirm.png' });
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('أيوه، رجّعها'))?.click());
await sleep(3500);
await p.evaluate(() => {
  const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('العمولات'));
  el?.scrollIntoView({ block: 'start' });
});
await sleep(600);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-11-undo-done.png' });
console.log('AFTER_TEXT', JSON.stringify(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').match(/العمولات[^]{0,160}/)?.[0])));
const listingAfter = await p.evaluate(async () => (await fetch('/listing/3', { method: 'GET' })).status);
console.log('LISTING3_AFTER', listingAfter);
await b.close();
