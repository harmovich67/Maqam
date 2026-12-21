import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(email) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.click('#email');
  await p.keyboard.down('Control');
  await p.keyboard.press('KeyA');
  await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type('#email', email, { delay: 10 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.type === 'submit').click());
  await sleep(4500);
  return p;
}

const broker = await page('broker@riwaq.app');
await broker.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
const brokerView = await broker.evaluate(() => {
  const card = [...document.querySelectorAll('div')].find((d) => d.textContent.includes('خلصت'));
  return {
    completed: document.body.innerText.includes('خلصت'),
    joinLink: Boolean(document.querySelector('a[href^="/live/"]')),
    snippet: (card ? card.innerText : document.body.innerText).slice(0, 160).replace(/\n/g, ' | '),
  };
});
console.log('broker inbox', JSON.stringify(brokerView));
await broker.screenshot({ path: '/downloads/riwaq-live-call/05-broker-inbox-after.png' });

const tenant = await page('tenant@riwaq.app');
await tenant.goto(BASE + '/app/inbox', { waitUntil: 'load' });
await sleep(1500);
const tenantView = await tenant.evaluate(() => ({
  completed: document.body.innerText.includes('خلصت'),
  joinLink: Boolean(document.querySelector('a[href^="/live/"]')),
}));
console.log('tenant inbox', JSON.stringify(tenantView));
await tenant.screenshot({ path: '/downloads/riwaq-live-call/06-tenant-inbox-after.png' });

await browser.close();
