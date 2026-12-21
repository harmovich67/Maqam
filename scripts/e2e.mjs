import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.BASE || 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-upload';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const log = (...args) => console.log(...args);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPhonePage(context) {
  const page = await context.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => log('PAGEERROR', String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') log('CONSOLE', m.text().slice(0, 200)); });
  return page;
}

async function login(page, email) {
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email', { timeout: 20000 });
  await page.click('#email');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', email, { delay: 12 });
  const typed = await page.$eval('#email', (el) => el.value);
  if (typed !== email) throw new Error(`email field mismatch: ${typed}`);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load', timeout: 45000 }).catch(() => {}),
    page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.type === 'submit');
      btn.click();
    }),
  ]);
  await sleep(1200);
  log('logged in as', email, '->', page.url());
}

// 1. broker: create a listing with a photo and a video
const brokerContext = await browser.createBrowserContext();
const broker = await newPhonePage(brokerContext);
await login(broker, 'broker@riwaq.app');
await broker.goto(BASE + '/app/listings/new', { waitUntil: 'load' });
await sleep(1500);

const title = `شقة اختبار الرفع ${Date.now().toString().slice(-4)}`;
await broker.waitForSelector('#title_ar', { timeout: 20000 });
await broker.type('#title_ar', title, { delay: 8 });
await broker.type('#title_en', 'Upload test apartment', { delay: 5 });
await broker.type('#district', 'المعادي', { delay: 5 });
await broker.type('#price_monthly', '15500', { delay: 5 });
await broker.type('#area_m2', '120', { delay: 5 });

const photoInput = await broker.$('input[type=file][accept="image/*"]');
await photoInput.uploadFile('/downloads/riwaq/public/photos/living-3.jpg');
log('photo selected');
await broker.waitForFunction(() => document.querySelectorAll('img[src*="/api/media/"]').length > 0, { timeout: 60000 });
log('photo uploaded to blob');

const videoInput = await broker.$('input[type=file][accept="video/*"]');
await videoInput.uploadFile('/tmp/test-clip.mp4');
log('video selected');
await broker.waitForFunction(() => Boolean(document.querySelector('video[src*="/api/media/"]')), { timeout: 90000 });
log('video uploaded to blob');
await sleep(800);
await broker.screenshot({ path: `${OUT}/01-form-photo-video.png` });

await Promise.all([
  broker.waitForNavigation({ waitUntil: 'load', timeout: 60000 }).catch(() => {}),
  broker.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('أضف شقة'));
    btn.click();
  }),
]);
await sleep(1500);
log('after submit ->', broker.url());
await broker.screenshot({ path: `${OUT}/02-broker-listings.png` });

const href = await broker.evaluate(() => {
  const links = [...document.querySelectorAll('a[href^="/app/listings/"]')];
  const match = links.map((a) => a.getAttribute('href')).find((h) => /\/app\/listings\/\d+$/.test(h));
  return match || null;
});
const listingId = href ? href.split('/').pop() : null;
log('new listing id', listingId);

// 2. public page: photo + video visible, and they survive a reload
await broker.goto(`${BASE}/listing/${listingId}`, { waitUntil: 'load' });
await sleep(1500);
const hasPhoto = await broker.evaluate(() => document.documentElement.innerHTML.includes('/api/media/'));
const hasVideo = await broker.evaluate(() => Boolean(document.querySelector('video[src*="/api/media/"]')));
await broker.screenshot({ path: `${OUT}/03-listing-public.png`, fullPage: false });
await broker.reload({ waitUntil: 'load' });
await sleep(1000);
const afterReload = await broker.evaluate(() => ({
  photo: document.documentElement.innerHTML.includes('/api/media/'),
  video: Boolean(document.querySelector('video[src*="/api/media/"]')),
}));
log('public page photo/video', { hasPhoto, hasVideo, afterReload });

// 2b. admin approves the new listing so tenants can see it
const adminContext = await browser.createBrowserContext();
const admin = await newPhonePage(adminContext);
await login(admin, 'admin@riwaq.app');
await admin.goto(BASE + '/app/admin', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 1500));
for (let i = 0; i < 4; i += 1) {
  const clicked = await admin.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('موافقة'));
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!clicked) break;
  await new Promise((r) => setTimeout(r, 2200));
}
await admin.screenshot({ path: `${OUT}/02b-admin-approved.png` });
log('admin approved first queue item');

// 3. tenant requests a live tour
const tenantContext = await browser.createBrowserContext();
const tenant = await newPhonePage(tenantContext);
await login(tenant, 'tenant@riwaq.app');
const tourListing = process.env.TOUR_LISTING || '1';
await tenant.goto(`${BASE}/listing/${tourListing}`, { waitUntil: 'load' });
await sleep(1200);
await tenant.evaluate(() => {
  const card = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('جولة لايف'));
  card?.scrollIntoView({ block: 'center' });
});
await sleep(600);
await tenant.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('اطلب جولة لايف'));
  btn.click();
});
await sleep(2500);
const tourOk = await tenant.evaluate(() => document.body.innerText.includes('طلبك وصل للسمار') || document.body.innerText.includes('طلبك وصل'));
await tenant.screenshot({ path: `${OUT}/04-tenant-request.png` });
log('tenant live tour requested', tourOk);

// 4. broker accepts in the inbox
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('اقبل وافتح الجلسة'));
  btn?.click();
});
await sleep(2500);
const joinUrl = await broker.evaluate(() => {
  const link = document.querySelector('a[href*="meet.jit.si"]');
  return link ? link.getAttribute('href') : null;
});
await broker.screenshot({ path: `${OUT}/05-broker-accepted.png` });
log('join url', joinUrl);

// 5. tenant sees accepted + join link
await tenant.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
const tenantJoin = await tenant.evaluate(() => {
  const link = document.querySelector('a[href*="meet.jit.si"]');
  return link ? link.getAttribute('href') : null;
});
await tenant.screenshot({ path: `${OUT}/06-tenant-inbox.png` });
log('tenant join url', tenantJoin);

log(JSON.stringify({ listingId, hasPhoto, hasVideo, afterReload, joinUrl, tenantJoin }));
await browser.close();
