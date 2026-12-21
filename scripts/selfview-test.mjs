import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-live-call';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function phonePage() {
  const ctx = await browser.createBrowserContext();
  await ctx.overridePermissions(BASE, ['camera', 'microphone']);
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 160)));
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
  await page.type('#email', email, { delay: 10 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4500);
  console.log('login', email, '->', page.url());
}

const tenant = await phonePage();
await login(tenant, 'tenant@riwaq.app');
await tenant.goto(BASE + '/listing/1', { waitUntil: 'load' });
await sleep(1200);
await tenant.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('اطلب جولة لايف'));
  btn.click();
});
await sleep(3000);
console.log('tenant requested tour:', await tenant.evaluate(() => document.body.innerText.includes('طلبك وصل')));

const broker = await phonePage();
await login(broker, 'broker@riwaq.app');
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('اقبل وافتح الجلسة'));
  btn?.click();
});
await sleep(2500);
const roomHref = await broker.evaluate(() => {
  const link = [...document.querySelectorAll('a[href^="/live/"]')][0];
  return link ? link.getAttribute('href') : null;
});
console.log('room href', roomHref);

await broker.goto(BASE + roomHref, { waitUntil: 'load' });
await sleep(3000);

const vids = () => broker.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({
  w: v.videoWidth, h: v.videoHeight, paused: v.paused,
  cls: v.className.slice(0, 40),
  hasStream: !!v.srcObject && v.srcObject.getVideoTracks().length > 0,
})));
console.log('VIDEOS at 3s', JSON.stringify(await vids()));
await broker.screenshot({ path: '/downloads/riwaq-live-call/10-broker-alone-3s.png' });
await sleep(3500);
console.log('VIDEOS at 6.5s', JSON.stringify(await vids()));
await broker.screenshot({ path: '/downloads/riwaq-live-call/11-broker-alone-6s.png' });
await tenant.goto(BASE + roomHref, { waitUntil: 'load' });
let connected = false;
for (let i = 0; i < 16; i += 1) {
  await sleep(1500);
  const [b, t] = await Promise.all([broker.evaluate(() => document.body.innerText.includes('متصل')), tenant.evaluate(() => document.body.innerText.includes('متصل'))]);
  if (b && t) { connected = true; break; }
}
console.log('connected', connected);
console.log('BROKER VIDEOS connected', JSON.stringify(await vids()));
await broker.screenshot({ path: '/downloads/riwaq-live-call/12-broker-connected-new.png' });
await tenant.screenshot({ path: '/downloads/riwaq-live-call/13-tenant-connected-new.png' });
await browser.close();
