import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [w, tag] of [[390, '390'], [820, '820']]) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 1.5, isMobile: w < 500, hasTouch: w < 500 });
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
  const info = await p.evaluate(() => {
    const header = document.querySelector('header');
    const main = document.querySelector('main');
    const hr = header.getBoundingClientRect();
    const first = main.firstElementChild.firstElementChild;
    const fr = first.getBoundingClientRect();
    const cs = getComputedStyle(header);
    const bangs = [...document.querySelectorAll('*')].filter((el) => {
      const txt = (el.textContent || '').trim();
      return txt === '!' && el.children.length === 0;
    }).map((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el.parentElement); return { tag: el.tagName, cls: el.className?.toString?.().slice(0, 80), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], parentTag: el.parentElement.tagName, parentCls: el.parentElement.className?.toString?.().slice(0, 100), parentPos: s.position, parentBg: s.backgroundColor }; });
    const avatar = document.querySelector('header .rounded-full');
    return {
      scrollY: window.scrollY,
      header: { h: Math.round(hr.height), top: Math.round(hr.top), bg: cs.backgroundColor, filter: cs.backdropFilter },
      mainPadTop: getComputedStyle(main).paddingTop,
      firstCard: { top: Math.round(fr.top), h: Math.round(fr.height), text: first.textContent.slice(0, 40) },
      avatarText: avatar?.textContent,
      bangs,
      bodyScrollH: document.documentElement.scrollHeight,
    };
  });
  console.log(tag, JSON.stringify(info, null, 1));
  await p.screenshot({ path: `/downloads/riwaq-qa/r3-13-top-${tag}.png` });
  await p.close();
}
await b.close();
