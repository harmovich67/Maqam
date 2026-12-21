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
await tenant.goto(BASE + roomHref, { waitUntil: 'load' });

// wait for the call to connect on both sides
let connected = false;
for (let i = 0; i < 20; i += 1) {
  await sleep(1500);
  const [bState, tState] = await Promise.all([
    broker.evaluate(() => document.body.innerText.includes('متصل')),
    tenant.evaluate(() => document.body.innerText.includes('متصل')),
  ]);
  if (bState && tState) { connected = true; break; }
}
console.log('connected both sides:', connected);

const detail = await Promise.all(
  [broker, tenant].map(async (page) =>
    page.evaluate(() => {
      const remote = document.querySelector('video:not([muted])');
      const local = document.querySelector('video[muted]');
      const pill = [...document.querySelectorAll('span')].map((s) => s.textContent).filter((t) => /مباشر|ريلاي|direct|relay/.test(t));
      return {
        remoteSize: remote ? `${remote.videoWidth}x${remote.videoHeight}` : 'none',
        remotePlaying: remote ? !remote.paused : false,
        localSize: local ? `${local.videoWidth}x${local.videoHeight}` : 'none',
        route: pill,
        status: [...document.querySelectorAll('span')].map((s) => s.textContent).find((t) => /متصل|بيتصل|مستني/.test(t)) || '',
      };
    })
  )
);
console.log('broker', JSON.stringify(detail[0]));
console.log('tenant', JSON.stringify(detail[1]));

await broker.screenshot({ path: `${OUT}/01-broker-connected.png` });
await tenant.screenshot({ path: `${OUT}/02-tenant-connected.png` });

// controls: mute + camera off on tenant, then hang up on broker
await tenant.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')];
  const mic = buttons.find((b) => b.getAttribute('aria-label') === 'mic');
  const cam = buttons.find((b) => b.getAttribute('aria-label') === 'camera');
  mic?.click();
  cam?.click();
});
await sleep(1200);
const controls = await tenant.evaluate(() => ({
  micOffClass: document.querySelector('button[aria-label="mic"]')?.className.includes('bg-clay'),
  camOffClass: document.querySelector('button[aria-label="camera"]')?.className.includes('bg-clay'),
  cameraOffOverlay: document.body.innerText.includes('الكاميرا مقفولة'),
}));
console.log('tenant controls', JSON.stringify(controls));
await tenant.screenshot({ path: `${OUT}/03-tenant-controls.png` });

await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'hang up');
  btn?.click();
});
await sleep(2500);
console.log('broker after hangup ->', broker.url());

await tenant.reload({ waitUntil: 'load' });
await sleep(2000);
const afterHangup = await tenant.evaluate(() => document.body.innerText.slice(0, 60).replace(/\n/g, ' '));
console.log('tenant after broker hangup:', afterHangup);
await tenant.screenshot({ path: `${OUT}/04-tenant-after-hangup.png` });

await browser.close();
