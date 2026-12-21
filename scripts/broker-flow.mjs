import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-broker-flow';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });

await page.goto(BASE + '/login', { waitUntil: 'load' });
await page.waitForSelector('#email');
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
await sleep(4500);
console.log('logged in ->', page.url());

const dashboard = await page.evaluate(() => ({
  tiles: [...document.querySelectorAll('p')].map((p) => p.textContent.trim()).filter((t) => /منشورة|بانتظار|مشاهدة|طلب/.test(t)).slice(0, 12),
  links: [...document.querySelectorAll('a')].map((a) => `${a.getAttribute('href')} :: ${a.innerText.replace(/\n/g, ' ').slice(0, 30)}`).slice(0, 14),
}));
console.log('DASHBOARD', JSON.stringify(dashboard, null, 1).slice(0, 1200));

await page.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
const inbox = await page.evaluate(() => {
  const body = document.body.innerText;
  return {
    heading: body.split('\n').slice(0, 12),
    badges: [...document.querySelectorAll('span')].map((s) => s.textContent.trim()).filter((t) => ['جديد', 'مقروء', 'مغلق', 'مقبول', 'خلصت'].includes(t)),
    buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).slice(0, 8),
    links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((h) => h && (h.startsWith('/listing') || h.includes('wa.me') || h.startsWith('tel'))).slice(0, 6),
    text: body.slice(0, 600).replace(/\n/g, ' | '),
  };
});
console.log('INBOX', JSON.stringify(inbox, null, 1).slice(0, 1600));
await page.screenshot({ path: `${OUT}/broker-inbox-ar.png` });
await page.goto(BASE + '/app', { waitUntil: 'load' });
await sleep(800);
await page.screenshot({ path: `${OUT}/broker-dashboard-ar.png` });
await browser.close();
