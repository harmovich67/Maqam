import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-header';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });

const pages = ['/', '/explore', '/listing/1', '/login', '/signup'];

for (const loc of ['ar', 'en']) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, loc);
  for (const path of pages) {
    await page.goto(BASE + path, { waitUntil: 'load' });
    await sleep(1200);
    const head = await page.evaluate(() => {
      const header = document.querySelector('header');
      if (!header) return null;
      const link = header.querySelector('a');
      const text = link ? link.innerText.replace(/\s+/g, ' ').trim() : '';
      const box = link ? link.getBoundingClientRect() : null;
      return { text, w: box ? Math.round(box.width) : 0, count: (text.match(/riwaq/gi) || []).length };
    });
    console.log(loc, path, JSON.stringify(head));
    await page.screenshot({ path: `${OUT}/${loc}-${path.replace(/\W+/g, '') || 'home'}-header.png`, clip: { x: 0, y: 0, width: 390, height: 70 } });
  }
  await page.close();
}

// app sidebar (signed in) in both languages
for (const loc of ['ar', 'en']) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, loc);
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('#email');
  await page.click('#email');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#email', 'broker@riwaq.app', { delay: 8 });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4200);
  const side = await page.evaluate(() => {
    const aside = document.querySelector('aside a');
    return aside ? aside.innerText.replace(/\s+/g, ' ').trim() : null;
  });
  console.log('SIDEBAR', loc, JSON.stringify(side));
  await page.screenshot({ path: `${OUT}/sidebar-${loc}.png`, clip: { x: 0, y: 0, width: 300, height: 120 } });
  await page.close();
}
await browser.close();
