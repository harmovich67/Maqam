import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const mk = async (locale = 'ar') => {
  const ctx = await b.createBrowserContext();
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
  await sleep(3600);
};

// 1) login page clean
{
  const p = await mk();
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await sleep(1200);
  console.log('1', JSON.stringify(await p.evaluate(() => ({
    email: document.querySelector('#email')?.value,
    password: document.querySelector('#password')?.value,
    mentionsDemo: document.body.innerText.includes('broker@riwaq.app') || document.body.innerText.includes('Riwaq@2026'),
    demoHeading: document.body.innerText.includes('حسابات تجريبية') || document.body.innerText.toLowerCase().includes('demo'),
  }))));
  await p.screenshot({ path: '/downloads/riwaq-qa/01-login.png' });
  await p.close();
}

// 2) packages requestable + 4) rent field accepts 12345
{
  const p = await mk();
  await login(p, 'broker@riwaq.app');
  await p.goto(BASE + '/app/packages', { waitUntil: 'load' });
  await sleep(1300);
  console.log('2', JSON.stringify(await p.evaluate(() => {
    const btns = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('اطلب الباقة'));
    return { buttons: btns.length, disabled: btns.filter((x) => x.disabled).length };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/02-packages.png' });
  await p.goto(BASE + '/app/listings/new', { waitUntil: 'load' });
  await sleep(1400);
  console.log('4', JSON.stringify(await p.evaluate(() => {
    const el = document.querySelector('#price_monthly');
    el.value = '12345';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return { valid: el.validity.valid, stepMismatch: el.validity.stepMismatch, step: el.getAttribute('step'), message: el.validationMessage };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/06-add-listing.png' });
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1200);
  console.log('3', JSON.stringify(await p.evaluate(() => {
    const t = document.body.innerText.replace(/\s+/g, ' ');
    return { otherNames: ['حازم محمد', 'QA Tester'].filter((n) => t.includes(n)), tours: t.includes('جولات لايف'), length: t.length };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/04-broker-inbox.png' });
  await p.close();
}
await b.close();
