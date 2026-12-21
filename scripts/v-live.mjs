import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// no fake-ui flags: camera permission is denied, which is the state QA hit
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

// 8) tenant inbox card: whatsapp button fully inside its card
{
  const p = await mk();
  await login(p, 'tenant@riwaq.app');
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1400);
  console.log('8', JSON.stringify(await p.evaluate(() => {
    const links = [...document.querySelectorAll('a')].filter((a) => a.href.includes('wa.me'));
    if (!links.length) return { noLink: true };
    const l = links[0].getBoundingClientRect();
    const card = links[0].closest('.card');
    const c = card ? card.getBoundingClientRect() : null;
    return { count: links.length, right: Math.round(l.right), cardRight: c ? Math.round(c.right) : null, insideCard: c ? l.right <= c.right + 1 : null, insideViewport: l.right <= 390 };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/10-tenant-inbox.png' });
  await p.close();
}

// 5) live room: camera denied -> exactly one state
{
  const p = await mk();
  await login(p, 'broker@riwaq.app');
  await p.goto(BASE + '/live/13', { waitUntil: 'load' });
  await sleep(4500);
  console.log('5', JSON.stringify(await p.evaluate(() => {
    const t = document.body.innerText;
    return {
      blocked: t.includes('محتاج إذن الكاميرا'),
      waiting: t.includes('مستنين الطرف التاني'),
      error: t.includes('مش قادرين نفتح الكاميرا'),
      tryAgain: t.includes('جرّب تاني'),
    };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/12-live-blocked.png' });
  await p.close();
}
await b.close();
