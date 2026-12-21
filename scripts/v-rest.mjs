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
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
  await sleep(3600);
};

// 7) pagination
{
  const p = await mk();
  await p.goto(BASE + '/explore', { waitUntil: 'load' });
  await sleep(1200);
  const p1 = await p.evaluate(() => ({ cards: document.querySelectorAll('a[href^="/listing/"]').length, pager: [...document.querySelectorAll('nav a')].filter((a) => /^\d+$/.test(a.textContent.trim())).map((a) => a.textContent.trim()), current: document.querySelector('[aria-current="page"]')?.textContent }));
  await p.goto(BASE + '/explore?page=2', { waitUntil: 'load' });
  await sleep(1200);
  const p2 = await p.evaluate(() => ({ cards: document.querySelectorAll('a[href^="/listing/"]').length, first: document.querySelector('a[href^="/listing/"]')?.getAttribute('href'), current: document.querySelector('[aria-current="page"]')?.textContent }));
  console.log('7', JSON.stringify({ p1, p2 }));
  await p.screenshot({ path: '/downloads/riwaq-qa/09-explore-p2.png' });
  await p.close();
}

// 8) tenant whatsapp
{
  const p = await mk();
  await login(p, 'tenant@riwaq.app');
  await p.goto(BASE + '/app/inbox', { waitUntil: 'load' });
  await sleep(1200);
  console.log('8', JSON.stringify(await p.evaluate(() => {
    const link = [...document.querySelectorAll('a')].find((a) => a.href.includes('wa.me'));
    if (!link) return { noLink: true };
    const card = link.closest('.card');
    const l = link.getBoundingClientRect();
    const c = card ? card.getBoundingClientRect() : null;
    return { inside: c ? l.right <= c.right + 1 : null, right: Math.round(l.right), cardRight: c ? Math.round(c.right) : null };
  })));
  await p.screenshot({ path: '/downloads/riwaq-qa/10-tenant-inbox.png' });
  await p.close();
}

// 9 + 11
{
  const p = await mk();
  await login(p, 'admin@riwaq.app');
  for (const path of ['/app/approvals', '/app/brokers']) {
    await p.goto(BASE + path, { waitUntil: 'load' });
    await sleep(800);
    console.log('9', path, '->', p.url());
  }
  await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
  await sleep(1200);
  console.log('11', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('p')].filter((x) => /مستحقة|due|حركة|entries/.test(x.textContent)).map((x) => x.textContent.trim()).slice(0, 8))));
  await p.screenshot({ path: '/downloads/riwaq-qa/11-admin-billing.png' });
  await p.close();
}
await b.close();
