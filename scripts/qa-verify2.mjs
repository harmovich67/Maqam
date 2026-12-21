import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-qa';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});

async function ctxPage(locale = 'ar') {
  const ctx = await browser.createBrowserContext();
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
  await page.type('#email', email, { delay: 5 });
  const pw = await page.$eval('#password', (el) => el.value);
  if (!pw) await page.type('#password', 'Riwaq@2026', { delay: 5 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(3800);
  return page.url();
}
const chipState = (p) => p.evaluate(() => [...document.querySelectorAll('button')]
  .filter((b) => b.getAttribute('aria-label') && /الوحدة|الصالة|المطبخ|غرفة النوم|البلكونة|Whole unit|Living|Kitchen|Bedroom|Balcony/.test(b.getAttribute('aria-label')))
  .map((b) => ({ t: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), active: b.className.includes('bg-brass') })));

// chips: selection state
{
  const p = await ctxPage('ar');
  await p.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 3600; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await sleep(120); }
  await sleep(1500);
  console.log('6a', JSON.stringify(await chipState(p)));
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'البلكونة')?.click());
  await sleep(1500);
  console.log('6b', JSON.stringify(await chipState(p)));
  await p.screenshot({ path: `${OUT}/07b-chips-selected.png` });
  await p.close();
}

// english 3d labels
{
  const p = await ctxPage('en');
  await p.goto(BASE + '/listing/1', { waitUntil: 'load' });
  for (let y = 0; y < 3600; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await sleep(120); }
  await sleep(2500);
  console.log('6c', JSON.stringify(await p.evaluate(() => {
    const text = document.body.innerText;
    return { en: ['Living room', 'Kitchen', 'Bedroom', 'Balcony'].filter((l) => text.includes(l)), ar: ['الصالة', 'المطبخ', 'غرفة النوم', 'البلكونة'].filter((l) => text.includes(l)) };
  })));
  await p.screenshot({ path: `${OUT}/08-3d-en.png` });
  await p.close();
}

// pagination
{
  const p = await ctxPage('ar');
  await p.goto(BASE + '/explore', { waitUntil: 'load' });
  await sleep(1300);
  const p1 = await p.evaluate(() => ({ cards: document.querySelectorAll('a[href^="/listing/"]').length, pager: [...document.querySelectorAll('nav a')].filter((a) => /^\d+$/.test(a.textContent.trim())).map((a) => a.textContent.trim()), current: document.querySelector('[aria-current="page"]')?.textContent }));
  await p.goto(BASE + '/explore?page=2', { waitUntil: 'load' });
  await sleep(1300);
  const p2 = await p.evaluate(() => ({ cards: document.querySelectorAll('a[href^="/listing/"]').length, first: document.querySelector('a[href^="/listing/"]')?.getAttribute('href'), current: document.querySelector('[aria-current="page"]')?.textContent }));
  console.log('7', JSON.stringify({ p1, p2 }));
  await p.screenshot({ path: `${OUT}/09-explore-p2.png` });
  await p.close();
}

// tenant whatsapp inside card
{
  const p = await ctxPage('ar');
  await login(p, 'tenant@riwaq.app');
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1300);
  console.log('8', JSON.stringify(await p.evaluate(() => {
    const link = [...document.querySelectorAll('a')].find((a) => a.href.includes('wa.me'));
    if (!link) return { noLink: true };
    const card = link.closest('.card');
    const l = link.getBoundingClientRect();
    const c = card ? card.getBoundingClientRect() : null;
    return { inside: c ? l.right <= c.right + 1 : null, right: Math.round(l.right), cardRight: c ? Math.round(c.right) : null };
  })));
  await p.screenshot({ path: `${OUT}/10-tenant-inbox.png` });
  await p.close();
}

// redirects + billing label
{
  const p = await ctxPage('ar');
  await login(p, 'admin@riwaq.app');
  for (const path of ['/app/approvals', '/app/brokers']) {
    await p.goto(BASE + path, { waitUntil: 'load' });
    await sleep(900);
    console.log('9', path, '->', p.url());
  }
  await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
  await sleep(1300);
  console.log('11', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('p')].filter((x) => /مستحقة|due|حركة|entries/.test(x.textContent)).map((x) => x.textContent.trim()).slice(0, 8))));
  await p.screenshot({ path: `${OUT}/11-admin-billing.png` });
  await p.close();
}

await browser.close();
