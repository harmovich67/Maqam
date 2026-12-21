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
await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1800);
await p.evaluate(() => {
  const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
  el?.scrollIntoView({ block: 'center' });
});
await sleep(700);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-06-receipt-before.png' });
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'رفض')?.click());
await sleep(800);
await p.evaluate(() => {
  const input = document.querySelector('input[aria-label="سبب الرفض"]');
  if (input) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, 'الإيصال مش واضح، ارفعه تاني');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
await sleep(500);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-07-reason-field.png' });
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('تأكيد الرفض'))?.click());
await sleep(3500);
await p.screenshot({ path: '/downloads/riwaq-qa/r3-08-rejected.png' });
console.log('TEXT', JSON.stringify(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400))));
await b.close();
