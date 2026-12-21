import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
page.on('response', async (res) => {
  if (res.status() >= 400) {
    let body = '';
    try { body = (await res.text()).slice(0, 300); } catch {}
    console.log('HTTP', res.status(), res.request().method(), res.url().slice(0, 120), 'BODY', body);
  }
});
page.on('requestfailed', (req) => console.log('FAILED', req.url().slice(0, 220), req.failure()?.errorText));

await page.goto(BASE + '/login', { waitUntil: 'load' });
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
await new Promise((r) => setTimeout(r, 3500));
await page.goto(BASE + '/app/listings/new', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 1500));
const input = await page.$('input[type=file][accept="image/*"]');
await input.uploadFile('/downloads/riwaq/public/photos/living-4.jpg');
await new Promise((r) => setTimeout(r, 12000));
console.log('URL', page.url());
const state = await page.evaluate(() => ({
  hasTitle: Boolean(document.querySelector('#title_ar')),
  text: document.body.innerText.slice(0, 300),
  imgs: [...document.querySelectorAll('img')].map((i) => i.src).filter((s) => s.includes('blob')).slice(0, 3),
}));
console.log(JSON.stringify(state, null, 2).slice(0, 1200));
await browser.close();
