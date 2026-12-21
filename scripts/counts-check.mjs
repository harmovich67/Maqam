import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-counts';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });

async function login(email) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email');
  await page.click('#email');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', email, { delay: 8 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4200);
  return page;
}

const broker = await login('broker@riwaq.app');
await broker.evaluate(() => window.scrollTo(0, 0));
await sleep(800);
console.log('BROKER_STATS', JSON.stringify(await broker.evaluate(() => [...document.querySelectorAll('p')].filter((p) => /منشورة|بانتظار المراجعة/.test(p.textContent)).map((p) => p.textContent.trim()))));
await broker.screenshot({ path: `${OUT}/01-broker-dashboard.png` });
await broker.goto(BASE + '/app/listings', { waitUntil: 'load' });
await sleep(1500);
console.log('BROKER_LISTINGS', JSON.stringify(await broker.evaluate(() => [...document.querySelectorAll('h3, h2')].map((h) => h.textContent.trim()).slice(0, 8))));
await broker.screenshot({ path: `${OUT}/02-broker-listings.png` });

const admin = await login('admin@riwaq.app');
await admin.goto(BASE + '/app', { waitUntil: 'load' });
await sleep(1500);
await admin.evaluate(() => window.scrollTo(0, 0));
await sleep(600);
console.log('ADMIN_STATS', JSON.stringify(await admin.evaluate(() => [...document.querySelectorAll('p')].filter((p) => /إعلان|المراجعة|سماسرة/.test(p.textContent)).map((p) => p.textContent.trim()))));
await admin.screenshot({ path: `${OUT}/03-admin-overview.png` });
await admin.goto(BASE + '/app/admin', { waitUntil: 'load' });
await sleep(1500);
console.log('ADMIN_QUEUE_COUNT', JSON.stringify(await admin.evaluate(() => (document.body.innerText.match(/مراجعة الإعلانات\s*(\S+)/) || [])[1])));
await admin.screenshot({ path: `${OUT}/04-admin-queue.png` });
await browser.close();
