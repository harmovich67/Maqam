import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-qa';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});

async function ctxPage(locale = 'ar', perms = null) {
  const ctx = await browser.createBrowserContext();
  if (perms) await ctx.overridePermissions(BASE, perms);
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, locale);
  return page;
}
async function login(page, email) {
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email');
  await page.click('#email');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', email, { delay: 8 });
  const pw = await page.$eval('#password', (el) => el.value);
  if (!pw) await page.type('#password', 'Riwaq@2026', { delay: 8 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4200);
  return page.url();
}

// 1) login page has no demo credentials
{
  const page = await ctxPage('ar');
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await sleep(1200);
  const info = await page.evaluate(() => ({
    email: document.querySelector('#email')?.value,
    password: document.querySelector('#password')?.value,
    demoPanel: document.body.innerText.includes('DEMO') || document.body.innerText.includes('broker@riwaq.app') || document.body.innerText.includes('Riwaq@2026'),
  }));
  console.log('1 LOGIN', JSON.stringify(info));
  await page.screenshot({ path: `${OUT}/01-login.png` });
  await page.close();
}

// broker session for 2, 3, 4, 6, 10, 11
const broker = await ctxPage('ar');
console.log('broker login ->', await login(broker, 'broker@riwaq.app'));

// 2) package request buttons enabled and working
await broker.goto(BASE + '/app/packages', { waitUntil: 'load' });
await sleep(1400);
const pkg = await broker.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')].filter((b) => b.textContent.includes('اطلب الباقة'));
  return { count: buttons.length, disabled: buttons.filter((b) => b.disabled).length, seededRequest: document.body.innerText.includes('طلباتي') };
});
console.log('2 PACKAGES', JSON.stringify(pkg));
await broker.screenshot({ path: `${OUT}/02-packages.png` });

// click the first request button
await broker.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('اطلب الباقة'))?.click());
await sleep(3500);
console.log('2b PACKAGE_REQUESTED', JSON.stringify(await broker.evaluate(() => document.body.innerText.includes('الطلب وصل'))));
await broker.screenshot({ path: `${OUT}/03-package-requested.png` });

// 3) inbox empty of other people's activity
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1400);
const inbox = await broker.evaluate(() => {
  const text = document.body.innerText.replace(/\s+/g, ' ');
  return {
    tours: text.includes('جولات لايف') || text.includes('طلبات لايف'),
    names: ['حازم محمد', 'هدى سامي', 'QA Tester'].filter((n) => text.includes(n)),
    empty: text.includes('مفيش') || text.includes('0'),
  };
});
console.log('3 INBOX', JSON.stringify(inbox));
await broker.screenshot({ path: `${OUT}/04-broker-inbox.png` });

// 10) newest card clear of the fixed bottom bar
const clear = await broker.evaluate(() => {
  const bar = [...document.querySelectorAll('nav')].find((n) => n.className.includes('fixed'));
  const cards = [...document.querySelectorAll('.card')];
  const last = cards[cards.length - 1];
  if (!bar || !last) return null;
  const b = bar.getBoundingClientRect();
  const c = last.getBoundingClientRect();
  return { barTop: Math.round(b.top), lastCardBottom: Math.round(c.bottom), overlaps: c.bottom > b.top + 2, scrollable: document.body.scrollHeight > window.innerHeight };
});
console.log('10 INBOX_CLEAR', JSON.stringify(clear));
await broker.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(800);
await broker.screenshot({ path: `${OUT}/05-inbox-bottom.png` });

// 4) add-listing rent accepts 12345
await broker.goto(BASE + '/app/listings/new', { waitUntil: 'load' });
await sleep(1600);
const rent = await broker.evaluate(() => {
  const el = document.querySelector('#price_monthly');
  el.value = '12345';
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return { valid: el.validity.valid, stepMismatch: el.validity.stepMismatch, message: el.validationMessage, step: el.getAttribute('step') };
});
console.log('4 RENT', JSON.stringify(rent));
await broker.screenshot({ path: `${OUT}/06-add-listing.png` });

