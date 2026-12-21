import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-reset';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function login(email, locale) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, locale);
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email', { timeout: 20000 });
  await page.click('#email');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', email, { delay: 8 });
  const pw = await page.$('#password');
  if (pw) {
    const v = await page.$eval('#password', (el) => el.value);
    if (!v) await page.type('#password', 'Riwaq@2026', { delay: 8 });
  }
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4500);
  console.log('login', email, '->', page.url());
  return page;
}

const navMetrics = (page) => page.evaluate(() => {
  const nav = [...document.querySelectorAll('nav')].find((n) => n.className.includes('fixed')) || document.querySelector('nav');
  const links = [...nav.querySelectorAll('a, button')].map((el) => {
    const r = el.getBoundingClientRect();
    const label = el.querySelector('span:last-child');
    const lr = label ? label.getBoundingClientRect() : null;
    return { text: el.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width), labelW: lr ? Math.round(lr.width) : 0 };
  });
  return { count: links.length, items: links, overflowRight: links.filter((l) => l.right > 390 || l.x < 0).length };
});

// broker, Arabic
const broker = await login('broker@riwaq.app', 'ar');
console.log('NAV_AR', JSON.stringify(await navMetrics(broker)));
await broker.screenshot({ path: `${OUT}/01-nav-ar.png` });
await broker.evaluate(() => { const n = [...document.querySelectorAll('nav')].find((x) => x.className.includes('fixed')); [...n.querySelectorAll('button')].pop().click(); });
await sleep(1200);
await broker.screenshot({ path: `${OUT}/02-nav-more-ar.png` });
const sheet = await broker.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.textContent.trim()).filter((t) => t.length && t.length < 20).slice(-6));
console.log('SHEET_AR', JSON.stringify(sheet));
await broker.evaluate(() => { const b = document.querySelector('.fixed.inset-0.z-50 button'); b?.click(); });
await sleep(600);

// commissions after reset
await broker.goto(BASE + '/app/commissions', { waitUntil: 'load' });
await sleep(1500);
const comm = await broker.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, ' ');
  return { due: (txt.match(/المطلوب حاليًا:[^ ]* [^ ]*/) || [''])[0], empty: txt.includes('مفيش عمولات'), paid: txt.includes('مدفوعة') };
});
console.log('BROKER_COMMISSIONS', JSON.stringify(comm));
await broker.screenshot({ path: `${OUT}/03-broker-commissions-reset.png` });

// broker, English nav
const brokerEn = await login('broker@riwaq.app', 'en');
console.log('NAV_EN', JSON.stringify(await navMetrics(brokerEn)));
await brokerEn.screenshot({ path: `${OUT}/04-nav-en.png` });
await brokerEn.evaluate(() => { const n = [...document.querySelectorAll('nav')].find((x) => x.className.includes('fixed')); [...n.querySelectorAll('button')].pop().click(); });
await sleep(1000);
await brokerEn.screenshot({ path: `${OUT}/05-nav-more-en.png` });

// admin billing after reset
const admin = await login('admin@riwaq.app', 'ar');
await admin.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1800);
const billing = await admin.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, ' ');
  return { dues: (txt.match(/مستحق على السماسرة[^أ-ي]{0,12}/) || [''])[0], confirmButtons: [...document.querySelectorAll('button')].filter((b) => b.textContent.includes('تأكيد الدفع')).length, receipts: txt.includes('الإيصالات المرفوعة') };
});
console.log('ADMIN_BILLING', JSON.stringify(billing));
await admin.screenshot({ path: `${OUT}/06-admin-billing-reset.png` });

// home page + listing 10 back to published
const visitor = await browser.newPage();
await visitor.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await visitor.goto(BASE + '/', { waitUntil: 'load' });
await sleep(1200);
await visitor.screenshot({ path: `${OUT}/07-home.png` });
const home = await visitor.evaluate(() => document.body.innerText.includes('شاليه بفيو بحر'));
const listing10 = await visitor.evaluate(async () => {
  const r = await fetch('/api/listings/10').catch(() => null);
  return r ? r.status : 'no-api';
});
console.log('HOME_HAS_CHALET', home, 'listing10 api', listing10);
await visitor.goto(BASE + '/listing/10', { waitUntil: 'load' });
await sleep(1200);
console.log('LISTING10', JSON.stringify(await visitor.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, hasRented: document.body.innerText.includes('اتأجرت') }))));
await visitor.screenshot({ path: `${OUT}/08-listing-10.png` });

// debug hook gone?
const hook = await visitor.evaluate(() => typeof window.__riwaqCtrl);
console.log('DEBUG_HOOK', hook);

await browser.close();
