import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-footer';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

for (const [loc, tag] of [['ar', 'ar'], ['en', 'en']]) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.evaluate((c) => { document.cookie = `riwaq_locale=${c}; path=/`; }, loc);
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await sleep(1800);
  // mid page, bar floating over content
  await page.evaluate(() => window.scrollTo(0, 900));
  await sleep(900);
  await page.screenshot({ path: `${OUT}/01-${tag}-midpage.png` });
  // bottom of page: footer + bar
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sleep(1200);
  await page.screenshot({ path: `${OUT}/02-${tag}-footer.png` });
  const info = await page.evaluate(() => {
    const footer = document.querySelector('footer');
    const bar = [...document.querySelectorAll('nav')].find((n) => n.className.includes('fixed'));
    const fr = footer.getBoundingClientRect();
    const br = bar ? bar.getBoundingClientRect() : null;
    const links = footer ? [...footer.querySelectorAll('a')].map((a) => a.textContent.trim()) : [];
    return {
      footerText: footer ? footer.innerText.replace(/\s+/g, ' ').trim() : null,
      footerFont: footer ? getComputedStyle(footer.querySelector('p')).fontSize : null,
      links,
      barBottom: br ? Math.round(br.bottom) : null,
      barHeight: br ? Math.round(br.height) : null,
      barItems: bar ? [...bar.querySelectorAll('a')].map((a) => { const r = a.getBoundingClientRect(); return `${a.textContent.trim()}@${Math.round(r.x)}-${Math.round(r.right)}/${Math.round(r.height)}h`; }) : [],
      barInside: bar ? [...bar.querySelectorAll('a')].every((a) => { const r = a.getBoundingClientRect(); return r.x >= 0 && r.right <= 390; }) : null,
      footerOverlapped: br && fr ? br.top < fr.bottom : false,
    };
  });
  console.log(tag.toUpperCase(), JSON.stringify(info));
  await page.close();

  const ex = await ctx.newPage();
  await ex.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await ex.goto(BASE + '/explore', { waitUntil: 'load' });
  await sleep(1500);
  await ex.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sleep(900);
  await ex.screenshot({ path: `${OUT}/03-${tag}-explore-footer.png` });
  await ex.close();
}
await browser.close();
