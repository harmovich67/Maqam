import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });

await page.goto(BASE + '/login', { waitUntil: 'load' });
await page.waitForSelector('#email');
await page.click('#email', { clickCount: 3 });
await page.keyboard.press('Backspace');
await page.type('#email', 'tenant@riwaq.app', { delay: 15 });
const value = await page.$eval('#email', (el) => el.value);
console.log('email field =', value);
await page.click('button[type=submit]');
await new Promise((r) => setTimeout(r, 5000));
console.log('after submit URL', page.url());
console.log('body has tenant name?', (await page.evaluate(() => document.body.innerText.slice(0, 120))).replace(/\n/g, ' | '));
await browser.close();
