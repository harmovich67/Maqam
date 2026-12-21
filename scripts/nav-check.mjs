import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-reset';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });

async function login(email, locale) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, locale);
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email');
  await page.click('#email');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', email, { delay: 8 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4000);
  return page;
}

const metrics = (page) => page.evaluate(() => {
  const nav = [...document.querySelectorAll('nav')].find((n) => n.className.includes('fixed'));
  const items = [...nav.querySelectorAll('a, button')].map((el) => {
    const r = el.getBoundingClientRect();
    const label = el.querySelector('span:last-child');
    const lr = label ? label.getBoundingClientRect() : null;
    return { t: el.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), labelW: lr ? Math.round(lr.width) : 0, labelH: lr ? Math.round(lr.height) : 0 };
  });
  const docOverflow = document.documentElement.scrollWidth > 390;
  return { items, docOverflow };
});

for (const [role, email] of [['admin', 'admin@riwaq.app'], ['tenant', 'tenant@riwaq.app']]) {
  const page = await login(email, 'ar');
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(800);
  console.log(role, 'AR', JSON.stringify(await metrics(page)));
  await page.screenshot({ path: `${OUT}/09-nav-${role}-ar.png` });
}

const admin = await login('admin@riwaq.app', 'ar');
await admin.goto(BASE + '/app/admin', { waitUntil: 'load' });
await sleep(1200);
await admin.evaluate(() => window.scrollTo(0, 0));
await sleep(600);
console.log('admin queue', JSON.stringify(await metrics(admin)));
await admin.screenshot({ path: `${OUT}/10-admin-queue-nav.png` });
await browser.close();
