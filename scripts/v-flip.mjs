import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-qa';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const mk = async (locale = 'ar', twoCameras = false) => {
  const ctx = await b.createBrowserContext();
  await ctx.overridePermissions(BASE, ['camera', 'microphone']);
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  if (twoCameras) {
    // present two cameras so the flip control renders, the way a phone does
    await p.evaluateOnNewDocument(() => {
      const original = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
      navigator.mediaDevices.enumerateDevices = async () => {
        const list = await original();
        const cams = list.filter((d) => d.kind === 'videoinput');
        const extras = [{ deviceId: 'fake-rear', kind: 'videoinput', label: 'Back Camera', groupId: 'g2' }];
        return [...list, ...(cams.length < 2 ? extras : [])];
      };
    });
  }
  await p.goto(BASE + '/');
  await p.evaluate((c) => { document.cookie = 'riwaq_locale=' + c + '; path=/'; }, locale);
  return p;
};
const login = async (p, email) => {
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.click('#email');
  await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type('#email', email, { delay: 5 });
  await p.click('#password');
  await p.type('#password', 'Riwaq@2026', { delay: 5 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
  await sleep(3800);
};

const tenant = await mk();
await login(tenant, 'tenant@riwaq.app');
await tenant.goto(BASE + '/listing/1', { waitUntil: 'load' });
await sleep(1200);
await tenant.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('اطلب جولة لايف'))?.click());
await sleep(3000);

const broker = await mk('ar', true);
await login(broker, 'broker@riwaq.app');
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
await broker.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('اقبل وافتح الجلسة'))?.click());
await sleep(2500);
const href = await broker.evaluate(() => document.querySelector('a[href^="/live/"]')?.getAttribute('href'));
console.log('ROOM', href);
await broker.goto(BASE + href, { waitUntil: 'load' });
await sleep(2500);
await tenant.goto(BASE + href, { waitUntil: 'load' });
let connected = false;
for (let i = 0; i < 14; i += 1) {
  await sleep(1500);
  const [x, y] = await Promise.all([
    broker.evaluate(() => document.body.innerText.includes('متصل')),
    tenant.evaluate(() => document.body.innerText.includes('متصل')),
  ]);
  if (x && y) { connected = true; break; }
}
console.log('CONNECTED', connected);
console.log('FLIP_BUTTON', await broker.evaluate(() => Boolean([...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'تبديل الكاميرا'))));

const remote = () => tenant.evaluate(() => {
  const v = document.querySelector('video:not([muted])') || document.querySelector('video');
  return v ? { w: v.videoWidth, h: v.videoHeight, playing: !v.paused, t: Math.round(v.currentTime * 10) / 10 } : null;
});
console.log('TENANT_BEFORE', JSON.stringify(await remote()));
await tenant.screenshot({ path: `${OUT}/r3-flip-before.png` });

await broker.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'تبديل الكاميرا')?.click());
await sleep(1200);
const mid = await remote();
await sleep(3000);
const after = await remote();
console.log('TENANT_1.2s', JSON.stringify(mid), 'AFTER', JSON.stringify(after));
console.log('BROKER_SELF', JSON.stringify(await broker.evaluate(() => {
  const v = document.querySelector('video[muted]') || document.querySelector('video');
  return v ? { w: v.videoWidth, playing: !v.paused, mirrored: v.className.includes('-scale-x-100') } : null;
})));
console.log('STATUS_BOTH', JSON.stringify({
  broker: await broker.evaluate(() => document.body.innerText.includes('متصل')),
  tenant: await tenant.evaluate(() => document.body.innerText.includes('متصل')),
}));
await tenant.screenshot({ path: `${OUT}/r3-flip-after.png` });
await broker.screenshot({ path: `${OUT}/r3-flip-broker.png` });
await b.close();