// 6) 3D chips: selection + english labels
{
  const p = await ctxPage('ar');
  await p.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 4000; y += 500) { await p.evaluate((v) => window.scrollTo(0, v), y); await sleep(150); }
  await sleep(2500);
  const chips = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة)$/.test(b.textContent.trim())).map((b) => ({ t: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), active: b.className.includes('bg-brass') })));
  console.log('6a CHIPS_BEFORE', JSON.stringify(chips));
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'البلكونة')?.click());
  await sleep(1800);
  const after = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة)$/.test(b.textContent.trim())).map((b) => ({ t: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), active: b.className.includes('bg-brass') })));
  console.log('6b CHIPS_AFTER', JSON.stringify(after));
  await p.screenshot({ path: `${OUT}/07-chips-ar.png` });
  await p.close();

  const en = await ctxPage('en');
  await en.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 4000; y += 500) { await en.evaluate((v) => window.scrollTo(0, v), y); await sleep(150); }
  await sleep(3000);
  const labels = await en.evaluate(() => {
    const text = document.body.innerText;
    return { englishChips: ['Whole unit', 'Living room', 'Kitchen', 'Bedroom', 'Balcony'].filter((l) => text.includes(l)), arabicLeft: ['الصالة', 'المطبخ', 'غرفة النوم', 'البلكونة'].filter((l) => text.includes(l)) };
  });
  console.log('6c EN_LABELS', JSON.stringify(labels));
  await en.screenshot({ path: `${OUT}/08-3d-en.png` });
  await en.close();
}

// 7) explore pagination
{
  const p = await ctxPage('ar');
  await p.goto(BASE + '/explore', { waitUntil: 'load' });
  await sleep(1500);
  const one = await p.evaluate(() => ({
    count: document.querySelectorAll('a[href^="/listing/"]').length,
    pager: [...document.querySelectorAll('nav a[aria-current], nav a')].filter((a) => /^\d+$/.test(a.textContent.trim())).map((a) => a.textContent.trim()),
  }));
  await p.goto(BASE + '/explore?page=2', { waitUntil: 'load' });
  await sleep(1500);
  const two = await p.evaluate(() => ({ count: document.querySelectorAll('a[href^="/listing/"]').length, first: document.querySelector('a[href^="/listing/"]')?.getAttribute('href'), current: document.querySelector('[aria-current="page"]')?.textContent }));
  console.log('7 EXPLORE p1', JSON.stringify(one), 'p2', JSON.stringify(two));
  await p.screenshot({ path: `${OUT}/09-explore-p2.png` });
  await p.close();
}

// 8) tenant inbox whatsapp button inside the card
{
  const p = await ctxPage('ar');
  await login(p, 'tenant@riwaq.app');
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1500);
  const wa = await p.evaluate(() => {
    const link = [...document.querySelectorAll('a')].find((a) => a.href.includes('wa.me'));
    if (!link) return null;
    const card = link.closest('.card');
    const l = link.getBoundingClientRect();
    const c = card ? card.getBoundingClientRect() : null;
    return { inside: c ? l.right <= c.right + 1 && l.left >= c.left - 1 : null, linkRight: Math.round(l.right), cardRight: c ? Math.round(c.right) : null, visible: l.right <= 390 };
  });
  console.log('8 TENANT_WHATSAPP', JSON.stringify(wa));
  await p.screenshot({ path: `${OUT}/10-tenant-inbox.png` });
  await p.close();
}

// 9) redirects
{
  const p = await ctxPage('ar');
  await login(p, 'admin@riwaq.app');
  for (const path of ['/app/approvals', '/app/brokers']) {
    await p.goto(BASE + path, { waitUntil: 'load' });
    await sleep(1200);
    console.log('9 REDIRECT', path, '->', p.url());
  }
  // 11) billing label
  await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
  await sleep(1500);
  console.log('11 BILLING', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('p')].filter((x) => /مستحقة|due/.test(x.textContent)).map((x) => x.textContent.trim()).slice(0, 6))));
  await p.screenshot({ path: `${OUT}/11-admin-billing.png` });
  await p.close();
}

// 5) live room single state: permission denied
{
  const p = await ctxPage('ar', ['geolocation']);
  await login(p, 'broker@riwaq.app');
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1200);
  const hasRoom = await p.evaluate(() => document.querySelector('a[href^="/live/"]')?.getAttribute('href') || null);
  console.log('5 ROOM_LINK', hasRoom);
  if (hasRoom) {
    await p.goto(BASE + hasRoom, { waitUntil: 'load' });
    await sleep(4000);
    const state = await p.evaluate(() => {
      const text = document.body.innerText;
      return {
        blocked: text.includes('محتاج إذن الكاميرا') || text.includes('Camera blocked'),
        waiting: text.includes('مستنين الطرف التاني') || text.includes('waiting for the other side'),
        error: text.includes('مش قادرين نفتح الكاميرا') || text.includes('Could not open camera'),
      };
    });
    console.log('5 LIVE_STATE', JSON.stringify(state));
    await p.screenshot({ path: `${OUT}/12-live-blocked.png` });
  }
  await p.close();
}

await browser.close();
