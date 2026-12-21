import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-qa';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const mk = async (locale = 'ar') => {
  const ctx = await b.createBrowserContext();
  await ctx.overridePermissions(BASE, ['camera', 'microphone']);
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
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

// 18) tab bar styling, Arabic + English, plus over a photo section
for (const loc of ['ar', 'en']) {
  const p = await mk(loc);
  await p.goto(BASE + '/explore', { waitUntil: 'load' });
  await sleep(1600);
  const bar = await p.evaluate(() => {
    const nav = [...document.querySelectorAll('nav')].find((n) => n.className.includes('fixed'));
    const items = [...nav.querySelectorAll('a')].map((a) => {
      const r = a.getBoundingClientRect();
      const icon = a.querySelector('svg');
      return {
        label: a.textContent.trim(),
        h: Math.round(r.height),
        w: Math.round(r.width),
        current: a.getAttribute('aria-current'),
        color: getComputedStyle(a).color,
        stroke: icon ? icon.getAttribute('stroke-width') : null,
      };
    });
    const style = getComputedStyle(nav);
    return { items, bg: style.backgroundColor, blur: style.backdropFilter, border: style.borderTopColor, height: Math.round(nav.getBoundingClientRect().height) };
  });
  console.log('18', loc, JSON.stringify(bar));
  await p.screenshot({ path: `${OUT}/r3-bar-${loc}.png` });
  await p.evaluate(() => window.scrollTo(0, 1200));
  await sleep(900);
  await p.screenshot({ path: `${OUT}/r3-bar-${loc}-photo.png` });
  await p.close();
}

// 17) camera flip mid-call, both sides
const tenant = await mk();
await login(tenant, 'tenant@riwaq.app');
await tenant.goto(BASE + '/listing/1', { waitUntil: 'load' });
await sleep(1200);
await tenant.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('اطلب جولة لايف'));
  btn?.click();
});
await sleep(3000);
const broker = await mk();
await login(broker, 'broker@riwaq.app');
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('اقبل وافتح الجلسة'));
  btn?.click();
});
await sleep(2500);
const href = await broker.evaluate(() => document.querySelector('a[href^="/live/"]')?.getAttribute('href'));
console.log('17 ROOM', href);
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
console.log('17 CONNECTED', connected);
const flipVisible = await broker.evaluate(() => Boolean([...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'تبديل الكاميرا')));
console.log('17 FLIP_BUTTON', flipVisible);
const tenantVideo = () => tenant.evaluate(() => {
  const v = document.querySelector('video:not([muted])') || document.querySelector('video');
  return v ? { w: v.videoWidth, playing: !v.paused } : null;
});
await tenant.screenshot({ path: `${OUT}/r3-flip-before.png` });
console.log('17 TENANT_BEFORE', JSON.stringify(await tenantVideo()));
if (flipVisible) {
  await broker.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'تبديل الكاميرا')?.click());
  await sleep(3500);
  console.log('17 TENANT_AFTER', JSON.stringify(await tenantVideo()));
  console.log('17 BROKER_SELF', JSON.stringify(await broker.evaluate(() => {
    const v = document.querySelector('video[muted]') || document.querySelector('video');
    return v ? { w: v.videoWidth, playing: !v.paused, mirrored: v.className.includes('-scale-x-100') } : null;
  })));
  await tenant.screenshot({ path: `${OUT}/r3-flip-after.png` });
  await broker.screenshot({ path: `${OUT}/r3-flip-broker.png` });
}
await b.close();
