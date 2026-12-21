import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [w, tag] of [[390, '390'], [820, '820']]) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 2, isMobile: w < 500, hasTouch: w < 500 });
  await p.goto(BASE + '/');
  await p.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.click('#email');
  await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type('#email', 'admin@riwaq.app', { delay: 5 });
  await p.click('#password');
  await p.type('#password', 'Riwaq@2026', { delay: 5 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
  await sleep(4000);
  await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
  await sleep(1500);
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-14-top-${tag}.png` });
  const geo = await p.evaluate(() => {
    const header = document.querySelector('header');
    const hs = getComputedStyle(header);
    const h2 = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
    const card = h2.parentElement.querySelectorAll('.card')[0];
    const dateEl = [...card.querySelectorAll('span')].find((s) => s.className.includes('whitespace-nowrap'));
    const dr = dateEl.getBoundingClientRect();
    const pr = dateEl.parentElement.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(dateEl);
    const tr = r.getBoundingClientRect();
    return {
      headerBg: hs.backgroundColor, headerH: Math.round(header.getBoundingClientRect().height),
      avatarHtml: header.querySelector('.rounded-full')?.outerHTML.slice(0, 200),
      dateText: dateEl.textContent, dateBoxW: Math.round(dr.width), dateTextW: Math.round(tr.width),
      dateLines: Math.round(dr.height / 20), rowW: Math.round(pr.width), rowH: Math.round(pr.height),
      cardTop: Math.round(card.getBoundingClientRect().top),
      dateFits: tr.width <= dr.width + 1,
    };
  });
  console.log(tag, JSON.stringify(geo));
  await p.evaluate(() => window.scrollTo(0, 180));
  await sleep(500);
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-14-scrolled-${tag}.png` });
  await p.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('الإيصالات'));
    window.scrollTo(0, h2.getBoundingClientRect().top + window.scrollY - 70);
  });
  await sleep(500);
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-14-receipt-${tag}.png` });
  await p.close();
}
await b.close();
