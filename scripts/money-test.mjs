import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-money';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(email) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
  if (email) {
    await p.click('#email');
    await p.keyboard.down('Control');
    await p.keyboard.press('KeyA');
    await p.keyboard.up('Control');
    await p.keyboard.press('Backspace');
    await p.type('#email', email, { delay: 10 });
  }
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4500);
  return p;
}

// public home page
const visitor = await browser.createBrowserContext().then((ctx) => ctx.newPage());
await visitor.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await visitor.goto(BASE + '/', { waitUntil: 'load' });
await sleep(1500);
const homeClean = await visitor.evaluate(() => ({
  testRows: document.body.innerText.includes('اختبار الرفع'),
  featured: [...document.querySelectorAll('h3')].slice(0, 4).map((h) => h.textContent.trim()),
}));
console.log('HOME', JSON.stringify(homeClean));
await visitor.screenshot({ path: `${OUT}/01-public-home.png` });

const broker = await page(null);
console.log('broker', broker.url());

// mark a listing rented
await broker.goto(BASE + '/app/listings', { waitUntil: 'load' });
await sleep(1500);
const commissionLine = await broker.evaluate(() => {
  const line = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('عمولة رواق'));
  return line ? line.textContent.replace(/\s+/g, ' ').trim() : null;
});
console.log('commission line', commissionLine);
await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('تم التأجير'));
  btn?.click();
});
await sleep(3500);
const afterRent = await broker.evaluate(() => document.body.innerText.includes('تم التأجير'));
console.log('rented marked', afterRent);
await broker.screenshot({ path: `${OUT}/02-broker-listings.png` });

// commissions page
await broker.goto(BASE + '/app/commissions', { waitUntil: 'load' });
await sleep(1500);
const ledger = await broker.evaluate(() => ({
  due: (document.body.innerText.match(/المطلوب حاليًا:[\s\S]{0,40}/) || [''])[0].replace(/\n/g, ' '),
  hasInstapay: document.body.innerText.includes('إنستاباي'),
  hasReceipt: document.body.innerText.includes('ارفع صورة إيصال التحويل'),
}));
console.log('LEDGER', JSON.stringify(ledger));
await broker.screenshot({ path: `${OUT}/03-commissions.png` });

// upload receipt
const fileInput = await broker.$('input[type=file][accept="image/*"]');
if (fileInput) {
  await fileInput.uploadFile('/downloads/riwaq/public/photos/dining-2.jpg');
  await sleep(4000);
  const ready = await broker.evaluate(() => document.body.innerText.includes('الإيصال اتجهز'));
  console.log('receipt uploaded', ready);
  await broker.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('ابعت الإيصال'));
    btn?.click();
  });
  await sleep(3500);
  console.log('receipt sent', await broker.evaluate(() => document.body.innerText.includes('مستني تأكيد الإدارة')));
  await broker.screenshot({ path: `${OUT}/04-receipt-sent.png` });
}

// packages page
await broker.goto(BASE + '/app/packages', { waitUntil: 'load' });
await sleep(1200);
console.log('packages', await broker.evaluate(() => [...document.querySelectorAll('p')].filter((p) => /أساسي|مميز|بريميوم/.test(p.textContent)).slice(0, 6).map((p) => p.textContent.trim())));
await broker.screenshot({ path: `${OUT}/05-packages.png` });

// admin confirms the receipt
const admin = await page('admin@riwaq.app');
console.log('admin', admin.url());
await admin.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1800);
const beforeConfirm = await admin.evaluate(() => ({
  receipts: document.body.innerText.includes('الإيصالات المرفوعة'),
  confirmButtons: [...document.querySelectorAll('button')].filter((b) => b.textContent.includes('تأكيد الدفع')).length,
}));
console.log('admin receipts', JSON.stringify(beforeConfirm));
await admin.screenshot({ path: `${OUT}/06-admin-billing.png` });

await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('تأكيد الدفع'));
  btn?.click();
});
await sleep(3500);
const afterConfirm = await admin.evaluate(() => ({
  dueText: (document.body.innerText.match(/مستحق على السماسرة[\s\S]{0,30}/) || [''])[0].replace(/\n/g, ' '),
}));
console.log('after confirm', JSON.stringify(afterConfirm));
await admin.screenshot({ path: `${OUT}/07-admin-after-confirm.png` });

await admin.goto(BASE + '/app/admin/settings', { waitUntil: 'load' });
await sleep(1200);
await admin.screenshot({ path: `${OUT}/08-admin-settings.png` });

await broker.goto(BASE + '/app/commissions', { waitUntil: 'load' });
await sleep(1500);
console.log('broker after confirm', await broker.evaluate(() => document.body.innerText.includes('مدفوعة')));
await broker.screenshot({ path: `${OUT}/09-broker-paid.png` });

await browser.close();
